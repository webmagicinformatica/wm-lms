# LMS — Handoff / Implementation Plan (Phases 1–5)

> **Current direction (Nov 2026 onward): see [docs/growth-plan.md](docs/growth-plan.md)** for the
> growth plan and 90-day roadmap. Tick items there as they ship. The phase plan below is the
> original build history.

## Context

The user is building a Learning Management System, modeled loosely on LearnPress (a WordPress LMS plugin), with three pillars: **Courses** (video/text lectures, labs, reference documents), **Events** (batch announcements + demo lectures), and **Purchasing** (online via Razorpay + offline/manual, recorded by an admin). Three roles: Admin, Instructor, Student.

**Phase 0 (Scaffolding & Auth) is COMPLETE and verified.** The stack ended up as two independently-deployable repos rather than a single Next.js monolith (changed mid-build, after the user asked for a reusable API + separate frontend/backend): `backend/` (FastAPI + async SQLAlchemy 2.0 + Alembic + PostgreSQL, Python 3.12) and `frontend/` (Next.js 16 App Router, pure API consumer — no Prisma, no NextAuth). Both are Dockerized and run together via the root `docker-compose.yml`. JWT auth (access+refresh, HS256, shared secret) with `User`/`Role` (ADMIN/INSTRUCTOR/STUDENT), role-gated routes on both sides, and 3 seeded accounts are all working end-to-end. The domain `webmagicinformatica.com` is wired into backend CORS defaults and `.env.example` files for eventual Azure deployment (app + api subdomains), though the specific Azure hosting target (App Service vs. Container Apps) is still undecided.

This document is the detailed, concrete plan for Phases 1–5 — expanding the original high-level phase descriptions into specific files, models, endpoints, and pages, precise enough to execute directly.

## Existing conventions to reuse (established in Phase 0 — do not reinvent)

