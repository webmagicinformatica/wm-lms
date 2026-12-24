# Admin scripts (GitHub Actions → "Run a course setup script")

Run from **Actions → Run a course setup script → Run workflow**. Pick the script; fill **args** only for scripts that take arguments
(letters, digits, spaces and `@ . _ + -` only).

A run may take up to 40 minutes; every script is safe to run again.

| Script | What it does | args |
|---|---|---|
| `grant_premium` | Gives one learner Premium Career without payment (test or complimentary accounts). Extends it if they already have Premium. Shows in Admin → Revenue → Premium | `<email or the part before @> [days]`, e.g. `dab8106` (1 year) or `someone@example.com 30` |
| `reset_two_factor` | Switches two-step sign-in off for one admin or instructor (lost phone and backup codes with no other admin to reset it from Admin → Users, or after `JWT_SECRET_KEY` was rotated). They then sign in with just their password and should set it up again in Security. Logged on the server | `<full email>`, e.g. `owner@example.com` |
| `resend_failed_reminders` | Puts come-back reminders that failed on a day back in the queue: the hourly reminder run then sends them in its normal hourly batches (nothing is sent by the script itself; sending ~400 at once used up Azure's hourly email limit on 30 Nov). Skips anyone who has since received one. Dry run unless `--apply` | `YYYY-MM-DD`, then `YYYY-MM-DD --apply` |
| `clear_error_logs` | Deletes Admin → Error log rows logged before a date (India time), e.g. the 29 Nov reminder burst once it is dealt with. Dry run first: prints how many rows would go, by kind. The same thing is in Admin → Error log → Clear errors before | `--before YYYY-MM-DD`, then `--before YYYY-MM-DD --apply` to delete |
| `payment_reconcile_check` | Read-only (23 Dec, after the checkout ReadTimeouts): did anyone pay without getting what they paid for? Compares Razorpay's captured payments with the site's orders, cart checkouts and Premium auto-pay charges, lists PAID course orders with no enrolment, and counts checkout attempts that never got a Razorpay order (nobody could pay those). Prints counts and dates only. Changes nothing: any fix is done by hand after a look | optional number of days, default `30` |
| `payment_health_check` | Read-only (24 Dec, PAY-01): why checkouts don't complete. Site orders paid online by kind and status and per day; whether PAID orders were marked by the browser's verify call or by the payment webhook (and how many rows a webhook ever wrote); Razorpay's status of the site's orders (created / attempted / paid); Razorpay payments by status and method, failures by Razorpay's error source, step, reason and code; authorized-not-captured payments; auto-pay subscriptions by status; payment rows in the error log. Prints counts and categories only (no people, amounts per person or ids). Changes nothing | optional number of days, default `14` (max 90) |
| `find_text` | Read-only: lists where a word or phrase appears in stored site content (every text column), with a snippet | the word or phrase, e.g. `Dabeer` |
| `remove_dabeer_mentions` | One-off (P2-35): replaces "by dabeer.ai" in course descriptions and the `dabeer-ai-practice` notebook name in a lab with neutral wording. Dry run unless `--apply` | `--apply` to save |
| `clean_content_html` | P10-01: cleans the HTML already stored in lesson bodies, lab instructions and course descriptions with the same allowlist that every new save now uses (removes scripts, event handlers, unsafe links, styles other than colour/alignment, and embeds that aren't YouTube or Vimeo players). Dry run first: lists each row that would change and what would be removed. Run once after the P10-01 deploy | none (dry run), then `--apply` |
| `unpublish_sample_jobs` | Sets the 4 sample jobs (Acme Corp, CloudNine Systems, PixelForge, NeuralWorks AI) to draft; nothing deleted | none |
| `add_job_sources` | Adds the companies in `backend/app/scripts/data/job_sources.json` (293 job boards checked on 30 Nov: 130 with roles in India, the rest watched for India/remote roles) to Job Feed → Companies. Skips ones already there | none |
| `fetch_jobs` | Runs the jobs feed now (company job boards → filters → AI review → approval queue), same as Admin → Job Feed & Approvals → Fetch now. Adds the starter companies if there are none | none |
| `set_site_switches` | Sets Admin → Site Features switches (same as saving that page); prints all switches before and after | pairs of `<switch> on/off`, e.g. `courses_visible off signups_enabled on emails_enabled off` |
| `set_lesson_videos` | Attaches YouTube videos to a course's lessons by exact lesson title (video URL, YouTube as provider, length from YouTube). Video list: `backend/app/scripts/data/lesson_videos/<course-slug>.json`. Course status and everything else stay unchanged; prints unmatched titles and every lesson's video status. To add more videos: append to the JSON, merge, run again (safe to re-run) | `<course-slug>`, e.g. `aws-foundation` |
| `generate_job_assessments` | AI assessments for all published jobs (needs an active AI connection) | none |
| `create_aws_cloud_practitioner_prep`, `create_azure_fundamentals_az_900_prep`, `create_terraform_associate_004_prep`, `create_kubernetes_essentials_cka_ckad` | Phase 6 (P6-04): create or update the four exam prep courses (new ones start as Coming soon; re-running keeps the status you set) (sections, lessons, quizzes) and link each to its certification and mock test, so study plans can point to lessons. Safe to run again: re-running updates in place without duplicates | none |
| `set_course_price_and_publish` | Owner, 20 Dec: sets course prices (INR) and publishes Coming-soon courses the way the admin course editor does, including the one-time launch announcement ("Notify me" waitlist email and new-course push), and sets the course's free previews (lesson 1 and lab 1). Items `slug price` or `slug price publish`, separated by spaces. Dry run unless `--apply`. Only Coming soon and Published courses; a draft or archived course or a bad item stops the run before anything changes. Safe to re-run (no second announcement) | `linux-for-beginners 99 publish azure-foundation 129`, then the same with `--apply` |
| `set_free_previews` | Owner, 23 Dec: makes **lesson 1 and lab 1** of every Published and Coming-soon course free previews (logged-out visitors can open them once the course is Published; a Coming-soon course's previews stay closed until it is published). Lesson 1 = first lesson in course order, lab 1 = first lab; a course with no lab gets only the lesson. Only switches previews on (ones set by hand stay and are listed), and notes when lesson 1 or lab 1 is shared with other courses (it is a preview there too). New courses get this automatically on import and in `set_course_price_and_publish`. Dry run unless `--apply` | none or course slugs, then the same with `--apply` |
| `remove_free_wording` | Owner, 23 Dec: removes wording that calls a paid course free ("a free, hands-on course", "Free Course Intro"…) from the course's title, description, page lists, SEO fields and its section, lesson, lab and quiz text; prints old and new for each change and lists every other "free" it keeps (a free GitHub account, free tiers of ChatGPT). Default courses: AI for Beginners, Prompting for Professionals, AI Builder; `--all` takes every Published and Coming-soon course (Coming-soon prep courses at ₹0 included) (owner: no paid course says "free"), and on those courses' own page fields also "Free Prep Course", "free hands-on labs" and similar, and removes a `free` tag. `--site` also fixes the welcome and course-launch emails and the new-course push text. Prices and videos untouched. Dry run unless `--apply` | none, course slugs or `--all`, optional `--site`, then add `--apply` |
| `update_azure_foundation` | **Not in the workflow since P10-11** (its files are in wm-content, and a merge there updates the course through the content library API). By hand only: `python -m app.scripts.update_azure_foundation <folder>` with wm-content's `build-azure` output (plus `icons/`): page copy, tools and icons, cover, free first lesson, section quizzes and guided labs, deleting labs that aren't in the files (labs with a video are only detached) | (by hand) |
| `import_course_outline` | **Not in the workflow since P10-11**: courses load from wm-content through the content library API, which runs this importer. By hand only, with a bundle file built in wm-content: `python -m app.scripts.import_course_outline <slug> --bundle=PATH [--dry-run] [--replace [--clear-progress]]`. New courses start as **Coming soon**; a published course keeps its status; lessons and labs are matched by key, then title; a lesson or lab with a video is never deleted; `--replace` backs up to Blob first and is refused for published courses and when learner records point at what it would remove | (by hand) |
| `course_learner_records` | Read-only (CB21, 23 Dec): before a course's content is replaced, prints its status, price, sections, lessons (videos by provider, lessons shared with other courses), quizzes and labs; enrolments by source and status; orders by status and payment method with sums; and lesson progress, bookmarks, notes, ratings, community posts, quiz attempts and lab progress as rows and distinct learners. Counts only, no personal data. Changes nothing | course slugs, e.g. `aws-certified-solutions-architect-associate` |
| `update_learning_path` | REV-FDE-05, 23 Dec: fills a learning path's page fields and course order from `backend/app/scripts/data/learning_paths/<slug>.json`: outcomes, audience, prerequisites (one point per line), FAQs, and `courses` (order and the stage label shown above each group). A key left out is left as it is; `courses` must list exactly the courses already in the path (it never adds or removes one). Prints old and new values. Same fields as Admin → Learning paths. Dry run unless `--apply`; safe to re-run | `forward-deployed-engineer`, then `forward-deployed-engineer --apply` |
| `set_course_status` | Changes a course's status, e.g. back to Coming soon while its videos aren't ready (public page with Notify me, no enrolment, not in the catalog) | course slugs, then the status, e.g. `docker-zero-to-pro COMING_SOON` |
| `retire_course` | Retires a duplicate course in favour of the main one: archives it (hidden), moves its certification prep-plan and exam-domain links, learning-path steps and homepage featured slot to the main course, and enrols its active learners in the main course at no charge. Never deletes the old course, enrolments, orders or progress. Add the old slug to `RETIRED_COURSES` in `frontend/next.config.ts` for the permanent URL redirect | old slug, main slug, then `--apply` to save, e.g. `aws-cloud-practitioner-clf-c02-prep aws-certified-cloud-practitioner --apply` |
| `set_course_images` | Uploads the cover images in `backend/app/scripts/data/course_images/<slug>.jpg` (house style, made with `docs/design/course-images/render.js`) and sets them on those courses; the share image follows automatically. A course that already has a cover is skipped unless `--replace` is given. `--missing` only lists courses without a cover (not archived), with their tools and sections, and changes nothing | optional course slugs (default: every image in the folder), optional `--replace`; or `--missing` |
| *Apply course images* (workflow, not a script) | Uploads `ops/course-images/`, `ops/learning-path-images/`, `ops/certification-images/`, `ops/blog-images/` (`<slug>.jpg\|png`) and `ops/tool-icons/<tool-slug>.svg`, and sets each as that item's picture or tool icon; prints the old URL first; runs on push of those folders to a `claude/` branch, or by hand with an optional `only` folder | none |
| `import_mock_tests` | Imports question banks from `backend/app/scripts/data/mock_tests/` (see docs/mock-tests.md); also possible from Admin → Mock Tests | none |
| `setup_youtube_links` | Footer YouTube link and subscribe prompts | none |
| `site_stats` | Prints site statistics | none |
| `self_paced_mode` | Self-paced wording and settings | none |
| `create_ai_blog_posts`, `create_docker_zero_to_pro`, `tidy_footer_links`, `backfill_newsletter_from_enrollments` | One-off content/data scripts | none |

## claim_video_lessons

`claim_video_lessons <slug> [<slug> ...]`: claims every lesson of these courses that still needs a video (7-day
claim), so the renderer's uploads are accepted. Needed after `tools.curriculum assign-ids`; re-run if a claim lapses.

## claim_youtube_lessons and restore_youtube_lessons (P8-27)

Moving the old courses' lessons from YouTube to Blob after they are re-rendered from their own source (BLUEPRINT v48
"P8-27"). Both take lesson ids and/or `--course <slug>`, and are dry runs unless `--apply`. They print lesson ids,
titles and a fingerprint of each YouTube id (first 10 hex digits of its sha256), **never the video links**: Actions
logs are public and some of these videos are unlisted.

- `claim_youtube_lessons --course ai-for-beginners --apply`: claims (7 days) each lesson whose video is a YouTube link,
  used only in coming-soon, draft or published courses, and keeps its YouTube id on the pipeline row. The pipeline
  API then accepts a Blob upload for it; the YouTube video plays until the new video is attached. Re-run if a claim
  lapses.
- `restore_youtube_lessons <lesson_id> --apply`: the way back. The lesson plays its saved YouTube video again, its
  Blob upload is deleted and the claim is released.

## clear_youtube_lab_videos and restore_youtube_lab_videos (P8-40)

The old lab walkthrough videos on YouTube carry the old dabeer.ai branding, so they come off the site until they are
re-made (owner decision P8-39, 23 Dec 2026). The labs stay: learners still see each lab's written guide. Nothing is
deleted from YouTube. Both take lab ids, `--course <slug>` (repeatable: the labs attached to that course) and/or
`--all`, and are dry runs unless `--apply`. Like the lesson scripts they print lab ids, titles and a fingerprint of
each YouTube id (`yt#` + first 10 hex digits of its sha256), plus counts, **never the video links**.

- `clear_youtube_lab_videos --all --apply`: for every lab whose video is a YouTube link (in a course or not), saves
  the YouTube id on the lab's pipeline row (`video_pipeline_labs.youtube_id`) and clears the lab's video. Its
  duration and everything else stay. Other-language videos are left as is and named in the outcome. Labs with no
  video or another kind of video are skipped; running it again changes nothing. The video pipeline can then fill
  the lab like any lab with no video.
- `restore_youtube_lab_videos <lab_id> --apply` (or `--course`, or `--all`: every lab with a saved id): the way
  back. A lab that still has no video plays its saved YouTube video again; a lab with a video now ("it has a video
  now; restore by hand") is never overwritten. The saved id stays.
