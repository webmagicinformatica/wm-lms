"""Clears old rows from the error log (Admin > Error log), e.g. the burst of
pool TimeoutErrors from 29 Nov 2026 once the failed reminders were re-sent.

Deletes every app_error_logs row logged before the start of the given India
date. Dry run by default: prints how many rows would go, by kind; pass
--apply to delete them.

Usage: docker compose exec backend python -m app.scripts.clear_error_logs --before YYYY-MM-DD [--apply]
"""

import argparse
import asyncio
from datetime import date

from sqlalchemy import func, select

from app.database import AsyncSessionLocal
from app.models.error_log import AppErrorLog
from app.services.error_log import MAX_DAY, MIN_DAY, clear_errors_before, count_errors_before, ist_day_start


def _day(value: str) -> date:
    try:
        day = date.fromisoformat(value)
    except ValueError as exc:
        raise argparse.ArgumentTypeError(f"not a YYYY-MM-DD date: {value!r}") from exc
    if not MIN_DAY <= day <= MAX_DAY:
        raise argparse.ArgumentTypeError(f"date must be between {MIN_DAY} and {MAX_DAY}")
    return day


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Clear error log rows older than a date (India time).")
    parser.add_argument("--before", required=True, type=_day, help="YYYY-MM-DD; rows before this day go")
    parser.add_argument("--apply", action="store_true", help="delete the rows (otherwise only a dry run)")
    return parser.parse_args(argv)


async def main(argv: list[str] | None = None) -> None:
    args = parse_args(argv)
    cutoff = ist_day_start(args.before)
    async with AsyncSessionLocal() as db:
        total = await count_errors_before(db, args.before)
        kinds = (
            await db.execute(
                select(AppErrorLog.source, AppErrorLog.error_type, func.count())
                .where(AppErrorLog.created_at < cutoff)
                .group_by(AppErrorLog.source, AppErrorLog.error_type)
                .order_by(func.count().desc())
                .limit(15)
            )
        ).all()
        print(f"{total} error log row(s) logged before {args.before} (India time)")
        for source, error_type, count in kinds:
            print(f"  {count:>6}  {source} · {error_type}")
        if not args.apply:
            print("Dry run: nothing deleted. Run again with --apply to delete them.")
            return
        deleted = await clear_errors_before(db, args.before)
        await db.commit()
        print(f"Deleted {deleted} row(s).")


if __name__ == "__main__":
    asyncio.run(main())