**Backend** (`backend/app/`):
- New model → `models/<name>.py`, re-exported in `models/__init__.py` (required for Alembic autogenerate).
- New schema → `schemas/<name>.py`, plain `BaseModel`, `model_config = {"from_attributes": True}` only on Read schemas.
- New routes → `api/routes/<name>.py` with its own full `/api/...` prefix, registered in `api/router.py`.
- Auth: `Depends(get_current_user)` for identity, `Depends(require_role(Role.X, Role.Y))` (`core/deps.py`) for role gating, `ensure_course_owner_or_admin(user, course_instructor_id)` — a **plain function called inline after loading the resource**, not a `Depends()` sub-dependency (ownership can't be resolved before the row is fetched). New ownership checks (e.g. batch, event) follow this same plain-function pattern.
- Each new Alembic migration sets `down_revision` to the current head.

**Frontend** (`frontend/src/`):
- Every protected Server Component page calls `requireRole(...roles)` from `lib/dal.ts` (redirects to `/login` if not allowed); ADMIN is included in every non-admin-only page's allowed-roles list, matching the existing `/admin`, `/instructor`, `/student` pages.
- `proxy.ts` (Next.js 16 renamed `middleware.ts` → `proxy.ts`, exported function literally named `proxy`) only needs to protect new *top-level* prefixes — new pages nested under `/admin`, `/instructor`, `/student` need no changes there.
- `lib/session.ts`'s `verifyAccessToken` is a **local** JWT check (shared `JWT_SECRET_KEY` env, no network call) — the backend still re-validates independently on every request it serves.
- Reminder: this repo's Next.js 16 has renamed/changed APIs beyond typical training data (confirmed so far: `middleware.ts`→`proxy.ts`). Before writing new Route Handlers/Server Actions/`cookies()` usage, spot-check against `frontend/node_modules/next/dist/docs/01-app/` rather than assuming older Next.js shapes.

## Cross-cutting decisions for Phases 1–5

- **Enrollment introduced in Phase 2, not deferred to Phase 3.** Phase 2's access-gating is meaningless without an `Enrollment` row to check. The full table (incl. a nullable `order_id` FK-less column) is created in Phase 2; Phase 3 adds the FK constraint once `orders` exists. This avoids building a throwaway gating mechanism twice.
- **Shared service `app/services/enrollment.py`** (`enroll_user(db, user_id, course_id, source, order_id=None)`, idempotent) introduced in Phase 2, reused by Phase 2's admin stub, Phase 3's Razorpay-verify and manual-payment paths, and Phase 4's batch-linked enrollment.
- **No `proxy.ts` changes needed across Phases 1–5** — every new protected page nests under the existing `/admin`, `/instructor`, `/student` prefixes; every new public page (catalog, course detail, events) is intentionally left unmatched.
- **Admin reuses the Instructor editor UI directly — no parallel admin course-editing pages.** `ensure_course_owner_or_admin` already lets ADMIN through, and `requireRole("ADMIN","INSTRUCTOR")` + the proxy's ADMIN-bypass already grant access. `/admin/courses` is just a list view whose rows link into `/instructor/courses/[id]/edit`. Same reuse applies to Phase 4 batch management (a tab in the same editor).
- **Shared frontend backend-call pattern, built once in Phase 1:**
  - `lib/api-client.ts` ("server-only"): `apiFetch<T>(path, init?)` reads the `access_token` cookie, prepends `process.env.API_URL`, attaches `Authorization: Bearer <token>` if present (works for public and authenticated calls alike), throws on non-2xx. Called only from Server Components/Server Actions, never client components.
  - `lib/dal.ts` gains `getOptionalSession()` (no redirect, for public pages that personalize when logged in).
  - Mutations use **Server Actions** (`'use server'` in colocated `actions.ts` files) calling `apiFetch` directly — no extra Route Handler hop needed except where Phase 0 already established one (auth cookie-setting).
  - `lib/types.ts`: hand-written TS interfaces mirroring each phase's `*Read` Pydantic schemas.
- **No test framework introduced.** Verification stays curl + `seed.py` + browser click-through, matching Phase 0's pattern.
- **Razorpay key stays backend-only.** `POST /api/orders` returns `razorpay_key_id` in its response so the frontend never needs a `NEXT_PUBLIC_RAZORPAY_KEY_ID` env var — one source of truth.

---

## Phase 1 — Course content model + Admin/Instructor CRUD

**Backend models** (`models/course.py`): `CourseStatus`(DRAFT/PUBLISHED/ARCHIVED), `LessonType`(VIDEO/TEXT), `VideoProvider`(YOUTUBE/VIMEO/S3); `Course`(id, title, slug unique, description, thumbnail_url, price Numeric(10,2), currency default "INR", status, instructor_id FK, created_at, updated_at); `Section`(id, course_id FK, title, order); `Lesson`(id, section_id FK, title, order, type, video_url?, video_provider?, body_content?, duration_seconds?, is_preview bool, created_at). `models/lab.py`: `LabType`(FILE/EXTERNAL_LINK/INTERACTIVE), `Lab`(id, course_id FK, section_id? FK, title, description, type, file_url?, external_url?, sandbox_config JSON?, order). `models/reference_document.py`: `ReferenceDocument`(id, course_id FK, section_id? FK, title, file_url, file_type, order). Re-export all in `models/__init__.py`.

**Backend service**: `services/storage.py` wraps `azure-storage-blob` — `generate_upload_sas(blob_name, content_type) -> (upload_url, public_blob_url)` using short-TTL write-only SAS tokens.

**Backend schemas**: `schemas/course.py` (`CourseCreate/Update/Read`, `CourseDetailRead` with nested sections→lessons+labs+docs, `SectionCreate/Update/Read`, `LessonCreate/Update/Read`, `ReorderItem{id, order}`); `schemas/lab.py`, `schemas/reference_document.py` (Create/Update/Read each); `schemas/upload.py` (`UploadRequest{file_name, content_type, kind}`, `UploadResponse{upload_url, blob_url, expires_at}`).

**Backend routes** — new `api/routes/courses.py` (`/api/courses`) + `api/routes/uploads.py` (`/api/uploads`):
- `POST /api/courses`, `GET /api/courses` (ADMIN sees all, INSTRUCTOR filtered to own), `GET/PATCH/DELETE /api/courses/{id}` (ownership via `ensure_course_owner_or_admin`; DELETE only while `status=DRAFT`, else 409)
- `POST /api/courses/{id}/sections`, `PATCH /api/sections/{id}`, `DELETE /api/sections/{id}`, `PATCH /api/courses/{id}/sections/reorder`
- `POST /api/sections/{id}/lessons`, `PATCH /api/lessons/{id}`, `DELETE /api/lessons/{id}`, `PATCH /api/sections/{id}/lessons/reorder`
- `POST/PATCH/DELETE` for `/api/courses/{id}/labs` and `/api/courses/{id}/reference-docs`
- `POST /api/uploads/presign` (ADMIN/INSTRUCTOR) → `UploadResponse`

**Migration**: `<hash>_create_course_content_tables.py`, `down_revision="44da05ac9c3d"` — creates `courses`, `sections`, `lessons`, `labs`, `reference_documents` + their enums, unique index on `courses.slug`.

**Frontend**: `lib/api-client.ts`, `lib/types.ts` (built here, per cross-cutting decisions). Pages: `app/instructor/courses/page.tsx` (list), `.../new/page.tsx` (create form), `.../[id]/edit/page.tsx` (editor shell: meta form + section/lesson tree + labs/docs manager), `.../[id]/actions.ts` (all CRUD/reorder/upload Server Actions). Components: `components/course-editor/{course-meta-form,section-list,lesson-form,lab-form,reference-doc-form,file-upload-field}.tsx` — `file-upload-field.tsx` calls a presign action then `PUT`s the file directly to Azure Blob (bypassing the Next server). `app/admin/courses/page.tsx` lists all courses, links into the same instructor editor route.

**Verification**: extend `seed.py` with 1 course (2 sections, 3 lessons incl. 1 preview, 1 lab, 1 doc) owned by `instructor@example.com`. curl through create→section→lesson→`GET` nested tree; confirm cross-instructor 403 and admin 200. Browser: instructor builds a course end-to-end via the UI; admin opens and edits the same course.

---

## Phase 2 — Student-facing catalog & consumption

**Backend models**: `models/enrollment.py` — `EnrollmentSource`(FREE/MANUAL/PAID), `EnrollmentStatus`(ACTIVE/REVOKED); `Enrollment`(id, user_id FK, course_id FK, source, status default ACTIVE, order_id — bare nullable UUID column, FK constraint added in Phase 3 once `orders` exists, enrolled_at). Unique `(user_id, course_id)`. `core/deps.py` gains `get_current_user_optional` (same decode as `get_current_user` but returns `None` instead of raising).

**Backend service**: `services/enrollment.py` — `enroll_user(db, user_id, course_id, source, order_id=None)`, idempotent (returns existing ACTIVE row if present).

**Backend schemas**: `schemas/course.py` additions — `CourseCatalogItem` (public-safe subset), `LessonPublicRead` (omits `video_url`/`body_content` unless preview), `CourseCatalogDetail` (nested public lessons + lab/doc titles only). `schemas/enrollment.py` — `EnrollmentCreate{user_id?, email?, course_id, source=MANUAL}`, `EnrollmentRead`.

**Backend routes** — new `api/routes/catalog.py` (`/api/catalog`, no auth) + new `api/routes/enrollments.py`:
- `GET /api/catalog/courses` (public, `status=PUBLISHED` only, search+pagination), `GET /api/catalog/courses/{slug}` (public)
- `GET /api/lessons/{id}/content` — `get_current_user_optional`; preview lessons return full content to anyone; gated lessons require ADMIN, owning INSTRUCTOR, or an ACTIVE `Enrollment` (else 403)
- `GET /api/student/enrollments` (ADMIN/STUDENT, own only), `POST /api/admin/enrollments` (ADMIN, resolves email→user, calls `enroll_user`, idempotent)

**Migration**: `<hash>_create_enrollments_table.py`, `down_revision="<phase1 hash>"` — `enrollments` table + enums; `order_id` created as bare nullable UUID (no FK yet — added in Phase 3's migration).

**Frontend**: `app/courses/page.tsx` (public catalog), `app/courses/[slug]/page.tsx` (public detail, uses `getOptionalSession()` for CTA state — real purchase wired in Phase 3), `app/courses/[slug]/lessons/[lessonId]/page.tsx` (redirects anonymous non-preview viewers to `/login`; renders "Enrollment required" on 403). Components: `components/lesson-viewer/{video-embed,text-lesson,lesson-sidebar}.tsx` (`video-embed` is a plain iframe for now). `app/student/my-courses/page.tsx` (ADMIN/STUDENT, lists own enrollments).

**Verification**: seed sets the Phase 1 course `PUBLISHED`, adds a second published course, and one MANUAL `Enrollment` for `student@example.com`. curl: anonymous catalog access works; preview lesson content open to anonymous; gated lesson 403 without enrollment, 200 with it. Browser: anonymous browse→preview; login as unenrolled student→"Enrollment required"; login as enrolled seeded student→lesson renders; `/student/my-courses` lists it.

---

## Phase 3 — Payments (Razorpay + manual)

**Backend models**: `models/order.py` — `OrderStatus`(CREATED/PAID/FAILED/CANCELLED), `PaymentMethod`(RAZORPAY/MANUAL); `Order`(id, user_id FK, course_id FK, amount, currency, status, payment_method, batch_id — bare nullable column, FK added in Phase 4, created_at, paid_at?). `models/razorpay_payment.py` — `RazorpayPaymentStatus`(CREATED/AUTHORIZED/CAPTURED/FAILED); `RazorpayPayment`(id, order_id FK indexed non-unique [allows retries], razorpay_order_id indexed, razorpay_payment_id?, razorpay_signature?, status, raw_payload JSON?, timestamps). `models/manual_payment.py` — `ManualPaymentMethod`(CASH/BANK_TRANSFER/CHEQUE/OTHER); `ManualPayment`(id, order_id FK unique, recorded_by_admin_id FK, method, reference_note?, amount, created_at).

**Backend service**: `services/razorpay_client.py` — thin wrapper around the `razorpay` SDK: `create_order(amount_paise, currency, receipt)`, `verify_payment_signature(params)`, `verify_webhook_signature(body, signature)`.

**Backend schemas**: `schemas/order.py` (`OrderCreate{course_id, batch_id?}`, `OrderCreateResponse{order_id, razorpay_order_id, amount, currency, razorpay_key_id}`, `OrderVerifyRequest{razorpay_payment_id, razorpay_order_id, razorpay_signature}`, `OrderRead`, `OrderSummary{total_revenue, total_orders, by_course, by_month}`); `schemas/manual_payment.py` (`ManualPaymentCreate{course_id, user_id?/email?, amount, method, reference_note}`).

**Backend routes** — new `api/routes/payments.py` + `api/routes/admin_payments.py`:
- `POST /api/orders` (ADMIN/STUDENT): free courses (`price=0`) skip Razorpay entirely — immediate `Order(status=PAID)` + `enroll_user(source=FREE)`; paid courses create `Order(status=CREATED)` + Razorpay order + `RazorpayPayment` row, return `OrderCreateResponse` incl. `razorpay_key_id`
- `POST /api/orders/{id}/verify` (owner only): verifies signature, sets `Order.status=PAID`/`paid_at`, updates `RazorpayPayment`, calls `enroll_user(source=PAID, order_id=...)`; failure → `FAILED` + 400
- `POST /api/payments/webhook` (no auth, signature-verified): idempotent backstop for `payment.captured`/`payment.failed`, keyed by `razorpay_order_id`
- `GET /api/admin/orders` (filters, pagination), `GET /api/admin/orders/summary` (revenue aggregates), `POST /api/admin/manual-payments` (creates `Order(MANUAL,PAID)` + `ManualPayment` + `enroll_user(source=MANUAL)`), `GET /api/admin/enrollments`

**Migration**: `<hash>_create_payment_tables.py`, `down_revision="<phase2 hash>"` — creates `orders`, `razorpay_payments`, `manual_payments` + enums; alters `enrollments.order_id` to add the FK to `orders.id` (deferred from Phase 2).

**Frontend**: `components/checkout/buy-course-button.tsx` (client) → Server Action `createOrderAction` → loads Razorpay Checkout JS → on success, Server Action `verifyOrderAction` → `revalidatePath` + redirect to `/student/my-courses`. `app/admin/enrollments/page.tsx` (manual-payment form + enrollment list). `app/admin/orders/page.tsx` (orders table + revenue stat tiles — **invoke the dataviz skill before building any chart/stat-tile here**).

**Verification**: Razorpay test-mode keys in backend `.env`. curl: paid-course order returns `razorpay_order_id`; free-course order enrolls immediately, no Razorpay call. Browser: student completes Razorpay test checkout (test card `4111 1111 1111 1111`), lands on `/student/my-courses`, lesson now playable; admin records a manual payment for a different student, confirms it shows in `/admin/orders` with `payment_method=MANUAL`. Webhook: trigger via Razorpay Dashboard's test tool or a manually-signed payload, confirm re-delivery doesn't double-enroll.

---

## Phase 4 — Batches & Events

**Backend models**: `models/batch.py` — `DeliveryMode`(ONLINE/OFFLINE), `BatchStatus`(SCHEDULED/ONGOING/COMPLETED/CANCELLED); `Batch`(id, course_id FK, title, delivery_mode, start_date, end_date?, location? [required-when-OFFLINE enforced at schema level, not DB], max_seats?, status, created_at). `models/event.py` — `EventType`(BATCH_ANNOUNCEMENT/DEMO_LECTURE); `Event`(id, type, title, description, batch_id? FK, course_id? FK, starts_at, ends_at?, meeting_url?, is_public default True, created_at). `models/event_registration.py` — `EventRegistration`(id, event_id FK, user_id? FK [null for anonymous], name, email indexed, phone?, created_at), unique `(event_id, email)`.

**Backend schemas**: `schemas/batch.py`, `schemas/event.py` (Create/Update/Read + `EventRegistrationCreate{name,email,phone?}`/`Read`); extend `OrderCreate` validation — `batch_id` must belong to the course and be `SCHEDULED`; extend `CourseCatalogDetail` to include a `batches` list.

**Backend routes** — new `api/routes/batches.py` (nested under courses) + `api/routes/events.py`:
- `POST/GET /api/courses/{id}/batches`, `PATCH/DELETE /api/batches/{id}` (ownership-checked)
- `GET /api/events` (public, `is_public=True` + future), `GET /api/events/{id}` (public)
- `POST/PATCH/DELETE /api/events` (ADMIN/INSTRUCTOR, ownership-checked if `course_id` set)
- `POST /api/events/{id}/register` (public, optional identity via `get_current_user_optional`, 409 on duplicate email)
- `GET /api/admin/events/{id}/registrations`

**Migration**: `<hash>_create_batches_and_events.py`, `down_revision="<phase3 hash>"` — creates `batches`, `events`, `event_registrations` + enums; adds FK constraints to `orders.batch_id` and `enrollments.batch_id` (both deferred bare columns from earlier phases).

**Frontend**: extend the Phase 1 course editor with a "Batches" tab (reused by admin per cross-cutting decisions) + `components/course-editor/batch-form.tsx` + Server Actions in the existing `actions.ts`. `app/events/page.tsx` (public listing), `app/events/[id]/page.tsx` + `components/events/register-form.tsx` → `registerForEventAction` (must not require login). Extend `buy-course-button.tsx` with a batch-select dropdown when the course has batches.

**Verification**: seed one ONLINE batch + one DEMO_LECTURE event. curl: public event list/register, duplicate-email 409. Browser: anonymous registers for a demo lecture; instructor adds a batch via the editor; student purchases with a batch selected, confirm `Enrollment.batch_id` is set.

---

## Phase 5 — Progress tracking & polish

**Backend models**: `models/lesson_progress.py` — `LessonProgress`(id, user_id FK, lesson_id FK, course_id FK [denormalized for aggregate queries], completed bool, completed_at?, last_position_seconds default 0, updated_at), unique `(user_id, lesson_id)`.

**Backend schemas**: `schemas/progress.py` — `ProgressUpdate{completed?, last_position_seconds?}`, `ProgressRead`, `CourseProgressSummary{completed_lessons, total_lessons, percent, last_accessed_lesson_id}`, `CourseAnalytics{total_enrollments, completion_rate_percent, per_lesson_completion, recent_enrollments}`.

**Backend routes**: `PUT /api/lessons/{id}/progress` (same access check as lesson content, upserts), `GET /api/courses/{id}/progress` (own), `GET /api/instructor/courses/{id}/analytics` (ownership-checked).

**Migration**: `<hash>_create_lesson_progress.py`, `down_revision="<phase4 hash>"`.

**Frontend**: extend `/student/my-courses` with per-course progress bars + "Continue" linking to `last_accessed_lesson_id`. `components/lesson-viewer/mark-complete-button.tsx` → `updateProgressAction`. **Nuance to flag**: tracking `last_position_seconds` requires rewriting `video-embed.tsx` from a plain iframe to the YouTube IFrame Player API (`onStateChange`/polled `getCurrentTime()`, throttled) — scope as a rewrite of that one file, not a new one. `app/instructor/courses/[id]/analytics/page.tsx` (or a tab, per Phase 1's editor) with stat tiles + a completion-by-lesson chart — **invoke the dataviz skill before building this chart**. General UI polish pass, no new files. Explicitly deferred: quizzes, certificates — no schema, no stub endpoints.

**Verification**: seed marks 1–2 lessons complete for the seeded student. curl progress update/read matches manual calculation; instructor analytics counts match seed data. Browser: student completes lessons, watches progress bar update, "Continue" lands correctly; instructor views matching analytics.

---

## Key Files & Directories Reference

```
backend/app/
  models/__init__.py        # re-export every new model here (required for Alembic autogenerate)
  api/router.py             # register every new route module here
  core/deps.py               # get_current_user, require_role, ensure_course_owner_or_admin, (Phase 2+) get_current_user_optional
  services/                  # storage.py (Ph.1), enrollment.py (Ph.2), razorpay_client.py (Ph.3) — new in this plan
  seed.py                     # extend every phase, keep runnable end-to-end via `python -m app.seed`
  alembic/versions/44da05ac9c3d_create_users_table.py   # current head; each phase chains down_revision from the prior phase's migration

frontend/src/
  lib/dal.ts                  # requireRole (existing), getOptionalSession (Ph.2+) — new in this plan
  lib/api-client.ts            # apiFetch — new in Phase 1, reused every phase after
  lib/types.ts                  # hand-written TS mirrors of backend *Read schemas — new in Phase 1, extended every phase
  proxy.ts                       # unchanged across Phases 1–5 (see cross-cutting decisions)
  app/instructor/courses/[id]/edit/page.tsx   # grows tabs across phases: content (Ph.1) → batches (Ph.4) → analytics (Ph.5)
  app/admin/{courses,enrollments,orders}/page.tsx   # thin list/report views reusing instructor routes per D4
```

## Verification Approach — Summary

Each phase extends `backend/app/seed.py` so `docker compose exec backend python -m app.seed` (or a local `alembic upgrade head && python -m app.seed`) always leaves the DB ready to verify that phase from a clean slate. Each phase's write-up above has its own curl sequence (role/ownership/gating checks) and browser click-through — follow those in order; don't skip to a later phase's UI checks before its backend routes exist.
