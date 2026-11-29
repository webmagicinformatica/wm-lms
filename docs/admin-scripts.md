# Admin scripts (GitHub Actions → "Run a course setup script")

Run from **Actions → Run a course setup script → Run workflow**. Pick the script; fill **args** only for scripts that take arguments
(letters, digits, spaces and `@ . _ + -` only).

| Script | What it does | args |
|---|---|---|
| `grant_premium` | Gives one learner Premium Career without payment (test or complimentary accounts). Extends it if they already have Premium. Shows in Admin → Premium & Subscriptions → Members' passes | `<email or the part before @> [days]`, e.g. `dab8106` (1 year) or `someone@example.com 30` |
| `fetch_jobs` | Runs the jobs feed now (company job boards → filters → AI review → approval queue), same as Admin → Job Feed & Approvals → Fetch now. Adds the starter companies if there are none | none |
| `generate_job_assessments` | AI assessments for all published jobs (needs an active AI connection) | none |
| `import_mock_tests` | Imports question banks from `backend/app/scripts/data/mock_tests/` (see docs/mock-tests.md); also possible from Admin → Mock Tests | none |
| `setup_youtube_links` | Footer YouTube link and subscribe prompts | none |
| `site_stats` | Prints site statistics | none |
| `self_paced_mode` | Self-paced wording and settings | none |
| `create_ai_blog_posts`, `create_docker_zero_to_pro`, `tidy_footer_links`, `backfill_newsletter_from_enrollments` | One-off content/data scripts | none |
