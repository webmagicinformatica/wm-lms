"""Import users and their course enrollments from the legacy WordPress
(LearnPress) site into this LMS.

Source of truth is the WordPress MySQL database, queried read-only:
  - wp_users / wp_usermeta          -> User rows (matched/created by email)
  - wp_learnpress_user_items        -> per-user course enrollment status
  - wp_posts (post_type=lp_course)  -> course post_name, used as the join key
                                        against this app's Course.slug (the
                                        catalog was originally scraped from
                                        the same WP course URLs, so slugs
                                        line up 1:1 for anything migrated so
                                        far — anything that *doesn't* match
                                        is reported and skipped rather than
                                        guessed at).

Imported users get password_hash=None (WordPress's phpass hashes aren't
bcrypt-compatible) — they sign in via "forgot password" or Google sign-in
matched by email, same as the existing Google-signup path.

Connection config is read from environment variables (put them in a local,
untracked .env.wordpress — never commit WP DB credentials):
  WP_DB_HOST, WP_DB_PORT (default 3306), WP_DB_NAME, WP_DB_USER, WP_DB_PASSWORD,
  WP_TABLE_PREFIX (default "wp_")

Usage:
  docker compose exec backend python -m app.scripts.import_wordpress_users            # dry run, prints a report
  docker compose exec backend python -m app.scripts.import_wordpress_users --apply    # actually writes
"""

import argparse
import asyncio
import os
from dataclasses import dataclass, field

import pymysql
import pymysql.cursors
from dotenv import load_dotenv
from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Course
from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.models.user import Role, User

load_dotenv(".env.wordpress")

# LearnPress enrollment statuses that count as "has access to the course".
ACTIVE_LP_STATUSES = {"enrolled", "finished"}


@dataclass
class WPUser:
    wp_id: int
    email: str
    name: str
    phone: str | None


@dataclass
class WPEnrollment:
    wp_user_id: int
    course_slug: str
    course_title: str
    status: str


@dataclass
class ImportReport:
    users_created: list[str] = field(default_factory=list)
    users_matched: list[str] = field(default_factory=list)
    enrollments_created: list[str] = field(default_factory=list)
    enrollments_skipped_existing: list[str] = field(default_factory=list)
    enrollments_skipped_no_course: list[str] = field(default_factory=list)
    users_skipped_no_email: int = 0


def wp_connection():
    host = os.environ["WP_DB_HOST"]
    port = int(os.environ.get("WP_DB_PORT", "3306"))
    db = os.environ["WP_DB_NAME"]
    user = os.environ["WP_DB_USER"]
    password = os.environ["WP_DB_PASSWORD"]
    return pymysql.connect(
        host=host,
        port=port,
        db=db,
        user=user,
        password=password,
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
        # This script only ever SELECTs — no writes are made to the WP DB.
        read_timeout=30,
    )


def fetch_wp_users(conn, prefix: str) -> list[WPUser]:
    with conn.cursor() as cur:
        cur.execute(
            f"""
            SELECT u.ID AS id, u.user_email AS email, u.display_name AS name,
                   MAX(CASE WHEN um.meta_key IN ('billing_phone', 'phone_number')
                            THEN um.meta_value END) AS phone
            FROM {prefix}users u
            LEFT JOIN {prefix}usermeta um ON um.user_id = u.ID
            GROUP BY u.ID, u.user_email, u.display_name
            """
        )
        rows = cur.fetchall()
    return [
        WPUser(wp_id=r["id"], email=(r["email"] or "").strip().lower(), name=r["name"] or r["email"], phone=r["phone"])
        for r in rows
    ]


def fetch_wp_enrollments(conn, prefix: str) -> list[WPEnrollment]:
    with conn.cursor() as cur:
        cur.execute(
            f"""
            SELECT ui.user_id AS user_id, p.post_name AS course_slug,
                   p.post_title AS course_title, ui.status AS status
            FROM {prefix}learnpress_user_items ui
            JOIN {prefix}posts p ON p.ID = ui.item_id
            WHERE ui.item_type = 'lp_course'
            """
        )
        rows = cur.fetchall()
    return [
        WPEnrollment(
            wp_user_id=r["user_id"],
            course_slug=r["course_slug"],
            course_title=r["course_title"],
            status=r["status"],
        )
        for r in rows
    ]


async def run_import(apply: bool) -> ImportReport:
    prefix = os.environ.get("WP_TABLE_PREFIX", "wp_")
    conn = wp_connection()
    try:
        wp_users = fetch_wp_users(conn, prefix)
        wp_enrollments = fetch_wp_enrollments(conn, prefix)
    finally:
        conn.close()

    report = ImportReport()
    wp_id_to_email = {u.wp_id: u.email for u in wp_users if u.email}

    async with AsyncSessionLocal() as db:
        courses_by_slug = {c.slug: c for c in (await db.scalars(select(Course))).all()}

        email_to_user: dict[str, User] = {}
        for wp_user in wp_users:
            if not wp_user.email:
                report.users_skipped_no_email += 1
                continue

            existing = await db.scalar(select(User).where(User.email == wp_user.email))
            if existing is not None:
                email_to_user[wp_user.email] = existing
                report.users_matched.append(wp_user.email)
                continue

            new_user = User(
                name=wp_user.name,
                email=wp_user.email,
                password_hash=None,
                phone_number=wp_user.phone,
                role=Role.STUDENT,
            )
            if apply:
                db.add(new_user)
                await db.flush()
            email_to_user[wp_user.email] = new_user
            report.users_created.append(wp_user.email)

        for wp_enr in wp_enrollments:
            if wp_enr.status not in ACTIVE_LP_STATUSES:
                continue
            email = wp_id_to_email.get(wp_enr.wp_user_id)
            if not email:
                continue
            user = email_to_user.get(email)
            if user is None:
                continue

            course = courses_by_slug.get(wp_enr.course_slug)
            if course is None:
                report.enrollments_skipped_no_course.append(f"{email} -> {wp_enr.course_slug} ({wp_enr.course_title})")
                continue

            label = f"{email} -> {course.slug}"
            if apply:
                existing_enr = await db.scalar(
                    select(Enrollment).where(Enrollment.user_id == user.id, Enrollment.course_id == course.id)
                )
                if existing_enr is not None:
                    report.enrollments_skipped_existing.append(label)
                    continue
                db.add(
                    Enrollment(
                        user_id=user.id,
                        course_id=course.id,
                        source=EnrollmentSource.MANUAL,
                        status=EnrollmentStatus.ACTIVE,
                    )
                )
                report.enrollments_created.append(label)
            else:
                report.enrollments_created.append(label)

        if apply:
            await db.commit()

    return report


def print_report(report: ImportReport, apply: bool) -> None:
    mode = "APPLIED" if apply else "DRY RUN"
    print(f"=== WordPress import report ({mode}) ===")
    print(f"Users matched to existing accounts: {len(report.users_matched)}")
    print(f"Users to create: {len(report.users_created)}")
    for e in report.users_created:
        print(f"  + {e}")
    print(f"Users skipped (no email): {report.users_skipped_no_email}")
    print(f"Enrollments to create: {len(report.enrollments_created)}")
    for e in report.enrollments_created:
        print(f"  + {e}")
    print(f"Enrollments already existing (skipped): {len(report.enrollments_skipped_existing)}")
    print(f"Enrollments skipped (no matching course slug): {len(report.enrollments_skipped_no_course)}")
    for e in report.enrollments_skipped_no_course:
        print(f"  ? {e}")


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Actually write to the DB (default is dry-run).")
    args = parser.parse_args()

    report = await run_import(apply=args.apply)
    print_report(report, apply=args.apply)


if __name__ == "__main__":
    asyncio.run(main())
