# WebMagic LMS: tracker

**Current: Phase 10 · Content library, safer content, smoother videos and labs** (plan: BLUEPRINT v25; review `reviews/2026-12-19-lessons-and-labs.md`) · Updated 22 Dec 2026
Plan: [`BLUEPRINT.md`](BLUEPRINT.md) · Shipped: [`CHANGELOG.md`](CHANGELOG.md) · Rules: [`CLAUDE.md`](../CLAUDE.md), BLUEPRINT §4

| Done | In progress | To do | Waiting on you |
|---:|---:|---:|---:|
| 284 | 1 | 95 | 19 |

Statuses: `blocked` (waiting on you) · `in_progress` · `todo` · `done`. Owner: **Claude** or **You**.
Before starting an item Claude sets it to `in_progress`; when it ships it becomes `done` with its PR number.

## Resume here (for a new session)

- **Lab test run (owner, 30 Dec):** rows LT-xx, plan BLUEPRINT v101, how-to `testing/lab-test-run/README.md`, results `testing/lab-test-run/results/`. Local labs run in the container first; cloud and GitHub-UI labs static-checked until Y-53 / Y-54.
- **More labs (owner, 30 Dec):** rows LM-xx, BLUEPRINT v100, detail in `labs-plan.md` "More labs". Proposed 77 labs (31 thin spots, 9 capstones × 4, 10 timed exam sets); owner chose the recommended options (LM-00); order: exam sets (LM-50..54) → thin spots → capstones.
- **Lab coverage (owner, 24 Dec):** rows LAB-xx. 264 new labs in 36 courses, guides first, videos later (`labs-plan.md`, `labs-to-record.md`). Agentic course first, then highest gap; one stream per cloud.
- **Phase 10 (19 Dec): content library and safer content.**
  - Plan: BLUEPRINT v25, Phase 10. Review: `reviews/2026-12-19-lessons-and-labs.md`. Owner decisions are row P10-00.
  - Order: 10a safety (P10-01..04) → `wm-content` repo and code-only site (P10-10..13) → videos/labs/publish
    (P10-20..24) → retire studio and YouTube code (P10-30..33) → daily writing (P10-40).
  - 10a shipped 19 Dec (#190, #191, renderer #36): HTML cleaned on save and the 786 older rows cleaned on the live
    site; stable keys; DB tests in CI.
  - `wm-content` exists (P10-10, wm-content #1): 326 lessons, 259 labs, 8 courses; its tools rebuild today's
    bundles byte for byte. The site's content import API and token are live (P10-11 part 1, #194; body cap #195).
  - wm-content loads every course itself (P10-11 done): dry run on PRs, import on merge; published courses only
    added to and edited (owner, 19 Dec). wm-lms holds no course content any more. P10-12 done: a lesson key is one lesson across courses for new imports; 145 older copies have their own video on both sides and wait on the owner (Y-35, then P10-14). P10-13 done (20 Dec): wm-content's "Sync to renderer" writes renderer jobs after each import; Linux is queued. Next: P10-20 (uploads without claims, rerender).
  - Never touch the lab recording VM. Never force-push the renderer.
- **Course covers (owner, 23 Dec: "update course image and share image with icon used for tools"):** rows CI-xx. Every course without a cover gets the house-style cover from `render.js`. **Every course build from now on: make the cover with render.js and run set_course_images before publishing** (HANDOFF "Cover").
- **Course builds, wave 2 (owner, 22 Dec): one session per course, end to end to published:** CB4 LFCS (`lfcs-exam-prep`), CB5 AWS Security Specialty (`aws-certified-security-specialty-exam-prep`), CB6 Cloud and DevOps Interview Prep (`cloud-devops-interview-prep`), CB7 Prometheus PCA (`prometheus-certified-associate-pca-exam-prep`), CB8 GitHub Administration GH-100 (`github-administration-gh-100-exam-prep`): the next five in `curriculum-resume.md`. Each session adds its own CBn-xx rows. Renders are dispatched by hand as soon as jobs are in; published at ₹99–149 by size once every lesson has its video.
- **Decision (owner, 22 Dec): no Anthropic API key for course writing.** Waves 2 and 3 (CB4–CB13) are written by the Claude Code sessions themselves, as CB1 was (lessons, scripts, labs, quizzes, mock tests); the paid Curriculum workflow and `mock` stage are not run. No API run had started when this was decided.
- **Course builds, wave 3 (owner, 22 Dec: "more courses"):** CB9 Certified Argo Project Associate (`capa-argo-exam-prep`), CB10 HashiCorp Vault Associate (`hashicorp-vault-associate-exam-prep`), CB11 Google Cloud Professional Cloud DevOps Engineer (`google-cloud-professional-cloud-devops-engineer-exam-prep`), CB12 AI Automation With n8n (`ai-automation-with-n8n`), CB13 AI Coding Assistants for Engineers (`ai-coding-assistants-for-engineers`): the next five in `curriculum-resume.md`, same rules as wave 2.
- **Course builds, wave 4 (owner, 23 Dec: "pick up 5 more courses and do its prep work … once the rendering is done, it could be published"):** CB14 LLMOps (`llmops-running-ai-in-production`), CB15 Forward Deployed Engineer's Playbook (`working-with-customers-fde-playbook`), CB16 Generative AI on AWS Bedrock (`generative-ai-on-aws-bedrock`), CB17 AWS Generative AI Developer Professional AIP-C01 (`aws-generative-ai-developer-professional-exam-prep`), CB18 Azure AI Fundamentals AI-901 (`azure-ai-fundamentals-ai-901-exam-prep`): next five in `docs/curriculum-resume.md` order, one session each, written in-session (no API key). Briefs: `docs/briefs/cb14.md`…`cb18.md`.
- **Course builds, wave 5 (owner, 23 Dec: "Work on new course 5 more"):** CB19 Azure AI Apps and Agents Developer AI-103 (`azure-ai-apps-and-agents-developer-ai-103-exam-prep`), CB20 Google Cloud Generative AI Leader (`google-cloud-generative-ai-leader-exam-prep`), CB21 AWS Solutions Architect – Associate SAA-C03 (`aws-certified-solutions-architect-associate`), CB22 AWS CloudOps Engineer – Associate SOA-C03 (`aws-certified-sysops-administrator`), CB23 AWS Developer – Associate DVA-C03 (`aws-certified-developer-associate`): rows 18, 19, 22, 23 and 24 of `docs/curriculum-resume.md`, one session each, written in-session (no API key). CLF-C02 (row 21) waits: two CLF-C02 courses exist on the site (`aws-certified-cloud-practitioner` and `aws-cloud-practitioner-clf-c02-prep`) and need one decided first. Briefs: `docs/briefs/cb19.md`…`cb23.md`.
- **Course builds, wave 6 (owner, 23 Dec: "Add more course like start work"):** CB24 SAP-C02, CB25 DOP-C02, CB26 AZ-104 (rows CB26-xx), CB27 AZ-305, CB28 AZ-400, CB29 CLF-C02 (`aws-certified-cloud-practitioner`), CB30 AZ-900 (`microsoft-azure-fundamentals`); one session each, written in-session. Decisions (owner, 23 Dec): existing learners — "Same rule for all" (replace, everyone enrolled keeps access; stop and ask if real paid orders or real progress); duplicates — "Rebuild main one, retire short one" (`aws-cloud-practitioner-clf-c02-prep` and `azure-fundamentals-az-900-prep` are hidden and redirected to the main course, their learners get the main course). Briefs: `docs/briefs/cb24.md`…`cb30.md`.
- **Course builds, wave 7 (owner, 23 Dec: "take more 5 course"):** CB31 Kubernetes: Zero to Pro (`kubernetes-for-beginners`), CB32 KCNA (`kcna-exam-prep`), CB33 CKA (`cka-exam-prep`), CB34 CKAD (`ckad-exam-prep`), CB35 CKS (`cks-exam-prep`); one session each, written in-session; shared `k8s-*` lessons via a wm-content registry. Same learner and duplicate rules as wave 6 ("Replace; tiny progress is fine"). Briefs: `docs/briefs/cb31.md`…`cb35.md`.
- **Course builds, wave 8 (owner, 24 Dec: "Okay work on next 5 courses"):** CB36 Cloud and AI Security Engineer SC-500 (`microsoft-azure-security-technologies`), CB37 Azure AI Cloud Developer AI-200 (`microsoft-certified-azure-developer-associate`), CB38 Google Cloud Foundation (`google-cloud-foundation`), CB39 Cloud Digital Leader (`google-cloud-digital-leader`), CB40 Associate Cloud Engineer (`google-cloud-associate-cloud-engineer`): rows 30, 31, 33, 34 and 35 of `docs/curriculum-resume.md` (row 32 AZ-400 was built as AZ-401 by CB28). One session each, written in-session; Azure lessons shared via `azure-shared.md`, Google Cloud via a new `gcp-shared.md` (CB38 owns `gcp-core.*`). Same learner and duplicate rules as wave 7. Briefs: `docs/briefs/cb36.md`…`cb40.md`.
- **Course builds, wave 9 (owner, 24 Dec: "Next 5"):** CB41 Google Cloud Professional Cloud Architect (`google-cloud-professional-cloud-architect`), CB42 Python for Cloud, DevOps and AI (`intro-to-python`), CB43 Networking for Cloud and DevOps (`networking-for-cloud-and-devops`), CB44 Cloud Computing Fundamentals (`cloud-computing-fundamentals`), CB45 Terraform: Zero to Pro (`terraform-for-beginners`): rows 36, 42, 43, 44 and 45 of `docs/curriculum-resume.md`. One session each, written in-session; new shared families `gcp-pca.*`, `python.*`, `net.*`, `cloud-fund.*`, `tf-core.*` (CB45 plans for reuse by the Terraform Associate course, row 46). Same learner and duplicate rules. Briefs: `docs/briefs/cb41.md`…`cb45.md`.
- **Course builds, wave 10 (owner, 25 Dec: "Take on new course" → "Yes" to the next 5):** CB46 HashiCorp Terraform Associate (004) (`hashicorp-certified-terraform-associate`; replaces the 2 old Terraform Associate pages, audit item 3), CB47 Ansible: Zero to Pro (`ansible-for-beginners`), CB48 GitOps with Argo CD (`gitops-with-argo-cd`), CB49 Observability: Prometheus, Grafana and OpenTelemetry (`observability-prometheus-grafana-opentelemetry`), CB50 Platform Engineering and SRE (`platform-engineering-and-sre`): rows 46–50 of `docs/curriculum-resume.md`. One session each, written in-session; same learner and duplicate rules. Briefs: `docs/briefs/cb46.md`…`cb50.md`.
- **Course build: AWS Certified AI Practitioner (AIF-C01) (22 Dec, its own session):** rows CB3-xx. Done: published at ₹149 on 22 Dec, with every video and the AIF-C01 mock tests.
- **Course build: Google Cloud Professional Agentic Architect (21 Dec, its own session):** rows CB2-xx. Written by the API (US$11.52), reviewed, imported, all 53 videos attached and **published at ₹149 on 22 Dec**.
- **Course build: Linux: Zero to Pro (19 Dec, its own session):** rows CB1-xx. Written, reviewed and imported
  (wm-content #5, #6), still Coming soon. Left: videos, queued 20 Dec and rendering (CB1-09), and the owner's publish (CB1-10).
- **Video pipeline + own player (8d/8e, 13 Dec):**
  - Claude writes, the renderer's daily GitHub run renders 30 a day into Blob, and the site's own player plays them.
    YouTube is off.
  - Read HANDOFF "Video pipeline and our own player" first.
  - Azure Foundation: 42 lessons, still coming soon.
  - Next: P8-26 (delete the 9 YouTube copies after the 14 Dec run), P8-21 (daily writing session for the next empty
    course, Google Cloud Foundation), P8-27 (re-rendering the old courses from their source, its own session, 23 Dec).
- **Branch:** `claude/ecstatic-mendel-e2mmkl` (merge to `main` deploys; GitHub deletes the branch after a squash merge,
  so re-push it with `git push -u origin claude/ecstatic-mendel-e2mmkl` and sync with `git merge origin/main`).
- **Phase 8 (13 Dec):** AI course studio shipped (branch `claude/quirky-euler-qohurr`). Spec `course-studio.md`,
  ops notes in HANDOFF "AI course studio", test report `testing/p8-course-studio.md`. Renderer repo
  `webmagicinformatica/wm-course-renderer` (public). Next: owner setup Y-24/Y-25, then P8-06 (YouTube) and P8-07 (labs,
  after the P8-00c decision).
- **Live:** everything up to Phase 6 plus P6-15..P6-19 (email budget, prep courses Coming soon + covers, Mock tests in
  the menu with Premium last, 293 job-feed companies, Premium link preview) is merged and deployed (last PR #135).
- **Phase 7 auto-pay** (P7-01..P7-06) is built, reviewed twice (findings and fixes in `docs/testing/p7-autopay.md`)
  and shipped (#137). It stays hidden until the Razorpay keys and webhook secret are set and Subscriptions is on
  (Y-17). Next: owner runs the Razorpay test-mode checklist in HANDOFF ("Premium monthly auto-pay"), then launch.
- **Running on its own:** come-back reminders go out in hourly batches of 40 (P6-15); the 29 Nov failed reminders were
  re-queued. The jobs feed AI-reviews 80 roles a day from the 349 found on 30 Nov.
- **Live admin tasks** run through GitHub Actions → "Run a course setup script" (list in `docs/admin-scripts.md`);
  error log via the "Show error log" workflow. Cloudflare blocks scripted logins (HANDOFF).

## Waiting on you

| ID | What's needed | Where |
|---|---|---|
| Y-59 | **Connect the marketing repo to Azure** (MK-02): run the four commands in the `wm-marketing` README ("One-time Azure setup") in Azure Cloud Shell, and save the last line as that repository's Actions secret `MARKETING_BLOB_SAS_URL` (never in chat). Then tell Claude. | Azure Cloud Shell, GitHub |
| Y-58 | **Turn on the contact-form CAPTCHA** (CF-04): Cloudflare → Turnstile → Add widget (name "Contact form", hostnames `webmagicinformatica.com` and `www.webmagicinformatica.com`, mode Managed). Add its two keys as GitHub repository secrets: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (site key) and `TURNSTILE_SECRET_KEY` (secret key). Then re-run the "Build and deploy" workflow. Until then only the hidden trap field is on | Cloudflare dashboard, GitHub → Settings → Secrets |
| Y-53 | **Lab test run: cloud sandboxes** (LT-30): owner, 30 Dec: "decide later". Cloud labs stay on static checks until then. When ready: a separate AWS account, Azure subscription and Google Cloud project used only for labs, each with a budget alert and least access; estimate for one full pass AWS ~US$75, Azure ₹4,000–8,000, GCP US$40–80 | Later |
| Y-54 | **Lab test run: GitHub test org** (LT-31; owner said yes, 30 Dec): (1) create a free organization used only for tests, e.g. `wm-labs-sandbox`; (2) Settings → Billing: Actions, Packages and Codespaces spending limits US$0; (3) install the Claude GitHub App on that org with "All repositories" (github.com/apps/claude/installations/select_target); (4) tell Claude the org name. No token needed | GitHub |
| Y-47 | **Razorpay: turn on UPI AutoPay for Subscriptions** (PAY-01, why the ₹499 auto-pay shows only Cards and EMandate): Dashboard → Subscriptions → Settings → UPI on (and recurring debit cards if offered); if there's no toggle, ask Razorpay support to enable UPI AutoPay on Subscriptions. No code change needed | Razorpay dashboard / support |
| Y-50 | **Decide the course-audit items** (`testing/course-audit-2026-12-24.md`): (1) Terraform Associate plan: the two Coming-soon pages (one stored at ₹5,000, old 003 outline) (C7); (2) practice exams: reword "includes two practice exams" or give the pack with each exam-prep course (M1); (3) "Prepares you for" badges on every exam-prep course, or none (M2); (4) GitHub GH-900/200/300/500 mock packs: build? (M4); (5) 11 prices off the size rule (M5); (6) empty Coming-soon pages: fill or move to Draft (M8); (7) hide the YouTube lesson-1 previews on the 5 old courses until P8-27 lands? (C1) | Chat |
| Y-46 | **AI-200 course: rename its old certification badge** (CB37-12). The "Prepares you for" badge on `/courses/microsoft-certified-azure-developer-associate` still reads "Microsoft Certified Azure Developer Associate" (AZ-204, retired). It is a Tool of kind *cert* attached to the course, which the content import doesn't manage. Rename it to "Microsoft Certified: Azure AI Cloud Developer Associate", or remove it from the course (other Azure courses show no badge) | Admin → Tools (or Admin → Courses → this course) |
| Y-43 | **Tick what to build from the website review** (P9-05): `docs/reviews/2026-12-22-site-review.md`. The top three are done (pricing page #260, Premium wording #260, ads removed #462) and the Docker course no longer says "Free" in its search title (it is ₹99); the other items wait on your ticks | Chat |
| Y-32 | **Raise the Anthropic API spend limit** (P9-26) when you want the remaining 50 courses written: console.anthropic.com → Settings → Limits (about US$450–600 for all; or it resets on 1 Jan 2027). Then tell Claude to resume from `docs/curriculum-resume.md` | Anthropic console |
| Y-28 | **Azure lab login for recording** (P9-19): create a separate pay-as-you-go **lab subscription** with a budget alert (e.g. ₹1,500/month), and an Entra user (e.g. `labs@…`) that is **Owner on that subscription only**, with an authenticator app (TOTP) for MFA. Add three secrets in `wm-course-renderer` → Settings → Secrets and variables → Actions: `AZ_LAB_USER`, `AZ_LAB_PASSWORD`, `AZ_LAB_TOTP_SECRET` (the setup key shown when adding the authenticator). Never paste them in chat | Azure portal + GitHub |
| Y-27 | Optional: remove the `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN` secrets from `wm-course-renderer` and rotate the Google client secret (it was pasted in chat) once the 9 videos are deleted | GitHub, Google Cloud |
| Y-19 | Optional: clear the old (fixed) entries in Admin → Errors, or tell Claude "clear the error log" | Admin → Errors |
| Y-01 | **Change the admin password** (it was shared in chat again on 29 Nov, evening) | Your profile |
| T-01 | **Joint testing session**: click through [`testing/joint-testing-checklist.md`](testing/joint-testing-checklist.md) on the live site and report what looks wrong | Live site |
| Y-02 | Review the first jobs from the feed: approve the good ones, reject the rest | Admin → Careers → Job Feed & Approvals |
| Y-07 | Re-upload your CV on account dab8106 to confirm the parsing fix picks up every company | Student → CV Builder → Upload CV |
| Y-16 | Ask Azure for a higher email limit: steps and ready-to-paste text in [`azure-email-limit-request.md`](azure-email-limit-request.md) (portal only: the CLI/API refuse tickets on the free support plan, tried 30 Nov). Domain is verified (SPF, DKIM). Asking 100/min, 1,000/hour. Tell me when approved and I raise BULK_EMAILS_PER_HOUR | Azure portal |
| Y-15 | Optional: make the new "Frontend" and "Backend" PR checks required on main (GitHub → repo Settings → Branches → add a rule for main → Require status checks). See HANDOFF §3b | GitHub settings |
| Y-13 | After P6-05 ships: verify the site in Google Search Console (paste the meta tag in Settings → Website & SEO → SEO & marketing) and submit the sitemap | Google Search Console |
| Y-14 | After P6-07 ships: set up two-step sign-in on your admin account (authenticator app) and keep the backup codes safe | Profile → Security |
| Y-11 | Confirm the homepage claims as they read now (25 Dec): "from 230+ Google reviews · 10K+ learners" and the footer's "Learners from 50+ Countries" (the old "2,000+ Certified Students" / "8+ Years Teaching" are gone). Editable in Settings → Website & SEO | Admin |
| Y-12 | Decide whether choosing **weekly** job alerts in onboarding should also stop Premium follow-up nudges and course-skill tips (today it does, and says so) | – |
| Y-10 | Decide what a referral credit earns now that mock tests are Premium-only: today a credit still unlocks one certification's full exams for good (no purchase involved). Alternative: Premium days | – |
| Y-09 | Check **Replies go to** on the Email sending page and set a Notify email if it says "not set" | Admin → Settings → Email & notifications → Email sending |

## Course audit (24 Dec 2026, read-only)

Report: `testing/course-audit-2026-12-24.md` (7 critical, 13 major, 15 minor). Owner decisions are Y-50.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| AUD-01 | done | Read-only quality audit of all 58 published and 6 Coming-soon courses, catalog, paths, certification pages and mock packs (API, admin read-only scripts, Playwright desktop + iPhone 13) | QA | Claude (this PR) |
| AUD-02 | in_progress | C2: the shared lesson "Docker in CI with GitHub Actions…" plays YouTube in GH-200, DevSecOps and CI/CD: re-render and attach (or fold into P8-27); handed to the P8-27 session (24 Dec) | Content | Claude |
| AUD-03 | in_progress | C3: count YouTube lab videos per course (add labs to `course_learner_records`); feeds P8-31/P8-40; handed to the P8-27 session (24 Dec) | Backend | Claude |
| AUD-04 | done | C6: "Practice for" card picks the wrong pack (SAA-C03 course shows SAP-C03): prefer the course's own exam; shipped in PR #440 | Backend | Claude |
| AUD-05 | todo | C4: SC-500 course badge still "Azure Security Engineer Associate" (with Y-46): rename the cert Tool | Admin | You / Claude |
| AUD-06 | done | M3: merge 6 duplicate certification pages and retire/redirect the AZ-400 page; PR #440 added the script and redirects; the six merges ran on 25 Dec (old pages are drafts, 2 track followers moved, old URLs 308 to the main pages) | Data | Claude |
| AUD-07 | in_progress | M6, M7, M11, minor wording/order items: wm-content fixes (lab counts, AZ-400 lesson, CodeGuru, Projects classic, SAP-C03 highlights, borrowed titles, ordering) and re-renders; page copy and placement in wm-content #102 (waiting for merge); lesson-title fixes need a rewrite and re-render | Content | Claude |
| AUD-08 | in_progress | M9 + M12: `/practice/docker-first-container` redirects to a missing slug; unknown course pages return 200 instead of 404. Docker redirect in PR #440; the 200 status is by design (streamed page with noindex) | Frontend | Claude |
| AUD-09 | done | m1: Azure Foundation lab chapters files missing in Blob (lab 1 confirmed). By design: chapters are optional and VM lab recordings make none; no change | Ops | Claude |

## Phase 2 · Premium awareness and conversion

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P2-01 | done | Decisions: order 2a→2b→2c→2d; free learners get a locked AI tab with a sample answer; multi-agent builds with model routing; `CLAUDE.md` updated | Decision | You |
| P2-02 | done | Phase 2 plan improved (BLUEPRINT v3) | Planning | Claude |
| P2-03 | done | 2a Plan badge in header and profile menu; "Upgrade to Premium" in profile menu; Upgrade in site menu (#112) | Frontend | Claude |
| P2-04 | done | 2a Dashboard banner for free learners: what Premium adds for them (#112) | Frontend | Claude |
| P2-05 | done | 2b Locked "Ask AI" in lessons for free learners (sample Q&A + upgrade) (#112) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P2-06 | done | 2c "Jobs this course prepares you for" + "Skills you'll earn" on course pages (#112) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P2-07 | done | 2c Lesson "Add these skills to my CV" (AI for Premium, upgrade for free) (#112) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P2-08 | done | 2d Upgrade moments: lesson/course completion, mock-test results, job pages (#112) | Frontend | Claude |
| P2-09 | done | Learner and admin guides, changelog, test report, screenshots (#112) | Docs / Quality | Claude |

## Phase 2b · CV builder and job page fixes (owner feedback 29 Nov)

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P2-10 | done | CV upload doesn't extract experience at different companies properly (seen on account dab8106) (#112) | Backend / AI | Claude |
| P2-11 | done | CV Builder: each column must scroll on its own (#115) | Frontend | Claude |
| P2-12 | done | Better CV templates (current ones look poor) (#115) | Frontend | Claude |
| P2-13 | done | CV creator reworked into a proper editor (layout, live preview, flow) (#115) | Frontend | Claude |
| P2-15 | done | Lessons: make Ask AI prominent (not just a tab) so learners are tempted to use it (#112) | Frontend | Claude |
| P2-16 | done | Lessons: rename the "Careers" tab to "Jobs" and lead with "this course makes you eligible for these jobs" (#112) | Frontend | Claude |
| P2-17 | done | Student dashboard (`/student`) redesigned (owner: "needs to be redesigned") (#114) | Frontend | Claude |
| P2-19 | done | Paths & tracks: a track is "yours" only after you start it (Start track button); separate sections for started tracks, tracks you've touched via courses, and recommendations (#113) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P2-18 | done | Rewards and Refer a friend shown on the dashboard (out of the sidebar); Certificates moved under Learn (sidebar + My Learning tab) (#113) | Frontend | Claude |
| P2-14 | done | Job "Am I eligible?" page: too much white space; use the desktop width properly (#115) | Frontend | Claude |

## Phase 2c · Upsell and site navigation (owner feedback 29 Nov)

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P2-20 | done | Header: drop the "Free" pill; show the plan as small text under the name ("Free" in red, "Premium" in gold); Upgrade to Premium stays in the profile menu (#116) | Frontend | Claude |
| P2-24 | done | Profile menu: Rewards and Refer a friend links for learners (owner: Rewards as a profile-menu item) (#116) | Frontend | Claude |
| P2-25 | done | Student sidebar: Career shows Jobs for you, CV Builder, Applications, Mock Interviews as separate items; the Premium link is hidden for Premium members (#116) | Frontend | Claude |
| P2-26 | done | Paths & tracks (and dashboard track cards): use the track and course images; less plain (#120) | Frontend | Claude |
| P2-27 | done | Student sidebar: Certificates (now a My Learning tab) and Browse Catalog removed; My Tracks and Mock Tests added (#116) | Frontend | Claude |
| P2-28 | done | Error log fixes: daily come-back reminders sent ~530 emails at once and exhausted the DB connections (all failed, plus that day's daily report) → background emails now send at most 4 at a time; deleting a course with discussion posts crashed → clear 409 message (#116) | Backend | Claude |
| P2-21 | done | Homepage sells Premium Career (what it adds, price, CTA) (#121) | Frontend | Claude |
| P2-23 | done | Premium notifications (owner approved all five parts): welcome + checklist, first-week nudges, value alerts, pass-expiry reminders + renew/yearly upsell, preferences and caps, admin note (#121) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P2-30 | done | Admin email pages (Email sending + Gmail): says plainly that Azure Communication Services sends all email; old Gmail SMTP record folded away as "backup, not used" (owner: why does it show Google SMTP?) (#119) | Frontend | Claude |
| P2-29 | done | Re-send the ~530 come-back reminders that failed on 29 Nov; unpublish the 4 sample jobs (as drafts). 30 Nov: of 528 failed on 29 Nov, 118 were re-sent before Azure's hourly limit stopped the rest (429); the other 410 were put back in the queue at 04:27 UTC and go out in the new hourly batches (P6-15). The 4 sample jobs were unpublished 18:41 UTC on 29 Nov | Ops | Claude |
| P2-22 | done | Site menu redesigned: clearer organisation of courses, learning paths, career tracks, certifications and mock tests, with Premium upsell built in (#120) | Frontend | Claude |
| P2-33 | done | Job pages: say the company that's hiring (by name) instead of "Hiring partner" (#120) | Frontend | Claude |
| P2-34 | done | Admin form to configure Azure Communication Services (endpoint, sender, access key or managed identity, test) like AI Models, instead of server-only settings; switch endpoints without code changes (#120) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P2-35 | done | Remove "Designed and reviewed by Dabeer, produced with AI, every lab tested" and every mention of Dabeer from the site (code and stored content): course-page line (#120); 2 course descriptions + 1 lab step scrubbed on live with `remove_dabeer_mentions` (#122). Private records left; YouTube link kept (P2-50) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P2-31 | done | Decision: build all five parts of the Premium notification plan; re-send the failed reminders; unpublish the 4 sample jobs; web search stays parked | Decision | You |
| P2-32 | done | Y-03 resolved: Premium is switched on for the live site (checked 29 Nov) | Ops | You |

## Phase 2e · Mock tests sell Premium (owner: "mock tests are another Premium feature we forgot")

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P2-36 | done | Decision: mock tests Premium-only (existing buyers keep access); free 15-question readiness check; Premium-only AI tutor + study plan; new packs CLF-C02, AZ-900, AZ-104, CKA, CKAD, Terraform Associate, AI-900 | Decision | You |
| P2-37 | done | Mock tests become Premium-only: "Included in Premium" + Get Premium on pack pages and catalog; ₹499 buy removed from the UI; past buyers keep access; Premium page/menu/homepage say "every certification mock test" (#123) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P2-38 | done | Free 15-question, 20-min readiness check per pack (signed-in), domain readiness bars, 3 reviewed questions, unlock prompt, retake every 7 days, results email (#123) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P2-39 | done | Premium perks: Ask the AI tutor on any reviewed question (30/day); study plan after each exam linking weak domains to our lessons (#123) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P2-40 | done | Placement: "Practice for <exam>" on related course pages and the lesson Jobs tab, readiness check on course completion, dashboard Get certified card, job pages that mention a covered certification, Premium page section (#123) | Frontend | Claude |
| P2-41 | done | Public, indexable mock test pages: exam domains and weights, 5 sample questions, FAQ, course links, structured data (#123) | Frontend | Claude |
| P2-42 | done | New pack: AWS Certified Cloud Practitioner (CLF-C02) (#123) | Content | Claude |
| P2-43 | done | New pack: Microsoft Azure Fundamentals (AZ-900) (#123) | Content | Claude |
| P2-44 | done | New pack: Microsoft Azure Administrator (AZ-104) (#123) | Content | Claude |
| P2-45 | done | New pack: Certified Kubernetes Administrator (CKA), scenario questions (#123) | Content | Claude |
| P2-46 | done | New pack: Certified Kubernetes Application Developer (CKAD), scenario questions (#123) | Content | Claude |
| P2-47 | done | New pack: HashiCorp Terraform Associate (004) (#123) | Content | Claude |
| P2-48 | done | New pack: Microsoft Azure AI Fundamentals (AI-900) (#123) | Content | Claude |
| P2-50 | done | Decision: keep the YouTube subscribe link to the @dabeerai channel (exception to P2-35) | Decision | You |
| P2-49 | done | Decision: brand instructor profile; keep trust claims but one consistent source (default 10K+); onboarding gets all four field groups | Decision | You |

## Phase 10 · Content library, safer content, smoother videos and labs (owner, 19 Dec)

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| P10-00 | done | Decisions (owner, 19 Dec): private `wm-content` library; scripts copied to the public renderer; one lesson shared by many courses; Mark lab done; retire the AI studio; keep the renderer history (block new VM names); leave the lab VM as it is; write the remaining courses both ways | Decision | You |
| P10-01 | done | 10a: clean every lesson and lab HTML write (one nh3 allowlist) and backfill what's stored | Backend | Claude (#190, #191) |
| P10-02 | done | 10a: stable `key` on lessons and labs; the importer and Azure script match by key; never delete a lesson or lab that has video | Backend | Claude (#190) |
| P10-03 | done | 10a: DB tests run in PR checks (fail if skipped) | CI | Claude (#190) |
| P10-04 | done | 10a: renderer CI blocks commit messages containing internal host names | Renderer | Claude (renderer #36) |
| P10-05 | done | 10a follow-up (review L7): raw `<tags>` inside code. Root cause: code blocks under numbered lab steps weren't rendered as code (92 labs, 6 lessons in the 7 outline courses), so their HTML was stripped. `wm-content` now renders CommonMark with raw HTML off; the import applies it to these Coming-soon courses | Content | Claude (wm-content #3) |
| P10-06 | done | 10a follow-up (review L8): `update_docker_for_beginners` still deletes video-less lessons without checking learner records; give it the `--replace` refusal or retire the script | Backend | Claude (#197) |
| P10-07 | done | Review follow-up (P10-11 L6): limit request body size in Caddy on `api.*` (a larger limit only for `/api/content-library/*`), so a huge unauthenticated body can't exhaust the backend's memory | Infra | Claude (#195) |
| P10-10 | done | 10b: create private `wm-content`; move `curriculum/`, `tools/curriculum`, outline bundles and Azure data into the library layout (`lessons/<key>`, `labs/<key>`, `courses/<slug>.yaml`) | Content | Claude (wm-content #1) |
| P10-11 | done | 10c: admin content-import API plus a `wm-content` import workflow; remove content from the wm-lms repo and image; `deploy.yml` paths filter. Live 19 Dec: all 8 library courses (Azure Foundation included) import from wm-content; published ones in place only (#199); `curriculum/`, `tools/`, outlines and Azure data removed from wm-lms (#201) | Full stack | Claude (#194, #195, #199, #201; wm-content #2, #4) |
| P10-08 | done | Decision (owner, 19 Dec): published courses update from `wm-content` by "safe auto-update" (add and edit only, never remove, learner records untouched); Azure Foundation too | Decision | You |
| P10-09 | done (wm-content #12) | Port the Curriculum workflow (the generator in GitHub Actions, removed from wm-lms in #201) to `wm-content`, writing into the library layout: run by hand, dry run by default, write commits what finished (also on failure) and opens a PR; exam guides go into the writer's context (wm-content #12). Needs `ANTHROPIC_API_KEY` in wm-content (Y-29) | Content | Claude |
| P10-12 | done | 10d: one Lesson per key across courses; merge the duplicates in the 8 coming-soon courses (keep the video, relink, delete extra blobs). The importer shares by key and merges keyless copies (video kept; learner records block; published courses lose no rows); a shared lesson's length is the library's (15 overrides removed in wm-content); labs are per course, nothing to share | Backend | Claude (#202, #203; wm-content #7) |
| P10-14 | done | Owner decision Y-35 (20 Dec): **leave the 145 shared lessons that have a video on both copies as they are**; each course keeps its own copy and video, nothing is merged or deleted. New shared lessons are one row (P10-12), so this doesn't grow | Decision | You |
| P10-13 | done | 10e: `wm-content` → renderer script sync. Kept the renderer's layout (`jobs/<slug>/<nnn>-<lesson_id>.json` + `.hi.json`; BLUEPRINT v28 says why); wm-content `tools/renderer_sync.py` + workflow "Sync to renderer" (after each import on main or by hand) writes jobs only for lessons without their videos (`/ids` now says what each lesson has), one job per lesson id, holds kept, one renderer PR, never forced; renderer code runs in a job with no secrets. First run: Linux queued (renderer #42); re-runs make no PR. Report `testing/p10-13-renderer-sync.md`. Claims still by `claim_video_lessons` until P10-20 | Renderer + content | Claude (#207, #208, #209; wm-content #8, #9; renderer #42, #43) |
| P10-20 | todo | 10f: upload without claims; `rerender` input that replaces the pipeline's own video at any age; reconcile state with the LMS; Kokoro from Blob everywhere | Renderer + backend | Claude |
| P10-21 | todo | 10g: generated lab cards; `state/labs.json`; lab script schema; retries and masking in publish; one concurrency group per lab | Renderer | Claude |
| P10-27 | done | Decision (owner, 20 Dec): labs **and quizzes** count toward progress; a course needs all items for a certificate from now on, issued certificates stay; labs get a "Complete and continue" button; counts read split ("12 lessons · 5 labs · 3 quizzes") | Decision | You |
| P10-22 | done (#222) | 10g: Mark lab done (`LabProgress`, button on the lab page, ticks in the sidebar) | Full stack | Claude |
| P10-25 | done (#222) | One progress rule (`services/course_progress.py`): lessons + labs + passed quizzes for course %, completion, milestones and certificates everywhere | Backend | Claude |
| P10-26 | done (#222) | Every count on cards, dashboards, paths, certification tracks, the nav menu and the learn sidebar shows lessons, labs and quizzes | Frontend | Claude |
| P10-28 | done (#223) | Homepage course cards: lessons, labs, quizzes and hours as a row of four stats (number over label) instead of one line that wrapped; tool logos move next to the category | Frontend | Claude |
| P10-23 | todo | 10h: "Ready to publish" checklist (blocks instructors, warns admins) | Full stack | Claude |
| P10-24 | todo | 10h: stop coming-soon and draft leaks (captions, chapters, Hindi tracks, preview lessons) | Backend | Claude |
| P10-30 | todo | 10i: retire the AI course studio (code, admin pages, render path, editor and path AI tools) | Full stack | Claude |
| P10-31 | todo | 10i: remove dead YouTube code (LMS and renderer, the job-file `youtube` block) and fix the docs that still describe YouTube | Full stack | Claude |
| P10-32 | todo | 10i: renderer duplicate-code merge; lighter CI for job-only PRs; README lab section | Renderer | Claude |
| P10-33 | todo | 10i: docs refresh (TRACKER resume notes, HANDOFF, course-studio.md, superseded rows: Y-28, P9-19, P8-00c/P8-07) | Docs | Claude |
| P10-40 | todo | 10j: daily scheduled Claude writing session into `wm-content` (after P10-10) | Content | Claude |
| P10-41 | in_progress | Owner (22 Dec): a GCP Agentic Architect video said "GitHub Actions (GH-200) Exam Prep". **Decision: no video names a course** (P10-44). Renderer ignores `course_title`; the sync writes it empty; `rerender_video_lessons` (lesson ids, `--course`, `--all`) claims lessons for re-render; the renderer re-renders every video published before `state/rerender.json` (#229; wm-content #16; renderer #79) | Renderer + content + backend | Claude |
| P10-42 | todo | Before any course is published: every lesson's video is checked (stills of the opening and the end of each reused lesson) and listed in the test report; publishing waits for it | Process | Claude |
| P10-43 | in_progress | Re-render every existing video with no course name: 554 English and 80 Hindi, the GCP Agentic Architect course first (`rerender_video_lessons --all`, then daily runs with limit 100 until none are older than the cutoff) | Renderer | Claude |
| P10-44 | done | Decision (owner, 22 Dec): no video names a course | Decision | You |
| P10-45 | done | Owner (22 Dec): lesson videos show **real product logos** (official files only, never drawn): logo library + manifest in the renderer, auto-matching on title cards, bullets and diagram nodes, `icon` field / `[icon:key]`, writers' guide, notes to CB4–CB13. 430 official logos; renderer #86, wm-content #24, wm-lms #254 and this PR; report `docs/testing/p10-45-product-logos.md` | Renderer + content | Claude |
| P10-46 | done | Decision (owner, 22 Dec): real product logos only, never drawn or AI-made | Decision | You |

## Marketing: WhatsApp Status video for Premium (owner, 23 Dec)

Plan: BLUEPRINT v69 "Marketing: WhatsApp Status video".

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| MV-00 | done | Decision (owner, 23 Dec): concept **C "Learn → Prove → Get hired"**; voice-over with **Kokoro, voice Fenrir**, rendered in the Claude cloud environment (free, open-weight); **English captions only** | Decision | You |
| MV-01 | done (#359) | Every claim checked live (38 courses, 774 labs, 26 mock-test packs, ₹499/month or ₹2,999/year) and phone screenshots of the live site | Marketing | Claude |
| MV-02 | done (#359) | 30 s video, 15 s cut and poster rendered in the brand with a Kokoro Fenrir voice-over; stills of every scene checked, independent review fixed (`testing/mv-whatsapp-status-video.md`) | Marketing | Claude |
| MV-03 | done (#359) | Handed over: files and suggested captions in `docs/marketing/whatsapp-status/README.md` | Marketing | Claude |
| MV-04 | todo | **Post it as your WhatsApp Status** (Claude posts nothing); re-check the numbers before re-posting later | Marketing | You |
| MV-05 | done (#559) | **WhatsApp Status flyer for AI Builder** (owner, 1 Jan: "create a flyer for the AI Builder course"): 1080×1920 image in the brand, every claim checked live, with a caption that carries the link (`docs/marketing/ai-builder-flyer/`). Redesigned the same day after owner feedback; bottom kept clear for the caption | Marketing | Claude |
| MV-06 | todo | **Post the AI Builder flyer as your WhatsApp Status** with the caption (Claude posts nothing) | Marketing | You |
| MV-07 | done (wm-marketing #2, #3, #4) | **WhatsApp Status flyer for the Forward Deployed Engineer career track** (owner, 2 Jan): `wm-marketing` `campaigns/forward-deployed-engineer-flyer/`. Redesigned after owner feedback: too similar to the AI Builder flyer; now shows the ₹799 whole-path price | Marketing | Claude |
| MV-08 | todo | **Post the Forward Deployed Engineer flyer as your WhatsApp Status** with its caption (Claude posts nothing) | Marketing | You |
| MK-00 | done | Decision (owner, 1 Jan): a **private** repository `webmagicinformatica/wm-marketing` holds the marketing rules, captions and image sources; finished images go to Azure Blob Storage | Decision | You |
| MK-01 | done | Repository created: rules, AI Builder flyer source, render with a caption-overlap check, upload script tested against a local stand-in; CI green | Marketing | Claude |
| MK-02 | blocked | First real upload to Azure (container `marketing`); waits on Y-59 | Marketing | Claude |
| MK-03 | todo | After MK-02: move `docs/marketing/` (AI Builder flyer, Premium video) out of wm-lms, so marketing lives in one place | Marketing | Claude |

## CP · Buy a whole career path once (owner, 2 Jan)

Plan: BLUEPRINT v108. Request relayed by the marketing chat.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CP-00 | done | Decision (owner, 2 Jan, marketing chat): 9 career tracks sold once at ₹499 / ₹799 / ₹1,299; rules in BLUEPRINT v108 | Decision | You |
| CP-01 | done (#568) | Backend: path price, `order_courses`, offer with credit, order endpoint, one-step grant, cancel a path order | Backend | Claude |
| CP-02 | done (#568) | Path page: buy card (desktop and phone), owned and ₹0 states; My Learning "Coming soon"; price on the paths list; pricing page FAQ | Frontend | Claude |
| CP-03 | done (#568) | Admin: Price tab on a path, path orders and revenue, "Undo purchase" | Full stack | Claude |
| CP-04 | done (#568) | Tests, screenshots, report `testing/cp-path-purchase.md`, independent review, docs | QA + Docs | Claude |
| CP-05 | done (#568) | Launched Forward Deployed Engineer at ₹799, 2 Jan: live page checked on desktop and phone, marketing chat told | Ops | Claude |
| CP-00b | done | Decisions (owner, 2 Jan): merge and launch #568; no live payment test before the other eight; refund policy page stays as it is, path refunds case by case | Decision | You |
| CP-06 | done (#570) | Switch on the other eight | Ops | Claude |
| CP-07 | todo | Record partial refunds on an order, so revenue and path credit use what was really kept (review, 2 Jan) | Payments | Claude |

## CF · Contact form CAPTCHA (owner, 31 Dec)

Plan: BLUEPRINT v105.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CF-00 | done | Decision (owner, 31 Dec): "I want captcha" on the contact form; Claude picked Cloudflare Turnstile (site already on Cloudflare, free, usually no puzzle) | Decision | You |
| CF-01 | done (#553) | Turnstile on the contact form, checked by the backend; off until both keys are set | Contact | Claude |
| CF-02 | done (#553) | Hidden trap field: bots that fill it get "thanks", nothing saved or emailed | Contact | Claude |
| CF-03 | done (#553) | Rollout: keys through deploy, CSP, compact widget on small phones; tests, screenshots, review | Contact | Claude |
| CF-04 | blocked | Create the Turnstile widget and add the two GitHub secrets (Y-58) | Contact | You |

## TR · Website traffic: people and bots (owner, 30 Dec)

Plan: BLUEPRINT v99.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| TR-00 | done | Decision (owner, 30 Dec): "instead of leaving bots out of the report, add a filter"; also keep crawlers off /login | Decision | You |
| TR-00b | done | Decision (Claude, from the review): robots.txt blocks only /login and /signup; learner pages keep their `noindex` (earlier SEO rule in `models/seo_settings.py`) | Decision | Claude |
| TR-01 | done (#532) | Record every visit labelled `person` / `bot` (migration on `site_visitors`, `site_page_views`) | Backend | Claude |
| TR-02 | done (#532) | "Likely bot" (one view of /login or /signup, no referrer) worked out when reading, old days included | Backend | Claude |
| TR-03 | done (#532) | Admin › Website traffic with a People / Bots / All filter | Full stack | Claude |
| TR-04 | done (#532) | Dashboard tiles and morning email: people, with the bots count beside them | Full stack | Claude |
| TR-05 | done (#532) | robots.txt always disallows /login, /signup and learner pages | Frontend | Claude |
| TR-06 | done (#532) | Tests, screenshots, review, docs | QA + Docs | Claude |

## LT · Lab test run: every lab guide run end to end (owner, 30 Dec)

Plan: BLUEPRINT v101. Results: `testing/lab-test-run/results/`, report `testing/lab-test-run.md`. Fixes in wm-content.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| LT-00 | done | Decision (owner, 30 Dec): test-run every live course's labs, local first at no cost, cloud after sandbox accounts with budget alerts; order by enrolment, then exam prep | Decision | You |
| LT-00b | done | Decision (owner, 30 Dec): Y-53 cloud sandboxes later (static checks only for now); Y-54 yes to a throwaway GitHub org for test runs | Decision | You |
| LT-01 | done | Inventory (1,314 labs by env) and order by enrolment; results format; plan (this section) | Planning | Claude |
| LT-10 | done (wm-content #175, #177; 56 pass, 12 fixed) | Run: Docker, Linux, LFCS | Content QA | Claude |
| LT-11 | in_progress | Run (Kubernetes: Zero to Pro done, wm-content #172): Kubernetes, KCNA, CKAD, CKA | Content QA | Claude |
| LT-12 | in_progress | Run: CKS, CAPA, GitOps with Argo CD, Platform Engineering and SRE | Content QA | Claude |
| LT-13 | done (wm-content #170, #174, #180; 72 pass, 5 fixed) | Run: Terraform, Terraform Associate, Ansible, Vault | Content QA | Claude |
| LT-14 | done (wm-content #168, #176; 72 pass, 32 fixed) | Run: Git, CI/CD, DevSecOps, GitHub exam preps, Interview Prep, AZ-401 local labs (local parts; GitHub-UI parts static until Y-54) | Content QA | Claude |
| LT-15 | in_progress | Run: PCA, Observability, Networking (local parts) | Content QA | Claude |
| LT-16 | in_progress | Run: Python, LLMOps, n8n, AI Builder, AI Coding Assistants, FDE Playbook | Content QA | Claude |
| LT-20 | done | Static check: AWS labs (263: 246 pass, 17 fixed; wm-content #165) | Content QA | Claude |
| LT-21 | done | Static check: Azure labs (210: 183 pass, 27 fixed; wm-content #166, #167) | Content QA | Claude |
| LT-22 | done | Static check: Google Cloud labs (139: 127 pass, 12 fixed; wm-content #164) | Content QA | Claude |
| LT-23 | done | Static check: GitHub-UI labs (160: 93 pass, 67 fixed; wm-content #162, #171) | Content QA | Claude |
| LT-24 | done (wm-content #181; 47 pass, 15 fixed) | Static check: browser, AI chat and document labs (62) | Content QA | Claude |
| LT-30 | blocked | Run the cloud labs in the owner's sandbox accounts, every clean-up confirmed (waits on Y-53) | Content QA | Claude |
| LT-31 | blocked | Run the GitHub-UI labs in a test account (Y-54 deferred by the owner 31 Dec: "whenever we need it, I'll let you know"; static checks stand) | Content QA | Claude |
| LT-40 | in_progress | Independent review of each batch of fixes; merge wm-content PRs (dry-run import first) | QA | Claude |
| LT-41 | todo | Report `testing/lab-test-run.md`, re-record list, CHANGELOG, HANDOFF | Docs | Claude |
| LT-42 | todo | Lessons (not labs) found out of date during the lab run, for the lesson owners: `ai-for-beginners.12`, `.13`, `.15`, `.22` and `ai-at-work-prompting-for-professionals.16` still present custom GPTs (retired 11 Dec 2026), Gems (now Gemini skills) and NotebookLM (now Gemini Notebook) as current; `docker.12` uses `--name a`/`--name b`, which Docker rejects. Videos may show these | Content | Claude |

## Website review fixes (owner, 23 Dec)

Plan: BLUEPRINT v58 · Review: `reviews/2026-12-22-site-review.md`.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| SR-01 | done (#260) | `/pricing` shows what's sold: Premium, one course, one mock test, free; old Trial/Standard cards removed | Frontend | Claude |
| SR-02 | done (#260) | One Premium price phrase everywhere ("₹499/month" while auto-pay is offered) | Frontend | Claude |
| SR-03 | done (#462) | Ads removed (owner, 24 Dec: "I don't want ads on the website"): AdSense script, `ads.txt`, its security-policy hosts and the privacy policy's ad text are gone. Decision row below | Frontend | Claude |
| SR-03d | done | Decision (owner, 24 Dec): **remove ads from the whole site**; the AdSense application (Y-06) is no longer needed | Decision | You |

## TL · Tool logos: missing and wrong logos fixed (owner, 24 Dec)

Owner: "a lot of tools don't have proper images fixed for different courses." Official files only (P10-46). Follow-up to UI-01..06 (#433). Report `testing/tool-logos-audit.md`.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| TL-01 | done (#444) | Audit: every tool and cert on the 58 live courses: 148 with no logo (138 fixed), 1 generic glyph (systemd), 1 course with no tools (AWS Foundation); existing logos checked for wrong marks and resolution | Quality | Claude |
| TL-02 | done (#444) | `set_tool_icons` admin script (dry run, `--apply`, `--missing`) + `data/tool_icons/` manifest and official files (renderer logo library, Azure Public Service Icons, project repos, Simple Icons) | Admin script | Claude |
| TL-03 | done (run 25 Dec) | Ran `set_tool_icons` on the live site after #444 merged (owner OK): dry run, then `--apply`: 138 logos set, systemd replaced, 1 course link added (8 already there); a second dry run changes nothing | Publishing | Claude |
| TL-04 | done (#444) | Before/after screenshots desktop and phone, DB test, independent review; report | Quality | Claude |
| TL-05 | todo | 11 tools with no official logo file found (AppArmor, Calico, Google Workspace, Grok Build, LVM, LinkedIn, Microsoft Copilot, SELinux, SeaweedFS, nftables, tcpdump): keep the neutral letter (owner decision 25 Dec), or the owner supplies files | Content | You |
| TL-06 | done (#479, run 25 Dec) | 9 more tools with no logo, from course changes after the audit: Terraform Associate (cert), Amazon ECS, FastAPI, HCL, LangGraph, Maven, Model Context Protocol, Postman, SonarQube. Applied on live (set 9); AWS Foundation re-linked to CloudWatch after its rebuild dropped it | Publishing | Claude |
| TL-07 | done (#499, run 25 Dec) | Google Colab logo set on live (`--apply`: set 1). Microsoft Copilot has no official file (→ TL-05). 16 live screenshots in `testing/tool-logos-audit/` | Publishing | Claude |
| TL-08 | todo | 4 tools from the Docker: Zero to Pro and AI Builder rebuilds have no logo yet (`--missing`, 25 Dec): BuildKit, Docker Scout, GitHub Container Registry, Google Cloud Run. Add official files to `backend/app/scripts/data/tool_icons/manifest.json` and run `set_tool_icons`, or set them on Admin → Tools | Publishing | Claude |
| TL-09 | todo | AWS Foundation's tool list is replaced on each course re-import (OC4), which drops Amazon CloudWatch; `set_tool_icons` re-linked it twice. Put CloudWatch in the course's own tool list in wm-content, then remove the `aws-foundation` entry from the manifest's `course_tools` | Content | Claude |

## UI · Tool logos readable in both themes (owner, 24 Dec)

Owner: "in the dark theme, black or dark icons aren't visible … if there's a light icon, its colour should change. If the icon is visible in both themes, don't change it." Plan: BLUEPRINT "UI-01..05".

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| UI-01 | done (#433) | Audit every tool logo on every surface, light and dark, desktop and phone; list the ones with poor contrast | Quality | Claude |
| UI-02 | done (#433) | Classifier: each tool logo gets a tone (`dark`, `light`, `ok`) from its pixels against the light and dark card colours, computed once per logo URL on save and by a background sweep (new logos are automatic) | Backend | Claude |
| UI-03 | done (#433) | Theme-aware logos: `dark` logos flip in the dark theme, `light` logos flip in the light theme (and on the always-white home rail tiles), `ok` logos untouched; official files only (P10-46) | Frontend | Claude |
| UI-04 | done (#433) | Tests (classifier unit tests, typecheck, lint, migration), screenshots before/after, `testing/ui-icon-themes.md`, independent review | Quality | Claude |
| UI-05 | done (#433) | CHANGELOG, HANDOFF (logo pipeline), admin help text | Docs | Claude |
| UI-06 | done (#433 merged 25 Dec) | Owner OK to merge #433 (site code; merging deploys). Report `testing/ui-icon-themes.md` | Decision | You |

## Mock tests: buy one pack alongside Premium (owner, 22 Dec)

Plan: BLUEPRINT v47.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| MT-00 | done | Decision (owner, 22 Dec): sell single packs next to Premium at **₹199**, every published pack | Decision | You |
| MT-01 | done (#255) | Backend: `sold_separately` per pack (migration, prices to ₹199), sale rule in `order_pack`, `sales_open` on pack reads, admin read/update, 402 wording, importer default | Backend | Claude |
| MT-02 | done (#255) | Pack page "Buy just this mock test · ₹199" under Get Premium; course/lesson card secondary link; admin price field + "Sell on its own" | Frontend | Claude |
| MT-03 | done (#255) | Tests, screenshots, report `testing/mt-pack-purchase.md`, review, docs (mock-tests.md, guides, CHANGELOG) | Docs + QA | Claude |

## Checkout: Razorpay ReadTimeout (server error alert, 23 Dec)

`ReadTimeout` on `POST /api/orders` (buying a course), 7 times 14-23 Dec. Report `testing/razorpay-timeout.md`.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| RZ-01 | done (#301) | Cause and fix: shorter timeouts, idle connections replaced, `create_order` retried on timeouts/connection errors only with a receipt lookup (no second order), off the event loop; 503 "Payment service is slow, please try again." shown by the course, Premium and mock-test checkout buttons | Full stack | Claude |
| RZ-02 | done (#301, run 51330055647) | Read-only `payment_reconcile_check` admin script, run on the live site (30 days): 21 captured payments, 18 matched, 0 paid orders without enrolment, 0 left by the timeouts; **3 payments on 19 Dec captured at Razorpay with the site order not PAID** (not from the timeouts) | Ops | Claude |
| RZ-04 | done | Decision (owner, 23 Dec): **"Don't do anything"** about the 3 payments of 19 Dec that Razorpay captured but the site never marked paid: no investigation, no enrolment, no refund | Decision | You |
| RZ-03 | done (#301) | Unit tests (mocked timeouts), typecheck, lint, report, review, docs (HANDOFF, guides, admin-scripts, CHANGELOG) | QA + Docs | Claude |

## PAY · Payments not going through, no UPI on Premium auto-pay (owner, 24 Dec)

Owner report (24 Dec): the ₹499 Premium monthly checkout shows only Cards and EMandate, no UPI; many learners say
course payments don't go through. Investigation first; payment code is owner-only (PRs not merged by Claude).
Report `testing/pay-investigation.md`.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| PAY-01 | done (#413, run 51520221345) | Investigation: report `testing/pay-investigation.md`. Causes: UPI AutoPay not enabled for Subscriptions on the Razorpay account (code sets no limits); every deploy changes Server Action ids, breaking Buy/verify on open pages (131 deploys in 14 days; old id → 409 live); the payment webhook never completes orders (0 ever); a lost verify left the button spinning; verify + webhook could fulfil twice | Payments | Claude |
| PAY-02 | done (#413) | Read-only `payment_health_check` admin script (counts only) | Ops | Claude |
| PAY-03 | done (#416) | Payment code: one atomic "mark paid", 10-minute reconcile loop for orders Razorpay captured in the last 48 h, buy buttons that survive a deploy | Payments | Claude |
| PAY-04 | done (#415) | Stable Server Action ids across deploys: owner added GitHub secret `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (25 Dec); checkout action ids checked unchanged across the next deploy | Deploy | Claude |
| PAY-05 | done | Payment webhook on (owner, 25 Dec): the VM `.env` still had the placeholder `RAZORPAY_WEBHOOK_SECRET`; owner set a random one (`openssl rand -hex 32`), recreated the backend and added the Razorpay webhook `/api/payments/webhook` (`payment.captured`, `payment.failed`) with it. Endpoint live (bad signature → 400). Check after the next order: `payment_health_check` [B] shows webhook rows | Payments | You |
| PAY-06 | todo | After the next real payment, run `payment_health_check` and confirm [B] lists webhook rows (secret matches); if not, the secrets differ | Ops | Claude |
| PAY-07 | done | Premium auto-pay webhook on (owner, 25 Dec): Razorpay webhook `/api/subscriptions/webhook` with the six subscription events and the new secret; endpoint live (bad signature → 400). UPI AutoPay on Subscriptions is still Y-47 | Payments | You |
| REC-01 | done | Owner-box recheck (25 Dec, live checks): Y-18 done (Cloudflare rate limit now skips `/_next/`, 100 per 10 s); Y-45 decided 23 Dec (CB27-03a, replaced, live as AZ-305 Exam Prep); Y-26 not needed (said so 23 Dec); Y-24/Y-25 not needed (AI course studio is being retired, P10-30); PAY-03 merged 24 Dec (#416). Still open after checking: Y-46 (AI-200 page still says AZ-204), Y-47 (no recurring UPI on the account), Y-51 (CI/CD search title still says GH-200), Y-13 (no Search Console tag on the homepage), Y-15 (main has no required checks) | Docs | Claude |

## Free previews and "free" wording (owner, 23 Dec)

Owner decisions from the parent chat (23 Dec). Plan: BLUEPRINT v53 "Free previews and paid AI courses".

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| FP-00 | done | Decisions (owner, 23 Dec): (1) free previews **"Yes, all courses"**: lesson 1 and lab 1 of every published and Coming-soon course, automatic for new courses; (2) wm-content **"Keep public"**, Y-41 closed; (3) AI for Beginners, Prompting for Professionals and AI Builder **stay paid**: every "free" wording about them goes, prices and videos untouched | Decision | You |
| FP-05 | done | Decision (owner, later on 23 Dec): remove "free" wording from **every paid course**, not only the three AI courses | Decision | You |
| FP-01 | done (#290) | Free previews: one rule (`services/free_previews.py`) used by a new `set_free_previews` admin script (dry run, `--apply`), the content importer and `set_course_price_and_publish`; preview items open to logged-out visitors only through a Published course | Backend | Claude |
| FP-02 | done (#290, #293) | `remove_free_wording` admin script (#290; `--all` for every paid course): removes "free" claims about the course from title, description, page lists, SEO, section, lesson, lab and quiz text (prints old and new); site-wide check of homepage, pricing, emails and footer | Content | Claude |
| FP-03 | done (#296) | Run both scripts on the live site (dry run, then `--apply`). Done 23 Dec: 53 previews, 30 wording changes (runs 51302133468, 51303131645). then AWS Foundation and the four ₹0 prep courses (run 51306693069, 15 changes) | Ops | Claude |
| FP-04 | done (#293, #296) | Tests, live check (desktop 1440 + iPhone 13, logged out, two courses), report `testing/free-previews.md`, independent review, docs (admin-scripts, guides, HANDOFF, CHANGELOG) | QA + Docs | Claude |

## Complete paths and a jobs section (owner, 24 Dec)

Owner: make sure every learning, career and certification path has all the relevant courses; plan missing courses
as Coming soon; add a "jobs this path prepares you for" section. Plan: BLUEPRINT v87 `PATH-xx`.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| PATH-01 | done | Plan (BLUEPRINT v87) and audit of 15 paths, 39 certification pages and 64 courses | Plan | Claude |
| PATH-02 | done (#454) | Research: roles, skills and experience from real job ads for each career path; gap check; exam facts for GH-900/200/300/500 | Research | Claude |
| PATH-03 | done (#442) | Admin scripts: `update_learning_path` adds/removes courses and creates a path; `update_certification_path`; `create_coming_soon_courses` | Backend | Claude |
| PATH-04 | in_progress | Coming-soon course pages for the planned courses PATH-02 backs | Content | Claude |
| PATH-05 | in_progress | Every learning path: courses, order, stages, outcomes, audience, prerequisites, FAQs; new GitHub path | Content | Claude |
| PATH-06 | in_progress | Every certification page: prerequisite courses before the exam course (data for all 39 in #442; applied on live after merge) | Content | Claude |
| PATH-07 | in_progress | Certification pages for GH-900, GH-200, GH-300, GH-500 (facts checked; mock packs later) | Content | Claude |
| PATH-08 | done (#449) | Jobs section backend: roles on paths and certification pages, public endpoint with live matches | Backend | Claude |
| PATH-09 | done (#449) | Jobs section on path and certification pages (desktop and phone), admin editing and help text | Frontend | Claude |
| PATH-10 | in_progress | Role data for every path and certification page | Content | Claude |
| PATH-11 | todo | Tests, screenshots, independent review, docs (guides, HANDOFF, CHANGELOG) | QA | Claude |
| PATH-12 | todo | Apply on live (dry run first) and check every page | Ops | Claude |

## Review: Forward Deployed Engineer learning path (owner, 22 Dec)

Owner: "review the FDE learning path" (`/learning-paths/forward-deployed-engineer`, 5 courses). A review only: no live content, price or publish change, no API spend; small site bugs fixed through a PR.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| REV-FDE-01 | done (#257) | Review of the path: role fit vs 25 real FDE job ads, each course (status, counts, videos, sample quality, video course names, price), the path page (desktop + iPhone 13, links, SEO), 12 ranked recommendations and decisions D1–D6. Report `reviews/2026-12-22-fde-learning-path.md` | Review | Claude |
| REV-FDE-02 | done (#257) | Path page fixes (every path): "N learners in these courses" instead of "students enrolled" (the count is learners of the path's courses), phone price tile "course N" instead of "price", sign-in `next` straight to `/learning-paths/<slug>` | Frontend | Claude |
| REV-FDE-03 | done | Owner decisions (23 Dec, in chat): **yes** to filling the path page (outcomes, audience, prerequisites, FAQs), changing the course order, fixing the GCP course's lab guides before they are recorded, and removing "free" from paid courses (already done by FP-02, #290/#293). /pricing was already fixed by SR-01 (#260). **The Playbook course (D1): the owner does not see how it helps the path** ("not sure by doing this playbook thing how will it help"); CB15 had already started writing it from the 23 Dec brief, and CB15 published it at ₹129 the same day (wm-content #34); it stays in the path as the last step. D3 and D6 not answered | Decision | You |
| REV-FDE-04 | done (wm-content #43) | GCP Agentic Architect content fixes from the review: retired `gemini-2.5-flash` (retired 20 Oct 2026) → `gemini-3.8-flash`, which is offered only at `global`/`us`/`eu`, so model calls move to `global` while Cloud Run, BigQuery and Model Armor stay in `us-central1`; "Agent Studio" name; Agents CLI modes (quiz 04 Q10); preview caveats (Agent Gateway screening, PAB for Agent Identity). wm-content PR, safe auto-update | Content | Claude |
| REV-FDE-06 | todo | Videos still showing the old text after REV-FDE-04: lessons .12, .13, .14, .37 show `gemini-2.5-flash` in code scenes, .05 says "Agent Platform Studio", .15 and .39 use the old Agents CLI mode wording, .30 shows `us-central1` for model calls. Update their `video.json` to match the reading notes and re-render (with P10-43) | Content + renderer | Claude |
| REV-FDE-05 | done (#312) | Path page filled and reordered: admin script `update_learning_path` (data file `scripts/data/learning_paths/forward-deployed-engineer.json`: outcomes, audience, prerequisites, 6 FAQs, course order with stage labels: Optional: new to AI → Build AI products → Deploy them anywhere (Docker, AWS, GCP Agentic Architect) → Work with customers (Playbook)); dry run then `--apply` through "Run a course setup script" | Content + backend | Claude |

## Video player: next lesson in full screen (owner, 22 Dec)

Plan: BLUEPRINT v35.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| VP-01 | done | "Next" control in the player (control bar / phone centre row, Shift+N), "Up next" card in the last 15 s and at the end, locked state, hidden on the last item; full screen kept across the move where the browser allows, "Continue in full screen" otherwise; iPhone: leave native full screen at the end, Media Session next track | Frontend | Claude (#236) |
| VP-02 | done | Tests (desktop + phone screenshots, no horizontal scroll), report `testing/vp-next-lesson-fullscreen.md`, independent review, CHANGELOG, learner guide | Docs + QA | Claude (#236) |

## SEO: course pages (owner brief, 22 Dec)

Rank higher on Google, starting with `/courses/azure-foundation` (plan: BLUEPRINT v31).

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| SEO-01 | done | robots.txt always lists `Sitemap: https://webmagicinformatica.com/sitemap.xml` (#228) | Frontend | Claude |
| SEO-02 | done | Course JSON-LD completed: full description, image, inLanguage, offers.category, hasCourseInstance (Online, courseWorkload). Google no longer shows Course rich results (retired 2025); kept for Bing and AI search (#228) | Frontend | Claude |
| SEO-03 | done | Meta and OG descriptions end at a sentence or word, sitewide; Azure Foundation description rewritten (~155 characters) in wm-content (#228, wm-content #15) | Frontend + content | Claude |
| SEO-04 | done | BreadcrumbList JSON-LD on course pages (Home > Courses > course) (#228) | Frontend | Claude |
| SEO-05 | done | Azure Foundation SEO title and first line use searched terms ("Azure course", "hands-on labs", "AZ-104"); H1 unchanged (Y-38) (wm-content #15) | Content | Claude |
| SEO-06 | done | Search Console read (24 Dec): brand searches bring almost all clicks; 380 pages checked one by one; AZ-104 and AWS Cloud Practitioner course pages crawled but not indexed. Report: `docs/seo/2026-12-24-search-console.md` (#434) | Research | Claude |
| SEO-07 | todo | Course page weight: ~490 KB of HTML, reduce it | Frontend | Claude |
| SEO-08 | done | Decision (owner, 24 Dec): Claude picks the leader course per topic. **Azure: Azure Foundation**, chosen by Claude on merit (broadest beginner course, 42 labs, one per lesson, against 10–16 in the exam courses; the searches "Azure course" and "Azure training" come mostly from beginners; the exam courses keep their exam-code searches). Other leaders as in BLUEPRINT v85; revisited when the quality score (SEO-11) has data | Decision | Claude |
| SEO-09 | in_progress | Keyword map: one search phrase per course (`docs/seo/keyword-map.md`); Azure Foundation stops competing with the AZ-104 course; course, certification and mock-test pages of the same exam get different jobs (AZ-104 and AWS Cloud Practitioner course pages are crawled but not indexed); Azure done first: `docs/seo/keyword-map.md`; Azure live (#458, wm-content #106), other topics next | Content | Claude |
| SEO-10 | done | Links point to the leader: path page "Start here" first, "Start with <leader>" on each topic course, homepage, menu, blog (#460; live 24 Dec: "Start here" card from each topic path's first course; homepage/menu/blog links follow with SEO-11) | Frontend | Claude |
| SEO-11 | todo | Quality score per course (weak courses stay on Google, not promoted: owner, 24 Dec) (admin only) from completion, lesson ratings, refunds, videos, labs, enrolments; plus a "Leader of its topic" switch | Full stack | Claude |
| SEO-12 | todo | SEO launch checklist for new courses (in the course workflow and admin help) | Docs + content | Claude |
| SEO-13 | todo | Ask learners who finished a course for a rating; show stars on course pages | Full stack | Claude |
| SEO-14 | todo | Monthly SEO report per leader page from Search Console | Research | Claude |
| SEO-15 | done | Not-indexed reasons and search queries read through the API; six dead 2018 sitemaps removed from Search Console (#434) | Research | Claude |
| SEO-16 | done | Full Search Console API access through the owner's sign-in (OAuth, siteOwner): `ops/search-console/` (#426); connected 24 Dec | Ops | Claude |
| SEO-17 | done | Old live-class URLs (`/classrooms`, `/events`, `/talk-to-advisor`) answered 404: a permanent redirect to `/courses` while live training is off (#435) | Frontend | Claude |
| SEO-18 | done | `www.webmagicinformatica.com` redirects to the main address (it served a duplicate copy) (#435) | Ops | Claude |
| SEO-19 | done | Decisions (owner, 24 Dec): weak courses stay on Google but aren't promoted; old Thane searches ignored; the OAuth client secret is left as it is | Decision | You |
| SEO-20 | done | Thin certification pages: AZ-104, AWS Cloud Practitioner, Terraform Associate and CKAD had no description or exam facts (their pack files had them, but the import only fills empty fields when asked): `certification_fill_empty` on, then `import_mock_tests` (#439; imported 24 Dec, live; sitemap resubmitted) | Content | Claude |
| SEO-21 | done | Duplicate certification pages (six pairs): done under AUD-06 (PR #440 plus the six `merge_certification` runs on 25 Dec); old URLs redirect permanently to the main pages | Full stack | Claude |
| SEO-22 | done | Learning path pages: search title "<topic> Learning Path" / "<role> Career Path"; a short description gets the course count and the first (leader) course. Heading and card names unchanged (#458; live 24 Dec) | Frontend | Claude |
| SEO-23 | todo | Certification page search titles: "<code> exam" first (today "Microsoft Certified: Azure Solutions Architect Expert" has no AZ-305; AZ-900 and AZ-104 lack "exam"). Page copy is PATH-06's data files: agree with that stream, then a search-title rule like the paths' | Frontend + content | Claude |
| SEO-24 | done | Old classroom pages forward to their topic's learning path, not the catalog ("devops training online" ranked 6th on `/classrooms/devops-training-online`; the agentic AI one had 94 impressions) (#505; live 25 Dec: devops → /learning-paths/devops, AI → /learning-paths/ai) | Frontend | Claude |
| SEO-25 | done | Every topic: leader rechecked (AWS → AWS Foundation; DevOps → the DevOps path page), leader search titles phrase-first and ≤ ~40 characters (wm-content; GitHub courses untouched), exam-heavy topic paths titled "<topic> Certification Path" ("aws certification": 1,009 impressions at position 7 went to the homepage); map in `docs/seo/keyword-map.md` (#505, wm-content #149; live 25 Dec) | Frontend + content | Claude |
| SEO-26 | done | Words people search (Google suggestions, India, 25 Dec): "Course syllabus" heading on course pages, "course fee" by the price, exam fees with a rupee figure ("USD 150 (about ₹14,000)"), DevOps path description and FAQs for "devops course syllabus" / "devops roadmap" (#523; live 25 Dec, DevOps path text applied with update_learning_path) | Frontend + data | Claude |
| SEO-27 | done | Mock-test pages show up to 25 free questions with explanations, no login (winners for "<exam> practice test" show 20–50; ours showed 5), using only questions already public on the topic pages (owner, 25 Dec); year in the title (live 25 Dec, #529). From `docs/seo/2026-12-25-competitor-analysis.md` | Full stack | Claude |
| SEO-28 | done | Articles that small sites rank with, one a day at 9:00 IST (owner, 25 Dec), each linking its hero page: DevOps roadmap 2027 (India), DevOps course syllabus, AWS certification path guide, AZ-104 30-day plan, CKA task-style questions, Terraform 004 changes (#556: six articles 1–5 Jan, workflow "Publish the day's article" at 9:00 IST, cloud scheduled task "Daily SEO article" at 6:00 IST writes one a day from `docs/seo/article-queue.md`) | Content | Claude |
| SEO-29 | todo | Honest backlinks: dev.to/Hashnode cross-posts, a free GitHub roadmap repo (no paid links). Owner 25 Dec: course-site listings (Class Central, Careers360, Shiksha) skipped for now, learner Google reviews not now | Research | Claude |
| SEO-30 | done | Owner decision Y-51 (25 Dec): CI/CD with GitHub Actions search title → "CI/CD Course with GitHub Actions" (no GH-200 claim); only `page.seo_title`, course untouched. wm-content #161 | Decision | You |

## Lab videos (LV, owner, 30 Dec)

Owner: lab videos for the labs on all 63 live courses. Plan: BLUEPRINT v102 "Lab videos for every course", detail
and costs [`lab-videos-plan.md`](lab-videos-plan.md). A lab's video is made only after the guide-testing session
marks its guide pass or fixed. Never touch the lab recording VM; never force-push the renderer.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| LV-00 | done | Decision (Y-55, 30 Dec): generated videos for every lab, **one course at a time, the owner names the course and when**; English first. Until then: shared support and one sample (BLUEPRINT v103) | Decision | You |
| LV-01 | done | Survey: 1,380 labs, 42 with a video (Azure Foundation, lab VM), YouTube lab videos off since P8-40, daily pipeline lessons-only and idle; labs split 770 terminal / 610 UI; learners per course (site_stats run 52805631579); options and costs (`lab-videos-plan.md`, BLUEPRINT v102) | Planning | Claude |
| LV-02 | done (renderer #140) | Renderer: lab jobs in the daily pipeline (`jobs/<slug>/lab-<nn>-<lab_id>.json`, `kind: "lab"`, lab upload/attach endpoints, published state by lab id), generated title and end cards from lab data (takes over P10-21's cards), no course name | Renderer | Claude |
| LV-03 | done (renderer #140) | Renderer: `terminal` and `clicks` scenes, script-guide section, validate-jobs rules, sample renders with stills | Renderer | Claude |
| LV-04 | done (wm-lms #537, wm-content #163) | wm-content: `labs/<key>/video.json` format, validator, Sync to renderer writes lab jobs from the course's lab ids | Content tools | Claude |
| LV-05 | todo | Gate: only labs whose entry in `testing/lab-test-results.json` (LT-xx) says `pass` or `fixed` get a script, written from wm-content `main`; generated videos need `how: run` (a static pass suits owner recordings only) | Process | Claude |
| LV-06 | todo | Write lab scripts by course, most learners first (Docker, SAA-C03, AZ-104, AZ-305, AI-200, AZ-900, SC-500, CI/CD, …), batches merged one course at a time | Content | Claude |
| LV-07 | todo | Render through the daily pipeline; check stills from the start, middle and end of each video; test report `docs/testing/lv-lab-videos.md` | Video | Claude |
| LV-08 | todo | Docs: HANDOFF (lab videos), renderer script guide, wm-content README, CHANGELOG, `labs-to-record.md` rows removed as videos attach; independent review | Docs | Claude |
| LV-09 | blocked | (not approved yet: ask the owner when Azure Foundation comes up) Azure Foundation lab cards name the course ("Azure Foundation · Hands-on lab"): neutral cards and default label, then `lab-render` again from the proxies in Blob (no VM), after the guide gate | Renderer | Claude |
| LV-10 | done | Standing rule (owner, 30 Dec): big picture first, why for every component, the running result at the end (URL, the whole flow, `curl`, evidence in each component), clean-up shown. In `labs-plan.md`, `lab-videos-plan.md`, BLUEPRINT v103 decisions | Process | Claude |
| LV-11 | done (wm-content #169) | ShopKart app: small Python app (products and images from private Blob via the identity, cart, checkout writes `orders`, receipt signed with the Key Vault secret, `/healthz`), tested locally (Azurite, Docker image, Playwright) | Content | Claude |
| LV-12 | done (wm-content #169, #173, renderer #141, #142, #143) | ShopKart guides 1-3 rewritten (big picture and diagram, what / why / alternative per component, code zip-deployed from Cloud Shell to App Service so it works on free-credit subscriptions (wm-content #173, renderer #143), run, walk the flow, `curl`, evidence, live "Check your work", clean-up shown) and neutral cards with an `arch` card, lesson 42's video re-rendered; report `testing/lv-shopkart-capstone.md` | Content | Claude |
| LV-13 | todo | Renderer `browser` scene (URL bar and a screenshot of our own app) for future generated lab videos; built on a branch, parked (owner, 31 Dec: ShopKart is recorded, not generated) | Renderer | Claude |
| LV-14 | done | **Owner, 31 Dec: re-record the ShopKart labs on a real deploy** (the lab VM's flow, `lab-render`), following [`shopkart-recording-brief.md`](shopkart-recording-brief.md). **1 Jan: recorded** by the Azure Foundation chat on the lab VM (no owner sign-in needed): all three parts on one real deployment in Central India (B1, no quota fallback), English narration scripts written, blurred proxies and `script.json` uploaded to `lab-recordings/azure-foundation/capstone-shopkart-{1,2,3}/`, everything deleted and the vault purged on camera; guide fixes from the real portal in wm-content #189. Report: [`testing/lv-shopkart-recording.md`](testing/lv-shopkart-recording.md). Next: the lab-videos chat renders (`lab-render`, en) and swaps the videos **1 Jan: rendered and live** (lab-render runs 53166357923, 53166362083, 53166366063; English only, 6:39, 6:08, 5:03); old Hindi tracks dropped on attach. | Video | Claude |
| LV-15 | in_progress | Replacing the published ShopKart videos: `rerender_video_labs` (LMS, admin-approved, 7 days) then `lab-render` with the lab id; stills and report `docs/testing/lv-shopkart-recording.md`; the replacement's attach drops the old Hindi track (Hindi paused for ShopKart, owner 31 Dec) | Video | Claude |
| LV-16 | todo | The rule applied to the other capstones and multi-lab builds (audit list first, then fixes per course) | Content | Claude |
| LV-17 | done | **Owner, 2 Jan: make the lab videos for Docker: Zero to Pro** (17 labs, first course named under Y-55). Run all 17 guides end to end in the labs' own dev container on a temporary GitHub runner job (never on the site's VM) and keep the real output. **Done 2 Jan:** all 17 run; three guide fixes (wm-content #190), the main one the capstone's web health check | Content | Claude |
| LV-18 | done | Docker: Zero to Pro: 17 English scripts (`labs/docker-zero-to-pro.*/video.json`) from the guides and that output: big picture, why, running result, clean-up; validated; reviewed by a different agent. **Done 2 Jan** (wm-content #190) | Content | Claude |
| LV-19 | done | Docker: Zero to Pro: sync to the renderer, render, check stills (start, middle, end) of every video, attached on the site; report `docs/testing/lv-docker-lab-videos.md`, CHANGELOG, `labs-to-record.md`. **Done 2 Jan:** 17 of 17 rendered, checked and attached (wm-course-renderer #145, #146). Report: [`testing/lv-docker-lab-videos.md`](testing/lv-docker-lab-videos.md) | Video | Claude |
| LV-20 | done | **Owner, 2 Jan: not happy with the Docker lab videos** ("These labs should run on my actual machine. If it's running a container, it will show how to open that container. You're just running the commands in a simulated environment"). Decision: **real screen recordings** on a separate Linux desktop, **a new Azure machine where the labs are done end to end** (owner, same day; not the site's VM, not the lab recording VM), a real terminal and the container opened in a real browser; **the guides stay on Codespaces** | Decision | You |
| LV-21 | in_progress | Desktop recorder in wm-course-renderer (`src/desktop/`): a real Linux desktop on the Azure machine `docker-lab`, a terminal and a browser driven by real typing and clicks, timed to the narration. Works; PR next | Video | Claude |
| LV-22 | done | Sample: lab 01-1 as a real recording (8:41). **Owner approved the style, 2 Jan** ("much better than what you created previously"). It goes live with its updated guide (LV-24) | Video | Claude |
| LV-23 | in_progress | After the owner approves the sample: the other 16 labs recorded the same way, checked, and replaced on the site | Video | Claude |
| LV-24 | todo | **Owner, 2 Jan: say where the lab runs.** Every Docker lab video says it runs on a Linux machine on Azure, and that any other cloud provider or your own laptop with Docker Desktop works too. The 17 guides get the same choices (Codespaces stays as one of them), with what differs for each: installing Docker and how to open the container in the browser. Lab 01-1 first, with the sample | Content | Claude |
| LV-25 | done | **Owner, 2 Jan: the sample's approach becomes the rule set for labs in every course, now and in future.** [`lab-rules.md`](lab-rules.md), linked from CLAUDE.md, `labs-plan.md` and `lab-videos-plan.md`. New lab videos are real recordings, not generated ones (replaces that part of Y-55) | Decision | You |

## LM · More labs: thin spots, capstones, timed exam sets (owner, 30 Dec)

Owner: more labs on top of LAB-xx. Plan: BLUEPRINT v100; per-lab detail in [`labs-plan.md`](labs-plan.md) "More
labs"; every new lab goes into [`labs-to-record.md`](labs-to-record.md) and is reported to the lab test-run session.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| LM-00 | done | Decision (owner, 30 Dec, "go with recommended"): all three parts (77 labs); capstones as labs at the end of the anchor course's last section; 4 milestone labs each; up to about ₹100 per capstone with clean-up | Decision | You |
| LM-01 | done | Gap analysis of the 17 "at target" courses (+ Docker, AI Builder, AWS Foundation), capstone and exam-set plan (BLUEPRINT v100) | Planning | Claude |
| LM-02 | todo | Tell the lab test-run session every new key as each batch merges | Process | Claude |
| LM-10 | todo | GH-200: +3 (JavaScript action, Docker container action, Actions Runner Controller) | Content | Claude |
| LM-11 | todo | GH-500: +2 (custom patterns and validity checks; Copilot Autofix and a campaign) | Content | Claude |
| LM-12 | todo | LFCS: +1 (sudoers, PAM password quality and lock-out) | Content | Claude |
| LM-13 | todo | Kubernetes: Zero to Pro: +3 (own Helm chart, Pod hardening, monitoring) | Content | Claude |
| LM-14 | todo | Terraform Associate: +5 (objectives 1, 2, 3, 5 and a real-cloud lab) | Content | Claude |
| LM-15 | todo | Terraform: Zero to Pro: +3 (AWS, Azure, plan/apply in GitHub Actions with OIDC) | Content | Claude |
| LM-16 | todo | Python: +2 (Lambda with S3, SQL and regex) | Content | Claude |
| LM-17 | todo | AI Coding Assistants: +2 (MCP server with limited tools, prompt injection contained) | Content | Claude |
| LM-18 | todo | Google Cloud Foundation: +3 (Pub/Sub, Cloud SQL, IAP) | Content | Claude |
| LM-19 | todo | Docker: Zero to Pro: +2 (networks and volumes drill, buildx multi-platform) | Content | Claude |
| LM-20 | todo | AI Builder: +2 (agent tracing and cost, checkpoint and resume) | Content | Claude |
| LM-21 | todo | AWS Foundation: +3 (Session and Patch Manager, EventBridge and Step Functions, AWS Backup) | Content | Claude |
| LM-30 | todo | Capstone, DevOps on AWS (DOP-C02): 4 milestone labs | Content | Claude |
| LM-31 | todo | Capstone, DevOps on Azure (AZ-401): 4 milestone labs | Content | Claude |
| LM-32 | todo | Capstone, secured Kubernetes platform (Platform Engineering): 4 milestone labs | Content | Claude |
| LM-33 | todo | Capstone, secure AWS baseline (SCS-C03): 4 milestone labs | Content | Claude |
| LM-34 | todo | Capstone, Azure operations (AZ-104): 4 milestone labs | Content | Claude |
| LM-35 | todo | Capstone, Google Cloud architecture (Professional Cloud Architect): 4 milestone labs | Content | Claude |
| LM-36 | todo | Capstone, GenAI app on Bedrock (AIP-C01): 4 milestone labs | Content | Claude |
| LM-37 | todo | Capstone, multi-agent system on Google Cloud (Agentic Architect): 4 milestone labs | Content | Claude |
| LM-38 | todo | Capstone, FDE customer pilot (FDE Playbook): 4 milestone labs | Content | Claude |
| LM-50 | in_progress | CKA: 2 full timed sets (120 min, scored) | Content | Claude |
| LM-51 | in_progress | CKAD: 2 full timed sets | Content | Claude |
| LM-52 | in_progress | CKS: 2 full timed sets | Content | Claude |
| LM-53 | in_progress | LFCS: 2 full timed sets | Content | Claude |
| LM-54 | in_progress | Terraform Associate: 2 timed drills (exam is multiple choice) | Content | Claude |

## Lab coverage: more hands-on labs (owner, 24 Dec)

Owner: "The number of labs across the courses is less … Revisit and see where we can add labs. We'll record the
labs later, but the guide and the lab should be sorted." Plan: BLUEPRINT v86, per-course detail
[`labs-plan.md`](labs-plan.md), recording list [`labs-to-record.md`](labs-to-record.md). Labs live in wm-content.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| LAB-00 | done | Decision (owner brief, 24 Dec): target 1 lab per 3.5 lessons and 2 per exam domain (Agentic: every objective); guides now, videos later; no site code, no prices, no re-renders | Decision | You |
| LAB-01 | done | Gap analysis of 53 courses (931 labs) and plan: 264 new labs in 36 courses (BLUEPRINT v86, `labs-plan.md`) | Planning | Claude |
| LAB-02 | done | Recording list `labs-to-record.md` (filled as labs ship) | Docs | Claude |
| LAB-03 | todo | Owner records the new labs (list in `labs-to-record.md`). 30 Dec: folded into LV (lab videos for every course; approach is Y-52) | Content | You |
| LAB-10 | done | `google-cloud-professional-agentic-architect-exam-prep`: 17 → 30 labs (+13); gaps: 1.1 state-based flows, 1.2 multimodal, 2.1 sandbox, 2.2 Agents CLI/subagents, 3.1 model choice, 5.1 OAuth/PAB/Gateway; 13 labs added (wm-content #101) | Content | Claude |
| LAB-11 | done | `google-cloud-professional-cloud-architect`: 10 → 29 labs (+19); gaps: S1, S4, S5, S6; 19 labs added (wm-content #111) | Content | Claude |
| LAB-12 | done | `aws-solutions-architect-professional-exam-prep`: 12 → 30 labs (+18); gaps: ratio only; 18 labs added (wm-content #108) | Content | Claude |
| LAB-13 | done | `designing-and-implementing-microsoft-devops-solutions`: 15 → 29 labs (+14); gaps: ratio only; 14 labs added (wm-content #107) | Content | Claude |
| LAB-14 | done | `kcna-exam-prep`: 8 → 23 labs (+15); gaps: D3, D4 (containerization, CRI, CRDs, StatefulSets, HPA, Gateway API, supply chain, debugging, CI, GitOps, rollouts, Knative, Prometheus, tracing, community) (wm-content #105) | Content | Claude |
| LAB-15 | done | `microsoft-azure-security-technologies`: 14 → 28 labs (+14); gaps: ratio only; 12 labs added (wm-content #112) | Content | Claude |
| LAB-16 | done | `aws-devops-engineer-professional-exam-prep`: 15 → 28 labs (+13); gaps: D4; 13 labs added (wm-content #109) | Content | Claude |
| LAB-17 | done | `google-cloud-associate-cloud-engineer`: 14 → 26 labs (+12); gaps: S4. 12 labs added (wm-content #118) | Content | Claude |
| LAB-18 | done | `microsoft-azure-architect-design`: 9 → 20 labs (+11); gaps: D3; 10 labs added (wm-content #116) | Content | Claude |
| LAB-19 | done | `aws-certified-cloud-practitioner`: 13 → 24 labs (+11); gaps: D1, D4. wm-content #115 | Content | Claude |
| LAB-20 | done | `aws-generative-ai-developer-professional-exam-prep`: 15 → 25 labs (+10); gaps: D5. wm-content #123 (an Agents Classic lab was dropped: closed to new customers since 30 Jul 2026) | Content | Claude |
| LAB-21 | done | `aws-certified-developer-associate`: 12 → 21 labs (+9); gaps: D4. wm-content #128 | Content | Claude |
| LAB-22 | done | `aws-certified-solutions-architect-associate`: 13 → 22 labs (+9); gaps: ratio only. wm-content #131 | Content | Claude |
| LAB-23 | done | `azure-ai-apps-and-agents-developer-ai-103-exam-prep`: 17 → 25 labs (+8); gaps: ratio only; 7 labs added (wm-content #119) | Content | Claude |
| LAB-24 | done | `google-cloud-digital-leader`: 10 → 18 labs (+8); gaps: D3, D5. 8 labs added (wm-content #122) | Content | Claude |
| LAB-25 | done | `prometheus-certified-associate-pca-exam-prep`: 10 → 18 labs (+8) (wm-content #110) | Content | Claude |
| LAB-26 | done | `cka-exam-prep`: 15 → 22 labs (+7) (wm-content #113) | Content | Claude |
| LAB-27 | done | `google-cloud-generative-ai-leader-exam-prep`: 10 → 17 labs (+7); gaps: ratio only. 6 labs added, 10 → 16 (wm-content #129); an Agent Search lab was left out (console flow and cost unconfirmed) | Content | Claude |
| LAB-28 | done | `aws-certified-ai-practitioner-exam-prep`: 16 → 22 labs (+6); gaps: D4. wm-content #134 | Content | Claude |
| LAB-29 | done | `cloud-computing-fundamentals`: 8 → 14 labs (+6) (wm-content #120) | Content | Claude |
| LAB-30 | done | `microsoft-azure-fundamentals`: 10 → 16 labs (+6); gaps: D1; 6 labs added (wm-content #124) | Content | Claude |
| LAB-31 | done | `aws-certified-sysops-administrator`: 17 → 22 labs (+5); gaps: ratio only. wm-content #136 | Content | Claude |
| LAB-32 | done | `microsoft-certified-azure-administrator-associate`: 16 → 21 labs (+5); gaps: D1; 5 labs added (wm-content #125) | Content | Claude |
| LAB-33 | done | `microsoft-certified-azure-developer-associate`: 12 → 17 labs (+5); gaps: ratio only; 5 labs added (wm-content #127) | Content | Claude |
| LAB-34 | done | `azure-ai-fundamentals-ai-901-exam-prep`: 13 → 17 labs (+4); gaps: ratio only; 4 labs added (wm-content #130) | Content | Claude |
| LAB-35 | done | `ckad-exam-prep`: 15 → 19 labs (+4) (wm-content #126) | Content | Claude |
| LAB-36 | done | `github-copilot-gh-300-exam-prep`: 20 → 24 labs (+4) (wm-content #132) | Content | Claude |
| LAB-37 | done | `hashicorp-vault-associate-exam-prep`: 15 → 19 labs (+4) (wm-content #135) | Content | Claude |
| LAB-38 | done | `aws-certified-security-specialty-exam-prep`: 22 → 25 labs (+3); gaps: ratio only. wm-content #138 | Content | Claude |
| LAB-39 | done | `github-administration-gh-100-exam-prep`: 21 → 24 labs (+3) (wm-content #140, #146) | Content | Claude |
| LAB-40 | done | `capa-argo-exam-prep`: 17 → 19 labs (+2) (wm-content #144) | Content | Claude |
| LAB-41 | done | `cks-exam-prep`: 17 → 19 labs (+2) (wm-content #145) | Content | Claude |
| LAB-42 | done | `generative-ai-on-aws-bedrock`: 13 → 14 labs (+1); gaps: ratio only. wm-content #139 | Content | Claude |
| LAB-43 | done | `google-cloud-professional-cloud-devops-engineer-exam-prep`: 18 → 19 labs (+1); gaps: D5. 1 lab added (wm-content #133) | Content | Claude |
| LAB-44 | done | `llmops-running-ai-in-production`: 13 → 14 labs (+1) (wm-content #141) | Content | Claude |
| LAB-45 | done | `networking-for-cloud-and-devops`: 14 → 15 labs (+1) (wm-content #142) | Content | Claude |
| LAB-46 | done | GH-300 Copilot UI wording sweep: agent picker, Allow Once/Skip and permissions picker, AI credits, Copilot cloud agent, Edit-mode fallback across the GH-300 labs (wm-content #148) | Content | Claude |

## Course build: Platform Engineering and SRE (owner, 25 Dec)

`platform-engineering-and-sre`, row 50 of `curriculum-resume.md` (existing empty Coming-soon shell), wave 10, its own
session (brief `docs/briefs/cb50.md`; plan BLUEPRINT v94). Written in the session, no API key. Not an exam course: no
mock-test pack. Owns the shared `pe-sre.*` lessons (registry wm-content `generator/inputs/pe-sre-shared.md`). Content
lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB50-00 | done | Decisions (owner, 22–25 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum run; English only; shared `pe-sre.*` lessons, reuse `core-obs`, `obs-prometheus`, `gitops-argo`, LLMOps; render by hand under the queue rule; publish by size once every lesson has its video. Learners (run 51726302095): Coming soon, ₹0, 0 sections/lessons, 0 enrolments, 0 orders, 0 progress; sent to the parent. Nothing to replace; no older SRE or platform course to retire | Decision | You |
| CB50-01 | done | Research 25 Dec (Backstage new frontend system default since v1.49, actions registry and MCP; 2025 DORA report; DORA rework rate; Sloth/Pyrra/OpenSLO; Google SRE workbook burn rates; ValidatingAdmissionPolicy GA; CNCF platform maturity model); registry `pe-sre-shared.md` with `pe-sre.01`–`.32` (wm-content #152) | Planning | Claude |
| CB50-02 | done | Plan (BLUEPRINT v94): 12 sections, 46 lessons (32 new shared `pe-sre.*`, 2 course-only, 12 reused), 15 labs in a Codespace on kind, 12 quizzes; outline script `generator/inputs/outlines/platform-engineering-and-sre.py` | Planning | Claude |
| CB50-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes, saved through `tools/ingest_answers.py`: 34 new lessons, 12 quizzes, 15 lab guides on wm-content branch `claude/cb50-platform-sre`; lab commands checked against podinfo, Prometheus, Sloth and k6 in containers | Content | Claude |
| CB50-04 | done | Validate (0 errors), `check` (0 problems), unit tests (108 pass), two independent reviews (sections 1-6: 18 findings; 7-12: 12 findings), every finding fixed and re-checked (wm-content #156) | Quality | Claude |
| CB50-05 | done | Import: wm-content #156 dry run (34 new lessons, 12 shared, 15 labs, 12 quizzes), merged; import run 51735351524 created the course content as Coming soon | Content | Claude |
| CB50-06 | done | Renderer #137 merged (34 English jobs, all `course_title: ""`, slug last in `jobs/order.txt`); `claim_video_lessons` claimed 34 (run 51736290088); `daily` 51738251960 dispatched by hand when nothing was running or waiting: all 34 succeeded; 46 of 46 lessons with video (run 51750968644) | Content | Claude |
| CB50-07 | done | Every video names no course (P10-41/42): new jobs `course_title: ""`; the 12 reused videos rendered to opening and end stills with the current renderer: no course named (`testing/screenshots/cb50-reused-stills-1..2.jpg`; two LLMOps end cards say "Next: …", noted) | Quality | Claude |
| CB50-08 | done | Cover image (render.js: Backstage centre; Kubernetes, Prometheus, Grafana, Argo, Helm, GitHub tiles, #516) and `set_course_images --replace` (run 51738016920); `/opengraph-image` checked | Content | Claude |
| CB50-09 | done | Live checks desktop 1440 and iPhone 13 (course page, free lesson with video, free lab, paid lesson → login): no horizontal scroll, 0 console errors; report `testing/cb50-platform-sre.md`; CHANGELOG | Quality | Claude |
| CB50-10 | done | Published at ₹129 (46 lessons): `set_course_price_and_publish` dry run 51751215297, `--apply` 51751499578 (1 launch announcement). Sloth, k6, Chaos Mesh and Backstage show a letter in "Tools you'll learn": told the parent | Publishing | Claude |
## Course build: GitOps with Argo CD (owner, 25 Dec)

`gitops-with-argo-cd`, row 48 of `curriculum-resume.md` (existing empty Coming-soon shell, content filled), wave 10,
its own session (brief `docs/briefs/cb48.md`; plan BLUEPRINT v95). Written in the session, no API key. Not an exam
course: no mock-test pack. Reuses the CAPA course's `gitops-argo.01`–`.21`; owns the new shared `gitops.*` lessons
(registry wm-content `generator/inputs/gitops-shared.md`). Content lives in `wm-content`; this repo gets docs and the
tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB48-00 | done | Decisions (owner, 22–25 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum run; English only; reuse `gitops-argo.*` and `k8s-*`, new family `gitops.*`; render by hand under the queue rule; publish by size once every lesson has its video. Learners (run 51726323694): Coming soon, ₹0, 0 sections/lessons, 0 enrolments, 0 orders, 0 progress; sent to the parent. Nothing to replace; no duplicate course (CAPA is the exam course and stays) | Decision | You |
| CB48-01 | done | Research 25 Dec: Argo CD 3.6.7 current (3.7.0-rc1 out), upgrade notes 2.14→3.0 … 3.5→3.6, Argo Rollouts 1.11.0, Image Updater 1.5.1, Argo CD Agent pre-1.0; registry `gitops-shared.md` with `gitops.01`–`.26` (wm-content #154) | Planning | Claude |
| CB48-02 | done | Plan (BLUEPRINT v95): 12 sections, 52 lessons (26 new shared `gitops.*`, 3 course-only, 23 reused), 24 labs in a Codespace with kind and Argo CD 3.6, 12 quizzes; outline script `generator/inputs/outlines/gitops-with-argo-cd.py` | Planning | Claude |
| CB48-03 | done | Written 25 Dec: 29 new lessons (`lesson.md`, `video.json`), 24 lab guides (run against Argo CD 3.6.7 in a test cluster, apart from the full namespace restore in 11-4 and the cluster rebuild and GitHub promotion in 12-1, written from tested parts), 12 quizzes; saved through `tools/ingest_answers.py` (wm-content #158) | Content | Claude |
| CB48-04 | done | Validate 0 errors, `check` 0 problems, unit tests OK; two independent reviews. Sections 1–6: 3 must-fix (Image Updater override needed `manifestTargets.kustomize.name`, retested live; pushes rejected after CI commits; lesson title named the course), 6 should-fix fixed. Sections 7–12: 2 must-fix (restart lost the sealing key and hand-set state; capstone narration named an exam), 6 should-fix fixed. Also fixed: the ApplicationSet finalizer before deleting `argocd` in 11-4 (wm-content #158) | Quality | Claude |
| CB48-05 | done | Import: wm-content #158 dry run, merge (Coming soon); Import to the site run 51745599972: 12 sections, 29 new lessons, 23 shared, 24 labs, 12 quizzes, 120 questions, 2 free previews | Content | Claude |
| CB48-06 | done | Renderer #138: 29 English jobs, `course_title: ""`, slug last in `jobs/order.txt`; `claim_video_lessons` (51746989054) claimed 29; a `daily` run was already running and one pending, so none dispatched by hand; daily runs 51749571082 and 51751089026 published all 29 | Content | Claude |
| CB48-07 | done | 23 reused jobs: `course_title` "", no exam or course named; opening and end stills of all 23 viewed, no course name (`testing/screenshots/cb48-reused-stills-*.jpg`) | Quality | Claude |
| CB48-08 | done | Cover already existed (Argo mark with Kubernetes, Git, GitHub, Helm, Actions tiles); kept, no `set_course_images` needed | Content | Claude |
| CB48-09 | done | Live checks before and after publishing, desktop 1440 and iPhone 13: course page, free lesson 01, free lab 01-1, a paid lesson; no horizontal scroll, 0 console errors; report `testing/cb48-argocd.md`, CHANGELOG (this PR) | Quality | Claude |
| CB48-10 | done | Published at ₹149: dry run 51757035672, `--apply` 51757103575 (1 launch announcement). Sealed Secrets and External Secrets Operator show a letter instead of a logo; told the parent | Publishing | Claude |

## Course build: Prompting for Professionals (old course rebuild) (owner, 24–25 Dec)

`ai-at-work-prompting-for-professionals`, one of the 5 old courses that still play YouTube videos. Owner, 24 Dec:
"Yeah, do it as quickly as possible"; 25 Dec: "Yes to all" (start this rebuild; merge wm-lms #453). Its own session
(process: brief `docs/briefs/cb45.md` with the old-course changes). Published, ₹59: stays PAID at its CURRENT price
(FP-00). Written fresh in the session with up to 3 subagents (old course used only as read-only scope); content lives
in `wm-content`, this repo gets docs and the tracker. No "dabeer.ai", "subscribe", "YouTube", "Instagram", "link in
the description" or "free course" wording; Kokoro `am_fenrir`.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| OC1-00 | done | Decisions (owner, 24–25 Dec): rebuild the new way, keep topic, audience and roughly the section and lesson order; keep the current price (₹59, FP-00); replace in place with `rebuild_published` and `--clear-progress` (community posts deleted after backup). Learners (run 51695201833): PUBLISHED, 3 sections, 12 YouTube lessons, 3 quizzes, 4 labs; 5 enrolments, all from ₹0 orders; progress 2 rows / 1 learner; no bookmarks, notes, ratings, posts, quiz or lab records → replace, everyone keeps access; counts sent to the parent | Decision | You |
| OC1-01 | done | Plan: outline script `generator/inputs/outlines/ai-at-work-prompting-for-professionals.py`: 3 sections in the old order (the method; six roles; your prompt kit), 18 course-only lessons (12 old topics plus start-here, your own material, thinking/research/agent modes, custom instructions and memory, projects and custom assistants, safe use split from the kit), 8 written labs, 3 quizzes; current assistant features described qualitatively (25 Dec 2026) | Planning | Claude |
| OC1-02 | done | Write lessons (`lesson.md`, `video.json`), lab guides (full written guides with made-up practice material; no lab videos) and quizzes, saved through `tools/ingest_answers.py`: 18 lessons, 8 labs, 3 quizzes (wm-content #117) | Content | Claude |
| OC1-03 | done | Validate 0/0, `check` 0 problems, unit tests OK; three independent reviews (labs and quizzes 15 findings, lessons 1–8 15, lessons 9–18 18), every finding fixed (wm-content #117) | Quality | Claude |
| OC1-04 | done | Replace import with `rebuild_published` and `clear_progress`: dry run 51699311655, import run 51699997046 from the branch (backup first; 12 YouTube lessons, 3 quizzes, 4 labs, 3 sections and 2 progress rows removed; 18 lessons, 8 labs, 3 quizzes added; the import was run by the parent because this session's permission check stopped the destructive step), then wm-content #117 merged; enrolments still 5 (run 51700267388) | Content | Claude |
| OC1-05 | done | Renderer sync (`course_title: ""`), slug in `jobs/order.txt`, `claim_video_lessons`, `daily` runs under the queue rule until every lesson has its video: renderer #132 (18 jobs, `kokoro:am_fenrir`), 18 lessons claimed (run 51700942237), daily run 51701091369; all 18 lessons have our video (`{'S3': 18}`, run 51702236943) | Content | Claude |
| OC1-06 | done | Live checks desktop 1440 and iPhone 13 (course, lesson, lab): no horizontal scroll, 0 console errors; all 26 lesson and lab pages have no youtube.com iframe and no banned words; report `testing/oc1-prompting-for-professionals.md`, CHANGELOG (this PR) | Quality | Claude |
| OC1-07 | done | Price and publish: `set_course_price_and_publish ... 59 publish` dry run 51702368484 says "no change" (already Published at ₹59 with free previews), so no `--apply` and no launch email | Publishing | Claude |

## Course build: AI for Beginners (old course rebuild) (owner, 24–25 Dec)

`ai-for-beginners`, one of the 5 old courses that still play YouTube videos. Owner, 24 Dec: "Yeah, do it as quickly as
possible"; 25 Dec: "Yes to all" (start this rebuild; merge wm-lms #453, the `rebuild_published` import flag). Its own
session (process: brief `docs/briefs/cb45.md` with the old-course changes). Published, ₹75: stays PAID at its CURRENT
price (FP-00). Same topic, audience and roughly the same section and lesson order, written fresh for Dec 2026 in
`wm-content` (shared `core-ai*` lessons reused where they fit); this repo gets docs and the tracker. No "dabeer.ai",
"subscribe", "YouTube", "Instagram", "link in the description" or "free course" wording; Kokoro `am_fenrir`.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| OC2-00 | done | Decisions (owner, 24–25 Dec): rebuild the new way, keep topic, audience and roughly the order; keep the current price (₹75, FP-00); replace in place with `rebuild_published` and `--clear-progress` (community posts deleted after backup); labs get full written guides, no lab videos needed. Learners (run 51695156003): PUBLISHED, 38 YouTube lessons, 9 quizzes, 17 labs; 85 enrolments (84 from ₹0 orders, 1 paid ₹75); progress 116 rows / 25 learners, quiz attempts 32 rows / 13 learners; no posts, bookmarks, notes, ratings or lab progress → counts sent to the parent; owner asked again (progress of 25 learners resets, 1 paid): **approved 25 Dec ("Yes")**, everyone keeps access | Decision | You |
| OC2-01 | done | Plan: outline script `generator/inputs/outlines/ai-for-beginners.py`: 9 sections in the old order, 39 lessons (17 reused shared lessons with videos, 22 new), 19 labs, 9 quizzes | Planning | Claude |
| OC2-02 | done | Write lessons (`lesson.md`, `video.json`), lab guides (full written guides) and quizzes, saved through `tools/ingest_answers.py` | Content | Claude |
| OC2-03 | done | Validate 0/0, `check` 0 problems, unit tests OK; three independent reviews (lessons 01–11; lessons 12–22 + labs 06–09; labs 01–05 + all quizzes), every finding fixed (wm-content #121) | Quality | Claude |
| OC2-04 | done | Replace import on the Published course with `rebuild_published` + `--clear-progress` (run 51700159131, backup first): 38 YouTube lessons, 17 labs, 9 quizzes removed; 116 progress rows and 32 quiz attempts backed up and cleared; still Published ₹75, enrolments 85 unchanged (`course_learner_records` run 51700258144); wm-content #121 merged after | Content | Claude |
| OC2-05 | done | Renderer sync: renderer #133 (22 jobs, `course_title: ""`, slug in `jobs/order.txt`); 22 lessons claimed (run 51702618698); `daily` run 51702774427 rendered all 22: 39/39 lessons have our own video (run 51707474027) |
| OC2-06 | done | Reused lessons kept their checked videos (P10-42); new jobs name no course; opening and end stills of a new video checked |
| OC2-07 | done | Live checks desktop 1440 and iPhone 13 (course, lesson, lab: no horizontal scroll, 0 console errors; 58 lesson and lab pages, no youtube.com iframe), report `testing/oc2-ai-for-beginners.md`, CHANGELOG |
| OC2-08 | done | Price kept: `set_course_price_and_publish ai-for-beginners 75` dry run 51707749207 "no change" (already Published at ₹75) |

## Course build: AI Builder (old course rebuild) (owner, 24 Dec)

`ai-builder`, one of the 5 old courses that still play YouTube videos. Owner, 24 Dec: "Yeah, do it as quickly as
possible" (rebuild the old courses the new way; replaces the P8-27/P8-30 re-render plan for this course). Its own
session (process: brief `docs/briefs/cb45.md` with the old-course changes). Published, ₹99: stays PAID at its
CURRENT price (FP-00). Written in the session with up to 3 subagents; content lives in `wm-content`, this repo gets
docs and the tracker. No "dabeer.ai", "subscribe", "YouTube" or "free course" wording; Kokoro `am_fenrir`.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| OC3-00 | done | Decisions (owner, 24 Dec): rebuild the new way, keep topic, audience and roughly the section and lesson order; keep the current price (₹99, FP-00); replace in place; `--clear-progress` (community posts deleted after backup). Learners (run 51556275730): PUBLISHED, 60 YouTube lessons, 46 labs, 11 quizzes; 23 enrolments, all from ₹0 orders; progress 9 rows / 4 learners; no posts, bookmarks, notes or quiz attempts → replace, everyone keeps access; counts sent to the parent | Decision | You |
| OC3-01 | done | Research (Dec 2026: current model families, MCP 2026-07-28, Agent Skills, ECS Express Mode, DPDP Rules phases, EU AI Act Omnibus dates) and plan: outline script `generator/inputs/outlines/ai-builder.py` (12 sections, 60 lessons incl. 3 reused, 22 labs, 12 quizzes; wm-content branch `claude/oc3-ai-builder`) | Planning | Claude |
| OC3-02 | done | Wrote 57 lessons (`lesson.md`, `video.json`), 22 full written lab guides (lab videos later) and 12 quizzes (120 questions), three writers in parallel, saved through `tools/ingest_answers.py`; every lab run against local models (wm-content #147) | Content | Claude |
| OC3-03 | done | Validate 0 errors, `check` 0 problems, unit tests OK; three independent reviews (sections 1–4, 5–8, 9–12), every finding fixed or noted (wm-content #147) | Quality | Claude |
| OC3-04 | done | Replace import on the Published course from the branch with `replace` + `rebuild_published` + `clear_progress` (dry run, then import): 60 YouTube-only lessons, 46 old labs and 11 quizzes removed after the Blob backup, 12 progress rows cleared; still Published at ₹99 with all 24 enrolments (wm-lms #453, wm-content #103, #147) | Content | Claude |
| OC3-05 | done | Renderer #135 (57 jobs, `course_title: ""`, slug last in `jobs/order.txt`), `claim_video_lessons` 57, one `daily` run (51714588823): 60/60 lessons have their video | Content | Claude |
| OC3-06 | done | Reused lessons' jobs have `course_title: ""`; their videos were published 22 Dec 19:40 UTC, after the renderer stopped drawing course titles (renderer #80), so none names a course | Quality | Claude |
| OC3-07 | done | Live checks: 83 pages with no youtube.com iframe; course, lesson and lab on desktop 1440 and iPhone 13 with no horizontal scroll and 0 console errors; report `testing/oc3-ai-builder.md`, CHANGELOG | Quality | Claude |
| OC3-08 | done | `set_course_price_and_publish ai-builder 99 publish` dry run then `--apply`: no change, Published at ₹99 | Publishing | Claude |

## Course build: AWS Foundation (old course rebuild) (owner, 24 Dec)

`aws-foundation`, one of the 5 old courses that still play YouTube videos. Owner, 24 Dec: "Yeah, do it as quickly as
possible" (rebuild the old courses the new way; replaces the P8-27/P8-30 re-render plan for this course). Its own
session (process: brief `docs/briefs/cb45.md` with the old-course changes). Published, ₹75: stays PAID at its
CURRENT price. Built from the shared AWS library (every lesson reused, each already has its video, `course_title`
""), with new labs (full written guides; lab videos later) and quizzes in `wm-content`. No "dabeer.ai",
"subscribe", "YouTube" or "free course" wording; Kokoro `am_fenrir`.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| OC4-00 | done | Decisions (owner, 24 Dec): rebuild the new way, keep topic, audience and roughly the section and lesson order; keep the current price (₹75); replace in place; `--clear-progress`. Learners (run 51559435273): PUBLISHED, 39 YouTube lessons, 2 quizzes, 18 labs; 2 enrolments from 2 paid Razorpay orders (₹150 in all); no progress, bookmarks, notes, ratings, posts, quiz or lab records → replace, both keep access; counts sent to the parent | Decision | You |
| OC4-01 | done | Plan (wm-content #104): outline script `generator/inputs/outlines/aws-foundation.py`, 13 sections in the old order, 56 reused shared lessons (all with published videos, no course or exam wording), 18 labs, 13 quizzes | Planning | Claude |
| OC4-02 | done | Write lab guides (full written guides) and quizzes, saved through `tools/ingest_answers.py` (wm-content #104) | Content | Claude |
| OC4-03 | done | Validate (0/0), `check` (0 problems), unit tests (108 OK), three independent reviews (quizzes; labs 1–5; labs 6–13), every finding fixed (wm-content #104) | Quality | Claude |
| OC4-04 | done | Replace import with rebuild_published (#453, wm-content #103) after the owner's "Yes" (25 Dec): dry run 51698191222, import 51698668270, backup first; 39 YouTube lessons, 18 labs, 2 quizzes removed; status, price and enrolments kept | Content | Claude |
| OC4-05 | done | Videos: all 56 lessons reused with their published videos (`{'S3': 56}`, run 51698840652); no renderer jobs | Content | Claude |
| OC4-06 | done | Reused lessons' jobs checked: `course_title` "", no course or exam wording (aws-ops.02 and sysops.19 left out); stills were checked when their own courses shipped | Quality | Claude |
| OC4-07 | done | Live checks desktop 1440 and iPhone 13 (course, lesson, lab; 0 youtube iframes on 75 pages), report `testing/oc4-aws-foundation.md`, CHANGELOG | Quality | Claude |
| OC4-08 | done | Price kept: PUBLISHED at ₹75 throughout (rebuild_published keeps status and price; confirmed by learner records and the live page) | Publishing | Claude |

## Course build: Ansible: Zero to Pro (owner, 25 Dec)

`ansible-for-beginners`, row 47 of `curriculum-resume.md` (existing Coming-soon course, content replaced), wave 10,
its own session (brief `docs/briefs/cb47.md`; plan BLUEPRINT "Course build: Ansible: Zero to Pro"). Written in the
session, no API key. Not an exam course: no mock-test pack. Owns the shared `ansible.*` lessons (registry wm-content
`generator/inputs/ansible-shared.md`). Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB47-00 | done | Decisions (owner, 22–25 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key; English only; shared `ansible.*` lessons; render by hand under the queue rule; publish by size once every lesson has its video. Learners (run 51726374682): Coming soon, ₹250, 26 old lessons (no videos), 1 quiz, 0 labs; 30 enrolments (29 manual, 1 free), one ₹0 order, no progress or other learner records → replace, everyone keeps access; counts sent to the parent. No shorter duplicate Ansible course to retire | Decision | You |
| CB47-01 | done (wm-content #153) | Research 25 Dec: ansible-core 2.22.1, Ansible 15.1.0, the 2.19–2.22 changes, navigator/builder/lint/Molecule 26.x, AWX paused, AAP 2.7; registry `ansible-shared.md` with `ansible.01`–`.39` (wm-content #153) | Planning | Claude |
| CB47-02 | done (wm-content #153) | Plan: 12 sections, 44 lessons (39 new shared, 2 course-only, 3 reused), 21 labs in a Codespace managing a Docker fleet (Ubuntu 24.04 and Rocky Linux 10 with SSH and systemd), 12 quizzes; outline script `generator/inputs/outlines/ansible-for-beginners.py` | Planning | Claude |
| CB47-03 | done (wm-content #160) | Write lessons (`lesson.md`, `video.json`), lab guides (every command run with ansible-core 2.22) and quizzes, saved through `tools/ingest_answers.py` | Content | Claude |
| CB47-04 | done (wm-content #160) | Validate, `check`, unit tests, two independent reviews (sections 1–6, 7–12); fix every finding (validate 0/0, check 0, unit tests OK; review 2: 1 high, 5 medium, 5 low, all fixed) | Quality | Claude |
| CB47-05 | done (wm-content #160) | Import: merge (Coming soon), replace dry run, replace import with backup first; enrolments unchanged (`course_learner_records`) (push import ok; replace run 51747558107, backup `course-backups/` first; 26 old lessons, 1 quiz, 6 sections removed; enrolments still 30, run 51747650629) | Content | Claude |
| CB47-06 | done (renderer #139) | Renderer sync (English only, `course_title: ""`), slug in `jobs/order.txt`; `claim_video_lessons`; `daily` runs by hand under the queue rule until every lesson has its video (renderer #139: 41 jobs, all `course_title: ""`, slug last in `order.txt`; claim run 51748148585: 41 lessons; no `daily` dispatched by hand: one was always pending (queue rule); all 41 published, 44/44 with video, run 51757590066) | Content | Claude |
| CB47-07 | done | Every video names no course (P10-41/42): reused lessons' jobs checked; opening and end stills of reused videos (the 3 reused videos were published after the 22 Dec re-render cutoff; stills rendered with the current renderer show only the brand, lesson title and subtitle; narration search found no course name; `testing/screenshots/cb47-reused-stills.jpg`) | Quality | Claude |
| CB47-08 | done (#519; run 51749499573) | Cover image (render.js) and `set_course_images --replace` | Content | Claude |
| CB47-09 | done (`testing/cb47-ansible.md`) | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab), report `testing/cb47-ansible.md`, CHANGELOG | Quality | Claude |
| CB47-10 | done (₹129; runs 51757681444, 51964351504) | Price ₹129 (35–50 lessons) and publish (`set_course_price_and_publish`, dry run then `--apply`); tell the parent any tool showing a letter instead of a logo | Publishing | Claude |

## Course build: Observability: Prometheus, Grafana and OpenTelemetry (owner, 25 Dec)

`observability-prometheus-grafana-opentelemetry`, row 49 of `curriculum-resume.md` (existing Coming-soon course,
content replaced), wave 10, its own session (brief `docs/briefs/cb49.md`; plan BLUEPRINT "Course build: Observability"). Written in
the session, no API key. Not an exam course: no mock-test pack. Reuses the CB7 Prometheus lessons (`obs-prometheus.*`,
`obs-grafana.*`, `core-obs.*`) and owns the new shared `obs.*` family (registry wm-content
`generator/inputs/obs-shared.md`). Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB49-00 | done | Decisions (owner, 22–25 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum run; English only; reuse CB7 and `k8s-*` lessons, own `obs.*`; render by hand under the queue rule; publish by size once every lesson has its video. Learners (run 51726335214): Coming soon, ₹0, 0 sections, 0 lessons, 0 enrolments, 0 orders, no learner records → nothing to replace, the import fills it; no shorter duplicate course to retire; counts sent to the parent | Decision | You |
| CB49-01 | done | Research 25 Dec (Prometheus 3.17, Alertmanager 0.35, Grafana 13.4 with dynamic dashboards and Git Sync GA, Collector 0.167, OTel Python 1.46, OBI 1.0, profiles signal alpha, Loki 3.7, Promtail EOL 2 Mar 2026, Alloy 1.23, Tempo 3.x new architecture, Jaeger 2.23, kube-prometheus-stack 96) and registry `obs-shared.md` with `obs.01`–`.23` (wm-content #150) | Planning | Claude |
| CB49-02 | done | Plan: 16 sections, ~58 lessons (23 new shared `obs.*`, 3 course-only, ~32 reused), ~22 labs (Docker Compose in a Codespace; two in a kind cluster), 16 quizzes; outline script `generator/inputs/outlines/observability-prometheus-grafana-opentelemetry.py` | Planning | Claude |
| CB49-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides (every command run in this sandbox on the pinned images) and quizzes, saved through `tools/ingest_answers.py`. 58 lessons, 24 labs, 16 quizzes; Kubernetes labs run end to end on a GitHub runner (kind can't run in the sandbox) | Content | Claude |
| CB49-04 | done | Validate, `check`, unit tests, two independent reviews (split by sections); fix every finding. Done 25 Dec: sections 1–8 (5 must-fix, 10 should-fix, nits) and 9–16 (2 must-fix, 11 should-fix, nits), all fixed or answered; quiz option lengths balanced (wm-content #159) | Quality | Claude |
| CB49-05 | done | Import: merge (Coming soon), check the course page. wm-content #159, Import run 51745536042: 16 sections, 26 new lessons, 32 shared, 24 labs, 16 quizzes; live page Coming soon | Content | Claude |
| CB49-06 | done | Renderer sync (`course_title: ""`), slug in `jobs/order.txt`, `claim_video_lessons`, `daily` runs under the queue rule until every lesson has its video. Done 25 Dec: renderer #138 (26 jobs, `course_title` ""), `order.txt`, claimed 26 (run 51746859176), daily run 51749571082 published 26 of 26; 58 of 58 lessons have videos | Content | Claude |
| CB49-07 | done | Reused lessons' jobs checked (no course name), opening and end stills of reused videos (P10-42). Done 25 Dec: 32 reused jobs `course_title` "", stills of all 32 (wm-lms #518) and 2 new videos show no course name | Quality | Claude |
| CB49-08 | done | Cover image (render.js) and `set_course_images`. Done 25 Dec: new cover (wm-lms #518), `set_course_images --replace` run 51748472527 | Content | Claude |
| CB49-09 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab), report `testing/cb49-observability.md`, CHANGELOG. Done 25 Dec: course, lesson 1 and lab 1 at 1440 and iPhone 13, no horizontal scroll, 0 console errors; report `docs/testing/cb49-observability.md`, CHANGELOG | Quality | Claude |
| CB49-10 | done | Price by size and publish (`set_course_price_and_publish`, dry run then `--apply`); tell the parent which tools show a letter instead of a logo. Done 25 Dec: published at ₹149 (dry run 51752629167, `--apply` 51752816148, one launch announcement); Grafana Loki, Tempo and Alloy show a letter, told the parent | Publishing | Claude |

## Course build: Docker: Zero to Pro (old course rebuild) (owner, 24 Dec)

`docker-zero-to-pro`, one of the 5 old courses that still play YouTube videos. Owner, 24 Dec: "Yeah, do it as quickly
as possible"; 25 Dec: "Yes to all" (start this rebuild; merge wm-lms #453 `rebuild_published`). Its own session
(process: brief `docs/briefs/cb45.md` with the old-course changes). Published, ₹99: stays PAID at its CURRENT price.
Written fresh in `wm-content` (shared `docker.*` lessons plus reused `core-containers.*`), up to 3 subagents; this repo
gets docs and the tracker. The shared lesson "Docker in CI with GitHub Actions…" (also in GH-200, DevSecOps and CI/CD)
keeps its lesson id and gets its new video first. The old "Capstone Review" screen recording becomes a scripted lesson.
No "dabeer.ai", "subscribe", "YouTube", "link in the description" or "free course" wording; Kokoro `am_fenrir`.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| OC5-00 | done | Decisions (owner, 24–25 Dec): rebuild the new way, keep topic, audience and roughly the section and lesson order; keep the current price (₹99); replace in place with `rebuild_published` and `--clear-progress` (community posts deleted after backup). Learners (run 51695164302): PUBLISHED, 13 sections, 39 YouTube lessons, 12 quizzes, 24 labs; 619 enrolments (592 manual, 27 free), 27 orders all ₹0; progress 36 rows / 9 learners; quiz attempts 9 rows / 3 learners; no bookmarks, notes, ratings, posts or lab progress → replace, everyone keeps access; counts sent to the parent | Decision | You |
| OC5-01 | done | Research (Dec 2026: Docker Engine 29.10.2, Compose v5.8.1, Desktop 4.96, buildx 0.39, Hub pull limits, Docker Hardened Images Community, build-push-action v7, checkout v7, Trivy 0.77; AWS App Runner closed to new customers 30 Apr 2026) and plan: outline script `generator/inputs/outlines/docker-zero-to-pro.py` (13 sections in the old order, 39 lessons: 34 new shared `docker.*`, 5 reused `core-containers.*`; 17 labs; 13 quizzes), registry `docker-shared.md` (wm-content branch `content/oc5-docker-zero-to-pro`) | Planning | Claude |
| OC5-02 | done | Shared lesson "Docker in CI with GitHub Actions" (old dk11.1, used by 4 courses): new script and notes on the SAME lesson id; renderer job, `claim_youtube_lessons`, render; check GH-200, DevSecOps and CI/CD play the new video. Done: `docker.32` written, renderer #131, `claim_youtube_lessons` run 51697466639, daily run 51697727357 attached the Blob video to the same lesson id; all 4 courses show the new length. Its page notes stay the old ones (the importer never keys a shared keyless lesson; offered the parent a small set-key script) | Content | Claude |
| OC5-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides (full written guides, every command run on Docker 29.10; lab videos later) and quizzes, saved through `tools/ingest_answers.py` | Content | Claude |
| OC5-04 | done | Validate (0/0), `check` (0 problems), unit tests (108 OK), three independent reviews (sections 1–4, 5–8, 9–13) that ran the labs on Docker 29.10.2: 7 + 10 + 11 findings, all fixed | Quality | Claude |
| OC5-05 | done | Replace import on the PUBLISHED course with `rebuild_published` (wm-lms #453 + wm-content #103) and `--clear-progress`, backup first; enrolments unchanged. Dry run 51702621012 from the branch: 38 YouTube-only lessons, 24 labs, 12 quizzes removed (in the backup), 33 new + 5 reused lessons, 17 labs, 13 quizzes; the shared CI lesson kept; 36 progress rows and 9 quiz attempts cleared. Import run 51705522818 (success; backup `course-backups/docker-zero-to-pro-20261225T015735Z-047cd45125b9.json`): still PUBLISHED ₹99, 619 enrolments unchanged, 39 lessons, 17 labs, 13 quizzes. Content PR wm-content #137. The shared CI lesson's notes replaced: `set_lesson_key` (wm-lms #494; runs 51722210925 dry, 51722319505 applied) set `docker.32` on it, then import 51722654129; `find_text` (run 51722815683) shows the new notes on lesson ee639cb2, which all 4 courses link | Content | Claude |
| OC5-06 | done | Renderer sync (`course_title: ""`), slug in `jobs/order.txt`, `claim_video_lessons`, `daily` runs under the queue rule until every lesson has its video. Renderer #134 (33 jobs, `course_title: ""`, no banned words, am_fenrir), claim run 51707574578 (33 claimed), daily run 51707733255 (35/35); the catalog shows 39/39 lessons with videos | Content | Claude |
| OC5-07 | done | Reused lessons' jobs checked (no course name), opening and end stills. The 5 reused lessons and the CI lesson were all published after the 22 Dec re-render cutoff (no video draws a course name) | Quality | Claude |
| OC5-08 | done | Live checks desktop 1440 and iPhone 13 (course, lesson, lab; no youtube.com iframe on any lesson), report `testing/oc5-docker.md`, CHANGELOG. 59 pages with no youtube.com iframe (including the CI lesson in all 4 courses); desktop and iPhone: 0 horizontal scroll, 0 console errors; description without inline code (wm-content #143) | Quality | Claude |
| OC5-09 | done | Keep the current price (₹99) and publish/confirm (`set_course_price_and_publish`, dry run then `--apply`). Run 51711269561: "no change" (published, ₹99) | Publishing | Claude |

## Course build: HashiCorp Terraform Associate (004) Exam Prep (owner, 25 Dec)

`hashicorp-certified-terraform-associate`, row 46 of `curriculum-resume.md` (existing Coming-soon course, renamed,
content replaced), wave 10, its own session (brief `docs/briefs/cb46.md`; plan BLUEPRINT v95). Written in the session,
no API key. Reuses CB45's `tf-core.*` lessons; exam-only lessons are `tf-assoc.*`. Replaces the 2 old Terraform
Associate pages (audit C7). Content lives in `wm-content`; this repo gets docs, the tracker and the mock pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB46-00 | done | Decisions (owner, 22–25 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key; English only; reuse `tf-core.*`; one Terraform Associate course, `terraform-associate-004-prep` retired into it (audit C7). Learners (runs 51726421278, 51726431743): 8 + 1 enrolments, only ₹0 orders paid, no progress → replace, everyone keeps access; counts sent to the parent | Decision | You |
| CB46-01 | done | Research 25 Dec: 004 is current (Terraform 1.12, 1 hour, three question types, no weights or count published, 37 sub-objectives); exam guide transcribed to wm-content `generator/inputs/exam-guides/`; `tf-assoc.*` registered in `tf-shared.md` (wm-content #151) | Planning | Claude |
| CB46-02 | done | Plan (BLUEPRINT v95): 12 sections by objective, 59 lessons (53 reused, 6 new `tf-assoc.*`), 16 labs in a Codespace with Terraform 1.12.2 and Docker, 12 quizzes; outline script `generator/inputs/outlines/<slug>.py` | Planning | Claude |
| CB46-03 | done | Written 25 Dec: 6 new lessons (`lesson.md`, `video.json`, 641–670 narrated words each), 16 lab guides (14 run end to end with Terraform 1.12.2 and Docker; the 2 HCP Terraform labs checked against the docs, `fmt`/`validate` and the Terraform source) and 12 quizzes through `tools/ingest_answers.py`; validate 0 errors, `check` 0 problems, 108 unit tests OK | Content | Claude |
| CB46-04 | done | Validate 0 errors, `check` 0 problems, 108 unit tests OK; two independent reviews, each re-running every Docker lab with Terraform 1.12.2. Sections 1–6: 2 errors fixed (003 had nine objectives; the four 004 topics as HashiCorp lists them: `depends_on`/`create_before_destroy`, custom conditions, ephemeral values and write-only arguments, workspaces and projects) and 8 minor (testable precondition in lab 06-2, graph order, provider lines, two quiz explanations, DynamoDB wording). Sections 7–12 and the mock pack: `tfe_outputs` isn't governed by remote state sharing (also fixed in shared `tf-core.41` notes), init and module versions, final-review pointers, 2 wrong mock explanations; mock coverage widened (import, `-generate-config-out`, `TF_LOG_PATH`, two true/false items) and giveaway cues removed | Quality | Claude |
| CB46-05 | done | Imported: wm-content #155 merged (Coming soon); replace dry run 51734491583, replace import 51734570152 (backup `course-backups/hashicorp-certified-terraform-associate-20261225T054855Z-…json`; 45 old lessons, 8 quizzes, 9 sections removed); `course_learner_records` 51734666510: 12 sections, 59 lessons (53 with video), 12 quizzes, 16 labs; enrolments unchanged (2 FREE + 6 MANUAL) | Content | Claude |
| CB46-06 | done | `retire_course` dry run 51734753841, `--apply` 51734856981: `terraform-associate-004-prep` ARCHIVED, its 1 active learner enrolled in the main course at no charge; redirect line in `RETIRED_COURSES` sent to the parent as #514 (not merged here) | Content | Claude |
| CB46-07 | done | Mock pack `hashicorp-terraform-associate` refreshed in place: 2 × 57, per exam 5/6/10/13/6/6/5/6 by objective (weights from the sub-objective count, ours, not HashiCorp's), 10 questions replaced for 004 topics, two true/false items, answer-length and punctuation cues removed (58 → 0), independent review fixes; certification facts in `data/certifications/` (#515). `import_mock_tests` 51736289512 (Practice Exam 1 and 2, 57 each); `update_certification_path --apply`; course already linked | Content | Claude |
| CB46-08 | done | Renderer #136 (6 English jobs, `course_title: ""`, slug in `jobs/order.txt`); `claim_video_lessons` 51735402296 (6); `daily` 51735496218 dispatched by hand (nothing queued): all 6 published, 59/59 lessons with video; opening and end stills of the 53 reused and 6 new lessons name no course (P10-42, `docs/testing/screenshots/cb46-*-stills*.jpg`) | Content | Claude |
| CB46-09 | done | Cover image (render.js: Terraform mark with HashiCorp, Vault, Docker, GitHub tiles) (#515); `set_course_images --replace` 51736501244 | Content | Claude |
| CB46-10 | done | Live checks desktop 1440 and iPhone 13 after publishing (course page, free-preview lesson and lab, a paid lesson): no horizontal scroll, 0 console errors; report `testing/cb46-terraform-associate.md`; CHANGELOG | Quality | Claude |
| CB46-11 | done | `set_course_price_and_publish` dry runs, `--apply` 51736895375: ₹149, Published; tool logos: SeaweedFS showed a letter; removed from the course's tools at the parent's request (wm-content #157), every remaining tool has a logo | Publishing | Claude |

## Course build: Terraform: Zero to Pro (owner, 24 Dec)

`terraform-for-beginners`, row 45 of `curriculum-resume.md` (existing Coming-soon course, content replaced), wave 9,
its own session (brief `docs/briefs/cb45.md`; plan BLUEPRINT v83). Written in the session, no API key. Not an exam
course: no mock-test pack. Owns the shared `tf-core.*` lessons (registry wm-content `generator/inputs/tf-shared.md`)
that the Terraform Associate course (row 46) reuses. Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB45-00 | done | Decisions (owner, 22–24 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum run; English only; shared `tf-core.*` lessons; render by hand under the queue rule; publish by size once every lesson has its video. Learners (run 51498085420): Coming soon, ₹250, 21 old lessons, 147 enrolments (146 manual, 1 free), one ₹0 order, no progress → replace, everyone keeps access; counts sent to the parent | Decision | You |
| CB45-01 | done | Research 24 Dec: Terraform 1.17.3 and the 1.14–1.17 changes, BUSL/OpenTofu, HCP Terraform Free, Terraform Associate (004) objectives; registry `tf-shared.md` with `tf-core.01`–`.43` and `core-iac.01`–`.03` (wm-content #90) | Planning | Claude |
| CB45-02 | done | Plan (BLUEPRINT v83): 10 sections, 50 lessons (46 new shared, 2 course-only, 2 reused), 16 labs in a Codespace with Terraform and Docker, 10 quizzes; outline script `generator/inputs/outlines/terraform-for-beginners.py` | Planning | Claude |
| CB45-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides (every command run with Terraform 1.17.3) and quizzes, saved through `tools/ingest_answers.py`: 50 lessons, 16 labs, 10 quizzes (wm-content #99) | Content | Claude |
| CB45-04 | done | Validate, `check`, unit tests, two independent reviews (sections 1–5, 6–10); fix every finding. Validate 0/0, check 0 problems, unit tests OK; reviews found 22 and 13 findings, all fixed (wm-content #99) | Quality | Claude |
| CB45-05 | done | Import: merge (Coming soon, wm-content #99), replace dry run, then replace import run 51513439060 with the backup first; 21 old lessons, 3 quizzes and 6 sections removed; enrolments still 147, checked with `course_learner_records` run 51514177931 | Content | Claude |
| CB45-06 | in_progress | Renderer sync (English only, `course_title: ""`), slug in `jobs/order.txt`; `claim_video_lessons`; `daily` runs by hand under the queue rule until every lesson has its video: renderer #129 (48 jobs, `course_title: ""`), 48 lessons claimed (run 51514778454), daily runs under way | Content | Claude |
| CB45-07 | done | Every video names no course (P10-41/42): reused lessons' jobs checked; opening and end stills of reused videos: the two reused jobs (`core-security.06`, `core-iac.06`) render no course name, opening and end stills checked | Quality | Claude |
| CB45-08 | done | Cover image (render.js, Terraform mark with the tool icons) and `set_course_images --replace` (#404) | Content | Claude |
| CB45-09 | todo | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab), report `testing/cb45-terraform.md`, CHANGELOG | Quality | Claude |
| CB45-10 | todo | Price ₹129 (35–50 lessons) and publish (`set_course_price_and_publish`, dry run then `--apply`) | Publishing | Claude |
## Course build: Networking for Cloud and DevOps (owner, 24 Dec)

`networking-for-cloud-and-devops`, row 43 of `curriculum-resume.md` (existing empty Coming-soon shell), wave 9, its
own session (brief `docs/briefs/cb43.md`; plan BLUEPRINT v81). Written in the session, no API key. Not an exam
course: no mock-test pack. Owns the shared `net.*` lessons (registry wm-content `generator/inputs/net-shared.md`).
Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB43-00 | done | Decisions (owner, 22–24 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum run; English only; shared `net.*` lessons; render by hand under the queue rule; publish by size once every lesson has its video. Learners (run 51498325269): Coming soon, ₹0, 0 sections/lessons, 0 enrolments, 0 orders, 0 progress; sent to the parent. Nothing to replace | Decision | You |
| CB43-01 | done | Research 24 Dec (TLS lifetimes, Azure private subnets by default, AWS IPv4 charge and regional NAT gateway, flow logs); registry `net-shared.md` with `net.01`–`.25` (wm-content #92) | Planning | Claude |
| CB43-02 | done | Plan (BLUEPRINT v81): 13 sections, 50 lessons (25 new `net.*`, 2 course-only, 23 reused), 14 labs, 13 quizzes; outline script `generator/inputs/outlines/networking-for-cloud-and-devops.py` | Planning | Claude |
| CB43-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes, saved through `tools/ingest_answers.py`; namespace labs run for real (wm-content #100) | Content | Claude |
| CB43-04 | done | Validate, `check`, unit tests, two independent reviews (split by sections); fix every finding (wm-content #100). For the owner (reused, other courses): az-admin.32's sentence on the 31 Mar 2026 private-subnet date is garbled; aws-net.10 doesn't mention the regional NAT gateway | Quality | Claude |
| CB43-05 | done | Import: wm-content PR dry run, merge (Coming soon) (wm-content #100; import run 51515083338) | Content | Claude |
| CB43-06 | done | Renderer sync (English only, `course_title: ""`), slug in `jobs/order.txt`; `claim_video_lessons`; `daily` runs by hand under the queue rule until every lesson has its video (renderer #130; claim run 51516538784; 27/27 published by the queued daily runs, none dispatched by hand) | Content | Claude |
| CB43-07 | done | Every video names no course (P10-41/42): reused lessons' jobs checked; opening and end stills of reused videos (stills in `testing/cb43-networking.md`; no course name) | Quality | Claude |
| CB43-08 | done | Cover image (render.js) and `set_course_images` (wm-lms #412; `set_course_images --replace` run 51517454823) | Content | Claude |
| CB43-09 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab), report `testing/cb43-networking.md`, CHANGELOG (`testing/cb43-networking.md`, CHANGELOG; no findings) | Quality | Claude |
| CB43-10 | done | Price ₹129 (35–50 lessons) and publish (`set_course_price_and_publish`, dry run then `--apply`) (dry run 51536272089, `--apply` 51536432149; live 24 Dec) | Publishing | Claude |

## Course build: Cloud Computing Fundamentals (owner, 24 Dec)

`cloud-computing-fundamentals`, row 44 of `curriculum-resume.md` (existing Coming-soon course, content replaced), wave
9, its own session (brief `docs/briefs/cb44.md`; plan BLUEPRINT v79). Written in the session, no API key. Not an exam
course: no mock-test pack. Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB44-00 | done | Decisions (owner, 22-24 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum run; English only; vendor-neutral, reuse AWS/Azure/Google Cloud intro lessons, new `cloud-fund.*` only for gaps; existing learners "Replace; tiny progress is fine"; render by hand under the queue rule; publish by size once every lesson has its video | Decision | You |
| CB44-01 | done | Learner records (`course_learner_records`, run 51498095535): Coming soon, ₹0, 0 sections, 0 lessons, 0 enrolments, 0 orders, 0 progress. Nothing to replace or retire; counts sent to the parent | Quality | Claude |
| CB44-02 | done | Research 24 Dec (NIST SP 800-145, current free offers of the three clouds, current names) and plan (BLUEPRINT v79): 12 sections, 47 lessons (29 new shared `cloud-fund.*`, 18 reused), 8 labs, 12 quizzes; registry wm-content #91; outline `generator/inputs/outlines/cloud-computing-fundamentals.py` | Planning | Claude |
| CB44-03 | done | Write the 29 lessons (`lesson.md`, `video.json`), 12 quizzes and 8 lab guides, saved through `tools/ingest_answers.py` (wm-content #96) | Content | Claude |
| CB44-04 | done | Validate, `check`, unit tests, two independent reviews (sections 1-6, 7-12); fix every finding. 18 + 17 findings, none high, all fixed; check 0 problems, validate 0/0 (wm-content #96) | Quality | Claude |
| CB44-05 | done | Import: dry run, merge (Coming soon); check the course on the site (wm-content #96; Import run 51507352692) | Content | Claude |
| CB44-06 | done | Renderer sync PR (all jobs `course_title: ""`, slug in `jobs/order.txt`), merge, `claim_video_lessons`, `daily` runs by hand under the queue rule until every lesson has its video; stills of reused videos. Renderer #126, claim run 51508442151, `daily` 51508788486: 29/29 succeeded, 47/47 lessons with video | Content | Claude |
| CB44-07 | done | Cover image (render.js) and `set_course_images`: the course already had a cover (CI-02, #355); `set_course_images` run 51500826005 skipped it | Content | Claude |
| CB44-08 | done | Live checks desktop 1440 and iPhone 13, report `testing/cb44-cloud-fundamentals.md`, CHANGELOG (#410) | Quality | Claude |
| CB44-09 | done | Price ₹129 and publish (`set_course_price_and_publish`, dry run 51514134766, then `--apply` 51514228546); live (#410) | Publishing | Claude |

## Course build: Python for Cloud, DevOps and AI (owner, 24 Dec)

`intro-to-python`, row 42 of `curriculum-resume.md` (existing Coming-soon course, content replaced), wave 9, its own
session (brief `docs/briefs/cb42.md`; plan BLUEPRINT v81). Written in the session, no API key. Not an exam course: no
mock-test pack. Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB42-00 | done | Decisions (owner, 24 Dec, brief): one session end to end; written in the session (no API key, no paid Curriculum run); English only; shared `python.*` lessons; render by hand; publish by size once every lesson has its video. Learners: 1 manual enrolment, no orders, no progress, 1 community post (run 51498379891) → replace, everyone keeps access | Decision | You |
| CB42-01 | done | Research 24 Dec: Python 3.15 (3.15.3) and 3.14 changes, 3.10 end of life, current uv, pytest, Ruff, httpx, Pydantic, Typer, boto3, moto, Azure SDK, google-cloud-storage, anthropic, openai; registry `python.01`-`.33` (wm-content #94) | Planning | Claude |
| CB42-02 | done | Plan (BLUEPRINT v81): 10 sections, 39 lessons (33 new shared, 2 course-only, 4 reused), 13 Codespace labs, 10 quizzes; outline script `generator/inputs/outlines/intro-to-python.py` (#397) | Planning | Claude |
| CB42-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes, saved through `tools/ingest_answers.py`: 35 lessons, 10 quizzes, 13 labs; every lab command run on Python 3.15.3 and uv 0.14 (wm-content #98) | Content | Claude |
| CB42-04 | done | Validate, `check`, unit tests, two independent reviews (sections 1–5: 19 findings; 6–10: 21 findings), every finding fixed and re-checked (wm-content #98) | Quality | Claude |
| CB42-05 | done | Import: merged as an update (wm-content #98), then replace with `clear_progress` after the owner chose B (delete the 1 community post after a backup; #419): backup to Blob, 5 old sections removed, 1 post backed up and deleted (runs 51533069376, 51533268418); enrolments still 1 (51533401770) | Content | Claude |
| CB42-06 | done | Renderer sync merged (renderer #128, 35 jobs, `course_title: ""`, slug in `jobs/order.txt`); 35 lessons claimed; all 35 rendered by the queued `daily` runs (in `state/published.json` by 06:40 UTC); the 4 reused lessons already had theirs | Content | Claude |
| CB42-07 | done | Cover image (render.js: Python centre; uv, pytest, S3, Docker, GitHub Actions, AI tiles) and `set_course_images --replace` (#405) | Content | Claude |
| CB42-08 | done | Live checks desktop 1440 and iPhone 13 (course, lesson 01, lab 01-1, a paid lesson: no horizontal scroll, 0 console errors), stills of the 4 reused videos, report `testing/cb42-python.md`, CHANGELOG | Quality | Claude |
| CB42-09 | done | Published at ₹129 (39 lessons, medium): `set_course_price_and_publish` dry run 51533551239, `--apply` 51533695332; launch announcement sent | Publishing | Claude |

## Course build: Google Cloud Professional Cloud Architect Exam Prep (owner, 24 Dec)

`google-cloud-professional-cloud-architect`, row 36 of `curriculum-resume.md` (existing Coming-soon course, content
replaced), wave 9, written in the session (no API key). Brief: `docs/briefs/cb41.md`; plan BLUEPRINT v82. Content
lives in `wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB41-00 | done | Decisions (owner, 22-24 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; shared Google Cloud lessons through `gcp-shared.md` (`gcp-pca.*` owned here); existing learners "Replace; tiny progress is fine"; a new PCA mock pack (none existed); render by hand under the queue rule; publish by size once every lesson has its video | Decision | You |
| CB41-01 | done | Learner records (`course_learner_records`, run 51498221629): Coming soon, ₹8,000, 14 sections, 50 old lessons (no videos, none shared), 7 quizzes, 0 labs; 93 active enrolments (92 manual, 1 FREE from a ₹0 order); 0 paid money; 0 progress, bookmarks, notes, ratings, posts, quiz attempts or lab progress. Counts sent to the parent; replace goes ahead (everyone enrolled keeps access) | Planning | Claude |
| CB41-02 | done | Exam research 24 Dec: PCA guide v6.1 (6 sections 25/17.5/17.5/15/12.5/12.5), four case studies (Altostrat Media, Cymbal Retail, EHR Healthcare, KnightMotives Automotive), renewal guide and FAQ; transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB41-03 | done | Plan (BLUEPRINT v82): 15 sections, 100 lessons (56 reused, 36 new shared `gcp-pca.*`, 8 course-only), 10 labs, 15 quizzes; outline script; `gcp-pca.*` registered in `gcp-shared.md` (wm-content #93) | Planning | Claude |
| CB41-04 | done (wm-content #97) | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in-session, saved through `tools/ingest_answers.py` (wm-content branch `claude/cb41-gcp-pca`) | Content | Claude |
| CB41-05 | done (wm-content #97) | Validate (0 errors), `check`, unit tests; two independent reviews split by sections, every finding fixed: review A 6 must-fix + 5 should-fix, review B 3 + 12, mock accuracy review 4 + 8, all fixed; validate 0/0, check 0, unit tests 104 passed | Quality | Claude |
| CB41-06 | done (wm-content #97) | Import: replace the old lessons on the safe path (backup, dry run, `replace` for this course), merge (Coming soon); enrolment count unchanged (replace run 51510301957, backup first; 50 old lessons, 7 quizzes, 14 sections removed; enrolments still 93) | Content | Claude |
| CB41-07 | done (renderer #127) | Renderer sync (English only, `course_title: ""`), slug in `jobs/order.txt`; `claim_video_lessons`; `daily` by hand under the queue rule until every lesson has its video (renderer #127: 44 English jobs, `course_title` ""; 44 lessons claimed; daily dispatched by hand); daily run 51512013961; 100 of 100 lessons with a video | Content | Claude |
| CB41-08 | done | Every video names no course (P10-41/42): reused lessons' jobs checked; opening and end stills of reused videos (56 reused jobs rendered to stills locally: no course named; `testing/screenshots/cb41-reused-stills-1..4.jpg`) | Quality | Claude |
| CB41-09 | done (#406) | Mock pack: two practice exams by section weight with case-study questions, written in the session, independent accuracy review, `link_courses`, `import_mock_tests` (2×50, 10 and 11 case-study questions; accuracy review 4 must-fix + 8 should-fix, fixed; imported, linked) | Content | Claude |
| CB41-10 | done (#406) | Course cover in the house style (`render.js`) and `set_course_images` (`set_course_images --replace`: cover set) | Content | Claude |
| CB41-11 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab, the pack page); report `testing/cb41-gcp-pca.md`; CHANGELOG (all pages 200, no horizontal scroll, 0 console errors at 1440 and on iPhone 13) | Quality | Claude |
| CB41-12 | done (₹149, run 51530061098) | Price by size (₹149) and publish (`set_course_price_and_publish`, dry run then `--apply`) once every lesson has its video (published 24 Dec) | Publishing | Claude |

## Course build: Google Cloud Associate Cloud Engineer Exam Prep (owner, 24 Dec)

`google-cloud-associate-cloud-engineer`, row 35 of `curriculum-resume.md` (existing Coming-soon course, content
replaced), wave 8, written in the session (no API key). Brief: `docs/briefs/cb40.md`. Content lives in `wm-content`;
this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB40-00 | done | Decisions (owner, 22-24 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; shared Google Cloud lessons through `gcp-shared.md` (`gcp-ace.*` owned here); existing learners "Replace; tiny progress is fine"; a new ACE mock pack (none existed); render by hand under the queue rule; publish by size once every lesson has its video | Decision | You |
| CB40-01 | done | Learner records (`course_learner_records`, run 51482335113): Coming soon, ₹8,000 list price, 16 sections, 125 old lessons (no videos, none shared), 9 quizzes, 0 labs; 93 active enrolments (90 manual, 3 FREE from ₹0 orders); 0 paid money; 0 progress, bookmarks, notes, ratings, posts, quiz attempts or lab progress. Counts sent to the parent; replace goes ahead (everyone enrolled keeps access) | Planning | Claude |
| CB40-02 | done | Exam research: the current guide (cloud.google.com, read 24 Dec): 4 sections 20/30/30/20%, AI tooling added (Gemini Cloud Assist, Gemini CLI, Antigravity, Application Design Center, Agent Runtime, Workbench), Workforce Identity Federation, Cloud NGFW, Hyperdisk, AlloyDB, Kafka, NetApp Volumes, Managed Lustre, Database Center, Cloud Hub; 2 h, 50-60 questions, US$125, EN/JA/ES/PT, valid 3 years; transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB40-03 | done | Plan (BLUEPRINT): sections, lessons (reused `gcp-*`, `k8s-core.*`, CB2/CB11 lessons; new shared `gcp-ace.*`; course-only), labs, quizzes; outline script; `gcp-ace.*` keys registered in `gcp-shared.md` with CB38/CB39 (BLUEPRINT v78; registry rows wm-content #84) | Planning | Claude |
| CB40-04 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in-session (26 new lessons, 14 labs, 17 quizzes; wm-content branch `claude/cb40-gcp-ace`) | Content | Claude |
| CB40-05 | done | Validate (0 errors), `check`, unit tests; two independent reviews split by sections, every finding fixed (lessons in 2 halves, then quizzes+labs, then the mock pack) | Quality | Claude |
| CB40-06 | done | Import: replace the old lessons on the safe path (backup, dry run, `replace` for this course), merge (Coming soon); enrolment count unchanged (wm-content #87; replace run 51495047994, backup first; enrolments still 93) | Content | Claude |
| CB40-07 | done | Renderer sync (English only, `course_title: ""`), slug in `jobs/order.txt`; `claim_video_lessons`; `daily` by hand under the queue rule until every lesson has its video (renderer #123; 26 claimed; `gcp-core.*` jobs come from `google-cloud-foundation`; one `daily` dispatch, run 51502012083; 88/88 videos, run 51508553949) | Content | Claude |
| CB40-08 | done | Every video names no course (P10-41/42): reused lessons' jobs checked; opening and end stills of reused videos (27 reused videos published after the 22 Dec cutoff; stills sheets and narration search in `testing/cb40-gcp-ace.md`) | Quality | Claude |
| CB40-09 | done | Mock pack: two practice exams by section weight, written in the session, independent accuracy review, `link_courses`, `import_mock_tests` (#391; `import_mock_tests` run 51497867613: 2 × 50 questions, certification details filled) | Content | Claude |
| CB40-10 | done | Course cover in the house style (`render.js`) and `set_course_images` (#391; `set_course_images --replace` run 51498122316) | Content | Claude |
| CB40-11 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab, the pack page); report `testing/cb40-gcp-ace.md`; CHANGELOG (`docs/testing/cb40-gcp-ace.md`; #408) | Quality | Claude |
| CB40-12 | done | Price by size and publish (`set_course_price_and_publish`, dry run then `--apply`) once every lesson has its video (₹149, published 24 Dec, run 51508933375) | Publishing | Claude |
## Course build: Google Cloud Foundation (owner, 24 Dec)

`google-cloud-foundation`, row 33 of `curriculum-resume.md` (existing Coming-soon shell, no lessons), wave 8, its own
session (brief `docs/briefs/cb38.md`; plan BLUEPRINT v76). Written in the session, no API key. Not an exam course: no
mock-test pack. Owns the shared `gcp-core.*` lessons (registry wm-content `generator/inputs/gcp-shared.md`) that
CB39 and CB40 reuse. Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB38-00 | done | Decisions (owner, 22–24 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum run; English only; shared `gcp-core.*` lessons for wave 8; render by hand under the queue rule; publish by size once every lesson has its video. Learners (run 51482293946): Coming soon, ₹0, 0 sections/lessons, 0 enrolments, 0 orders, 0 progress; sent to the parent. Nothing to replace: the import fills the shell | Decision | You |
| CB38-01 | done | Research 24 Dec: Google Cloud release notes and deprecations (CSEK, P100/P4/T4 GPUs, Container Registry gone, Policy Controller deprecated), Associate Cloud Engineer guide v4.0 (live 30 Jun 2026) as the scope check; registry `gcp-shared.md` with `gcp-core.01`–`.36` (wm-content #80, after CB39's #81) | Planning | Claude |
| CB38-02 | done | Plan (BLUEPRINT v76): 10 sections, 47 lessons (36 new shared `gcp-core.*`, 2 course-only, 9 reused), 17 labs in the learner's own project with Cloud Shell, 10 quizzes; outline script `generator/inputs/outlines/google-cloud-foundation.py` | Planning | Claude |
| CB38-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes, saved through `tools/ingest_answers.py` (wm-content #86): 36 `gcp-core.*`, 2 course-only lessons, 17 labs, 10 quizzes; gcp-core.33 uses the current name Observability Analytics | Content | Claude |
| CB38-04 | done | Validate, `check`, unit tests, two independent reviews (sections 1–5, 6–10); fix every finding (wm-content #86): validate 0/0, check 0, 108 tests OK; both reviews' findings fixed (labels via `gcloud alpha` or the console, Cloud Shell settings in `~/.bashrc`, CMEK key change, in-use IP billing, Deployment Manager end of support, lab role fixes and clean-up, captions, quiz lengths) | Quality | Claude |
| CB38-05 | done | Import: wm-content PR dry run, merge (Coming soon) (wm-content #86, import run 51493646059): live page shows Coming soon, 17 labs | Content | Claude |
| CB38-06 | done | Renderer sync (English only, `course_title: ""`), slug in `jobs/order.txt` (renderer #122); `claim_video_lessons` (38 claimed); `daily` runs by hand under the queue rule until every lesson has its video (daily run 51495199712: all 38 videos in) | Content | Claude |
| CB38-07 | done | Every video names no course (P10-41/42): reused lessons' jobs checked; opening and end stills of reused videos (report `testing/cb38-gcp-foundation.md`; renderer #122) | Quality | Claude |
| CB38-08 | done | Cover image (render.js, Google Cloud mark with the product icons) and `set_course_images` (already live, nothing to upload) | Content | Claude |
| CB38-09 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab), report `testing/cb38-gcp-foundation.md`, CHANGELOG (all pass, no horizontal scroll, 0 console errors) | Quality | Claude |
| CB38-10 | done | Price ₹129 (35–50 lessons) and publish (`set_course_price_and_publish`, dry run then `--apply`) (runs 51503178989, 51504148291; published) | Publishing | Claude |
## Course build: Google Cloud Digital Leader Exam Prep (owner, 24 Dec)

`google-cloud-digital-leader`, row 34 of `curriculum-resume.md` ("existing, content replaced"), wave 8, its own
session (brief `docs/briefs/cb39.md`; plan BLUEPRINT v75). Written in the session, no API key. Content lives in
`wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB39-00 | done | Decisions (owner, 22-24 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; shared Google Cloud lessons via `gcp-shared.md` (CB39 owns `gcp-cdl.*`); existing learners "Replace; tiny progress is fine"; CDL mock pack; render by hand under the queue rule; publish by size once every lesson has its video | Decision | You |
| CB39-01 | done | Exam research 24 Dec: certification page and the exam guide launched 12 Aug 2026: 6 sections ~18/18/18/18/18/10%, 90 min, 50-60 q, US$99, 5 languages, 3 years, renewal exam 20 q; transcribed to wm-content `generator/inputs/exam-guides/`, notes in `generator/inputs/research/`. 2026 names: Agent Platform, Managed Service for Apache Spark, Data Studio (Looker Studio until Apr 2026), Google Security Operations | Planning | Claude |
| CB39-02 | done | Learner records (`course_learner_records`, run 51482346695): Coming soon, ₹1,500, 16 sections, 42 old lessons (no videos, none shared), 8 quizzes, 8 labs; **9 enrolments (manual); 0 orders; 1 lesson-progress row; 3 community posts (1 learner, on 1 old lesson: the replace dry run refuses on them, see CB39-06a)**; 0 bookmarks, notes, ratings, quiz attempts, lab progress. Counts sent to the parent | Quality | Claude |
| CB39-02a | done | **Decision (owner rule "Replace; tiny progress is fine", v75):** no money taken, no real progress: replace the old lessons on the safe import path (`replace` + `clear_progress`, backup first); all 9 keep access at no charge; enrolments checked afterwards | Decision | You |
| CB39-03 | done | Plan (BLUEPRINT v76): registry wm-content `generator/inputs/gcp-shared.md` (#81); 15 sections, 60 lessons (45 new shared `gcp-cdl.*`, 4 course-only, 11 reused), 10 labs, 15 quizzes; outline `generator/inputs/outlines/google-cloud-digital-leader.py` (wm-content branch `claude/cb39-gcp-cdl`) | Planning | Claude |
| CB39-04 | done | Written in the session (one subagent at a time) and saved through `tools/ingest_answers.py`: 49 lessons, 15 quizzes, 10 lab guides; validate 0 errors, `check` 0 problems, unit tests 108 OK (wm-content #85) | Content | Claude |
| CB39-05 | done | Two independent reviews split by sections (1-7, 8-15); every finding fixed: five quiz keys, six-Rs lab, SCC trial warning, Model Armor wording, code removed from the BigQuery ML lesson, giveaway distractors (wm-content #85) | Quality | Claude |
| CB39-06 | done | Import: wm-content #85 dry run and merge (Coming soon); manual Import `replace` + `clear_progress` dry run 51533052890, import 51533383377 (backup first; 3 posts and 1 progress row cleared; 16 sections, 42 lessons, 8 quizzes, 8 labs removed); enrolments still 9 (run 51533546475) | Content | Claude |
| CB39-06a | done | **Decision (owner, 24 Dec): B, delete the posts.** The replace dry run refused on 3 community posts by 1 learner on 1 old lesson. wm-lms #419: with `--clear-progress` the replace import backs up and deletes community posts on removed lessons (with replies, upvotes, reports and tag links); without it the guard is unchanged. Independent review: no bugs (#419, merged by the parent) | Decision | You |
| CB39-07 | done | Renderer sync (renderer #121: 49 English jobs, `course_title: ""`, slug in `jobs/order.txt`); `claim_video_lessons` (run 51492031038); `daily` 51492267904 dispatched by hand (nothing queued): all 49 published; stills of the 11 reused lessons' openings and ends name no course (P10-42, `docs/testing/screenshots/cb39-reused-stills-*.jpg`) | Content | Claude |
| CB39-08 | done | Mock pack `google-cloud-digital-leader`: 2 × 55 questions by the guide's weights (10/10/10/10/10/5), written in-session; independent accuracy review (no wrong keys; domains, coverage, duplicates, references fixed); imported with `import_mock_tests` (run 51495032889, certification's empty fields filled); course linked to the certification. Cover made with render.js and set with `set_course_images --replace` (old cover replaced) (#390) | Content | Claude |
| CB39-09 | done | Live checks desktop 1440 and iPhone 13 before and after publishing (course, lesson 1, lab 1, paid lesson, pack, certification: no horizontal scroll, 0 console errors); report `docs/testing/cb39-gcp-cdl.md`; CHANGELOG; cover with render.js and `set_course_images --replace` | Quality | Claude |
| CB39-10 | done | Published at ₹149 (60 lessons): `set_course_price_and_publish` dry run 51533911333, `--apply` 51533997160; https://webmagicinformatica.com/courses/google-cloud-digital-leader | Publishing | Claude |

## Course build: Cloud and AI Security Engineer (SC-500) Exam Prep (owner, 24 Dec; was AZ-500)

`microsoft-azure-security-technologies`, row 30 of `curriculum-resume.md` ("existing, content replaced"), wave 8, its
own session (brief `docs/briefs/cb36.md`). Written in the session, no API key. New shared Azure security lessons
`azure-sec.*` registered in wm-content `generator/inputs/azure-shared.md`. Content lives in `wm-content`; this repo
gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB36-00 | done | Decisions (owner, 22–24 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared lessons; refresh an AZ-500 pack in place if one exists (none does: new SC-500 pack); render by hand under the queue rule; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB36-01 | done | Learner records (`course_learner_records`, run 51482293721): Coming soon, ₹3,000, 5 sections, 42 old lessons (no videos, none shared), 9 quizzes, 19 labs; 288 enrolments (287 MANUAL, 1 FREE); orders 1 PAID/FREE ₹0 and 2 CREATED/RAZORPAY (never paid, no money taken); progress, bookmarks, notes, ratings, posts, quiz attempts, lab progress all 0. Counts sent to the parent. Under "Same rule for all": replace, all 288 keep access | Quality | Claude |
| CB36-02 | done | Exam research 24 Dec: SC-500 "Implementing End-to-End Security Controls for Cloud and AI Workloads" (Microsoft Certified: Cloud and AI Security Engineer Associate; study guide updated 30 Nov 2026): 20–25/25–30/20–25/20–25%, 120 minutes, pass 700, ten languages; **AZ-500 retired 31 Aug 2026**. Transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB36-03 | done | Plan (BLUEPRINT v77): 20 sections, 96 lessons (59 new shared `azure-sec.01–.59` registered in wm-content #83, 5 course-only, 32 reused), 14 labs, 20 quizzes; outline script `generator/inputs/outlines/microsoft-azure-security-technologies.py` (wm-content branch `claude/cb36-sc-500`); ₹149 band. **Decision row:** AZ-500 retired 31 Aug 2026, same slug retargeted to SC-500 and retitled; replace under "Same rule for all" | Planning | Claude |
| CB36-04 | done | 64 new lessons (`azure-sec.01–.59` and 5 course-only), 20 quizzes and 14 lab guides written in the session (one subagent at a time) and saved through `tools/ingest_answers.py`; validate 0 errors and 0 warnings, `check` 0 problems, unit tests OK (108); wm-content #95 | Content | Claude |
| CB36-05 | done | Two independent reviews (sections 1–10 with mock domains 1–2; sections 11–20 with domains 3–4): 58 findings fixed and re-checked (classic-admin Owner conversion date, Firewall Standard web categories, Copilot Studio protection onboarding after the 23 Dec retirement, PIM and authentication-strength lab steps, Sentinel lab activity via `az tag update`, option lengths); wm-content #95 | Quality | Claude |
| CB36-06 | done | Import dry run on wm-content #95, merged (Coming soon, renamed); manual Import with `replace`, dry run (51501551519) then apply (51501750395), Blob backup `course-backups/…-20261224T033638Z…`: removed 5 sections, 42 lessons, 19 labs, 9 quizzes; now 20 sections, 96 lessons, 20 quizzes, 14 labs; **enrolments still 288** | Content | Claude |
| CB36-07 | done | Renderer #125 merged (64 jobs, English, `course_title: ""`, slug in `jobs/order.txt`); `claim_video_lessons` claimed 64; `daily` 51502012083 (already queued, so none dispatched) 66/66 jobs successful; 96/96 lessons with video (7 hr 43 min); opening and end stills of all 32 reused lessons show no course name (`testing/screenshots/cb36-reused-stills-1/2.jpg`) | Content | Claude |
| CB36-08 | done | Mock pack SC-500 (new) `cloud-and-ai-security-engineer-sc-500`: 2 × 50 (11/14/12/13), written in the session, accuracy-reviewed in both independent reviews, 128 links checked; #399; `import_mock_tests`: certification created and published, pack created, course linked (Exam prep) | Content | Claude |
| CB36-09 | done | Live checks desktop 1440 and iPhone 13 (course page, lesson 01, lab 01-1, paid lesson 03 to login, pack): no horizontal scroll, 0 console errors; report `testing/cb36-sc-500.md`; CHANGELOG | Quality | Claude |
| CB36-10 | done | ₹149 and published: `set_course_price_and_publish` dry run (51508407810) then `--apply` (51508563983); free previews lesson 1 and lab 01-1 | Publishing | Claude |

## Course build: Azure AI Cloud Developer (AI-200) Exam Prep (owner, 24 Dec; was AZ-204)

`microsoft-certified-azure-developer-associate`, wave 8, its own session (brief `docs/briefs/cb37.md`; plan BLUEPRINT
v74). Written in the session, no API key. Content lives in `wm-content`; this repo gets docs, the tracker and the
mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB37-00 | done | Decisions (owner, 22–24 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared lessons and register `az-dev.*` in the Azure registry; new AI-200 mock pack (no AZ-204 pack existed); render by hand; publish by size once every lesson has its video | Decision | You |
| CB37-01 | done | Research 24 Dec: AI-200 study guide (updated 30 Nov 2026) and certification page: 120 min, pass 700, skill areas 20-25/25-30/20-25/20-25%; AZ-204 certification and renewal retired; current-state notes (Azure Managed Redis, Flex Consumption, OpenTelemetry Distro); transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB37-02 | done | Plan (BLUEPRINT v74): 15 sections, 57 lessons (31 new shared `az-dev.01–.31` registered in wm-content #82, 3 course-only, 23 reused), 12 labs, 15 quizzes; outline script `generator/inputs/outlines/<slug>.py` (wm-content branch `claude/cb37-ai-200`) | Planning | Claude |
| CB37-03 | done | Live course check before any replace (`course_learner_records`, run 51482348141): Coming soon, ₹2,000, 7 sections, 45 old lessons (no videos, none shared), 10 quizzes, 5 labs; **308 enrolments (307 MANUAL, 1 FREE); 1 order PAID/FREE ₹0; lesson progress 1 row from 1 learner**; no bookmarks, notes, ratings, quiz attempts or lab progress. Counts sent to the parent | Quality | Claude |
| CB37-03a | done | **Decision (owner's standing rule, 23 Dec: "Replace; tiny progress is fine"):** no money taken and 1 learner with progress, so the old lessons are replaced: wm-content Import with `replace` + `clear_progress` (Blob backup first), dry run then apply; all 308 enrolled keep access at no charge; enrolment count checked before and after | Decision | You |
| CB37-04 | done | 34 new lessons (`az-dev.01–.31` and 3 course-only), 12 lab guides and 15 quizzes written in the session and saved through `tools/ingest_answers.py`; validate 0 errors and 0 warnings, `check` 0 problems, unit tests OK; wm-content #88 | Content | Claude |
| CB37-05 | done | Two independent reviews (sections 1–8, 9–15); every finding fixed (labs 04, 07, 10, 12, 13, 14 and the container fallbacks, quizzes 04, 07, 09, lessons az-dev.02–.31) and re-checked; wm-content #88 | Quality | Claude |
| CB37-06 | done | Import dry run on #88, merged (Coming soon, renamed); manual Import replace + clear_progress, dry run then apply (Blob backup `course-backups/…-20261224T025657Z…`): removed 7 sections, 45 lessons, 5 labs, 10 quizzes, 1 progress row; now 15 sections, 57 lessons, 15 quizzes, 12 labs; **enrolments still 308** | Content | Claude |
| CB37-07 | done | Renderer #124 merged (34 jobs, English, `course_title: ""`, slug in `jobs/order.txt`); `claim_video_lessons` claimed 34; no extra dispatch needed: the pending `daily` run 51495199712 picked up all 34 and every job succeeded (queue rule kept); `course_learner_records` (51503204040): **57 of 57 lessons have video** | Content | Claude |
| CB37-08 | done | Every video names no course (P10-41/42): the 34 new jobs and the 23 reused lessons' jobs all have `course_title: ""`; all 23 reused videos were published after the 22 Dec cutoff; opening (2 s) and end stills of all 23 (current renderer, `--no-voice`) show only the brand, lesson title and subtitle, and "Thanks for learning with us" (`testing/screenshots/cb37-reused-stills.jpg`) | Quality | Claude |
| CB37-09 | done | Mock pack AI-200 (new): 100 questions written in the session (2 × 50: 12/14/12/12, 2 multiple-answer per domain per exam); independent accuracy review: no wrong answers, explanation and reference fixes applied, 97 links checked (wm-content #89); `import_mock_tests` (51499400828): NEW pack, Practice Exam 1 and 2 with 50 questions each, certification `azure-ai-cloud-developer-ai-200` filled in and linked to the course (wm-lms #393) | Content | Claude |
| CB37-10 | done | Live checks desktop 1440 and iPhone 13 (course page, lesson 01 and lab 01-1 free previews, a paid lesson → login, certification page): no horizontal scroll, 0 console errors; report `testing/cb37-ai-200.md`; CHANGELOG | Quality | Claude |
| CB37-11 | done | `set_course_price_and_publish microsoft-certified-azure-developer-associate 149 publish`: dry run 51503902061, then `--apply` 51503971830 (₹2,000 → ₹149, Coming soon → Published; 57 lessons > 50). Live: `/courses/microsoft-certified-azure-developer-associate` | Publishing | Claude |
| CB37-12 | blocked | The "Prepares you for" badge still names the retired AZ-204 certification (a *cert* Tool attached in Admin, not managed by the import); owner renames or removes it (Y-46) | Content | You |

## Course build: Kubernetes: Zero to Pro (owner, 23 Dec)

`kubernetes-for-beginners`, row 37 of `curriculum-resume.md` (existing Coming-soon course, content replaced), wave 7,
its own session (brief `docs/briefs/cb31.md`; plan BLUEPRINT v73). Written in the session, no API key. Not an exam
course: no mock-test pack. Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB31-00 | done | Decisions (owner, 23 Dec, brief): one session end to end; written in the session (no API key, no paid Curriculum run); English only; shared `k8s-core.*` lessons for wave 7; render by hand; publish by size once every lesson has its video. Learners: 173 enrolments, one ₹0 order, no progress (run 51433571181) → replace, everyone keeps access | Decision | You |
| CB31-01 | done | Research 23 Dec: Kubernetes v1.38 (and 1.35–1.37) releases, deprecations and removals, Ingress NGINX retirement, Gateway API v1.6, kind v0.33, Helm 4; shared registry `k8s-core.01`-`.34` (wm-content #73) | Planning | Claude |
| CB31-02 | done | Plan (BLUEPRINT v73): 10 sections, 45 lessons, 18 kind labs in a Codespace, 10 quizzes; outline script `generator/inputs/outlines/kubernetes-for-beginners.py` | Planning | Claude |
| CB31-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes, saved through `tools/ingest_answers.py` | Content | Claude |
| CB31-04 | done | Validate, `check`, unit tests, two independent reviews (sections 1–5, 6–10); fix every finding. Done in wm-content #76: 4 lab blockers and about 20 smaller findings fixed; check 0, validate 0/0, tests OK | Quality | Claude |
| CB31-05 | done | Import: replace dry run, merge (Coming soon), replace import with backup; enrolments still 173. wm-content #76 merged; replace removed the 32 old lessons with a Blob backup first; 45 lessons, 10 quizzes, 18 labs; enrolments 173 (172 manual, 1 free) | Content | Claude |
| CB31-06 | done | Renderer sync, merge renderer PR, `claim_video_lessons`, `daily` runs until every lesson has its video; reused jobs `course_title: ""`. Renderer #117 (38 jobs, all `course_title: ""`), 38 claimed, `daily` runs; videos 45/45 | Content | Claude |
| CB31-07 | done | Cover image (render.js, tool icons) and `set_course_images`. #371; set on the site by `set_course_images` | Content | Claude |
| CB31-08 | done | Live checks desktop 1440 and iPhone 13, stills of reused videos, report `testing/cb31-k8s-zero-to-pro.md`, CHANGELOG. Report `docs/testing/cb31-k8s-zero-to-pro.md`, CHANGELOG, this PR | Quality | Claude |
| CB31-09 | done | Price ₹129 and publish (`set_course_price_and_publish`, dry run then `--apply`). Published at ₹129 on 23 Dec (run 51463575626) | Publishing | Claude |

## Course build: CKS: Certified Kubernetes Security Specialist Exam Prep (owner, 23 Dec)

`cks-exam-prep` (existing Coming-soon shell, no lessons), wave 7, its own session (brief `docs/briefs/cb35.md`).
Written in the session, no API key. Adds the shared module `k8s-security.05`–`.40` (registry
`generator/inputs/k8s-shared.md`, wm-content #69) and reuses `k8s-security.01`–`.04`, `core-exam`, `core-security.10`
and two DevSecOps lessons. Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB35-00 | done | Decisions (owner, 22–23 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared lessons; mock-test pack; renders dispatched by hand under the queue rule; publish at ₹99/129/149 by size once every lesson has its video; existing learners "Replace; tiny progress is fine" | Decision | You |
| CB35-01 | done | Learner records (`course_learner_records`, run 51433569213): Coming soon, ₹0, 0 sections/lessons/quizzes/labs, 0 enrolments, 0 orders, 0 progress; sent to the parent. Nothing to replace, so the import simply fills the shell | Planning | Claude |
| CB35-02 | done | Exam research: CKS curriculum (github.com/cncf/curriculum, changed 11 Dec 2026) and the LF pages (23 Dec): 6 domains 15/15/10/20/20/20%, 15–20 tasks, 2 h, pass 67%, CKA required, Kubernetes v1.37, US$445; transcribed to wm-content `generator/inputs/exam-guides/cks-exam-prep.md` | Planning | Claude |
| CB35-03 | done | Plan: 11 sections, 51 lessons (36 new shared `k8s-security.05`–`.40`, 5 course-only, 10 reused), 16 labs on a two-node kubeadm + Cilium cluster in Multipass, 11 quizzes; outline script; Kubernetes registry created (wm-content #69) | Planning | Claude |
| CB35-04 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in-session; `tools/ingest_answers.py`. 41 new lessons, 17 labs, 11 quizzes (110 questions), all saved through `ingest_answers.py` (wm-content branch `claude/cb35-cks`) | Content | Claude |
| CB35-05 | done | Validate (0 errors), `check`, unit tests (passed: 0 errors, 0 problems, 108 tests OK); two independent reviews (sections 1–6, 7–11), every finding fixed. Review 1: 2 HIGH, 7 LOW; review 2: 4 HIGH, 8 LOW (incl. mock); all fixed and re-checked (wm-content #77) | Quality | Claude |
| CB35-06 | done | Import: wm-content PR dry run, merge (Coming soon). Dry run green, merged (wm-content #77); import run 51445114019, live page shows 51 lessons (Coming soon) | Content | Claude |
| CB35-07 | done | Renderer sync (English only, `course_title: ""`), slug in `jobs/order.txt`; `claim_video_lessons`; `daily` renders by hand under the queue rule until every lesson has its video. Renderer #116 (41 jobs, `course_title: ""`, order.txt); claimed 41 (run 51448030131); `daily` 51448126739 (limit 100); all 41 published (43/43 jobs ok), the live API lists 51 video lessons, 3 hr 55 min | Content | Claude |
| CB35-08 | done | Every video names no course (P10-41/42): reused lessons' jobs checked; opening and end stills of reused videos. 41 new jobs have `course_title: ""`; stills of the 10 reused lessons show no course name (`docs/testing/cb35-cks.md`) | Quality | Claude |
| CB35-09 | done | Mock-test pack CKS (`kubernetes-cks.json`, new; the certification exists, no pack did): 2 practice exams by domain weight, written in-session, independent accuracy review, `import_mock_tests`, course linked to the certification. Written (2 × 40, 6/6/4/8/8/8), both exams reviewed with the content reviews, findings fixed; import after this PR merges (#365). `import_mock_tests` run 51447810419: Practice Exam 1 and 2, 40 questions each; `/mock-tests/kubernetes-cks` live, course linked | Content | Claude |
| CB35-10 | done | Course cover in the house style (`docs/design/course-images/render.js`, Kubernetes mark with the tools the course teaches) and `set_course_images cks-exam-prep`. Cover rendered: Kubernetes centre with Falco, Cilium, Trivy, Istio, etcd and containerd tiles (Simple Icons, CC0); upload after merge (#365). `set_course_images` run 51447967657 | Content | Claude |
| CB35-11 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab, the pack page); report `testing/cb35-cks.md`; CHANGELOG: `docs/testing/cb35-cks.md`, CHANGELOG; desktop 1440 and iPhone 13, no horizontal scroll, 0 console errors | Quality | Claude |
| CB35-12 | done | Price by size and publish (`set_course_price_and_publish`, dry run then `--apply`) once every lesson has its video: ₹149 (large band, 51 lessons); dry run 51457855627, `--apply` 51458638771, launch announcement sent; previews lesson 1 and lab 01-1 | Publishing | Claude |

## Course build: CKAD: Certified Kubernetes Application Developer Exam Prep (owner, 23 Dec)

`ckad-exam-prep` (existing Coming-soon shell, no lessons), wave 7, its own session (brief `docs/briefs/cb34.md`; plan
BLUEPRINT "Course build: CKAD"). Written in the session, no API key. Shares Kubernetes lessons with CB31-CB35 through
wm-content `generator/inputs/k8s-shared.md`: writes `k8s-dev.01-.18`, reuses CB31's `k8s-core.*` and CB35's
`k8s-security.*`. Content lives in `wm-content`; this repo gets docs, the tracker and the CKAD mock pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB34-00 | done | Decisions (owner, 22-23 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; shared `k8s-*` lessons via the registry; refresh the CKAD mock pack in place; existing learners "Replace; tiny progress is fine"; render by hand under the queue rule; publish by size once every lesson has its video | Decision | You |
| CB34-01 | done | Learner records (`course_learner_records`, run 51433556903): Coming soon, ₹0, 0 sections/lessons/quizzes/labs, 0 enrolments, 0 orders, 0 progress or other records; sent to the parent. Nothing to replace: the import fills the shell. (`kubernetes-essentials-cka-ckad`: 35 lessons, 1 ₹0 free enrolment, 0 progress; its retirement is CB33's) | Planning | Claude |
| CB34-02 | done | Exam research 23 Dec: CNCF CKAD curriculum v1.37 (cncf/curriculum), domains 20/20/15/25/20%; LF page and docs: 15-20 tasks, 2 h, pass 66%, US$445 with a retake and 2 Killer.sh sessions, Kubernetes v1.37, allowed docs kubernetes.io/docs, /blog, helm.sh/docs. Current state: native sidecars GA, EndpointSlices (Endpoints deprecated), Helm 4, Ingress NGINX retired March 2026. Transcribed to wm-content `generator/inputs/exam-guides/ckad-exam-prep.md` | Planning | Claude |
| CB34-03 | done | Plan: 15 sections, 66 lessons (18 new shared `k8s-dev.*`, 3 course-only, 30 `k8s-core.*` from CB31, 7 `k8s-security.*` from CB35, 8 reused library lessons), 15 labs on a local kind cluster, 15 quizzes; registry rows (wm-content #71, #74); outline `generator/inputs/outlines/ckad-exam-prep.py` | Planning | Claude |
| CB34-04 | done | Write the 21 lessons (`lesson.md`, `video.json`), 15 lab guides and 15 quizzes in the session, saved through `tools/ingest_answers.py`: wm-content #75 (draft until CB31/CB35 lessons are on main) | Content | Claude |
| CB34-05 | done | Validate (0 errors), `check` (0 problems), unit tests OK; two independent reviews split by sections: sections 1-8 (17 findings: 16 fixed, Helm 3 support date confirmed correct) and sections 9-15 (20 findings: 3 errors fixed (envFrom key skipping, `pods` quota and completed Pods, no-endpoints Service gives Connection refused), all minor fixed; the NetworkPolicy lab now uses kind's own plugin, kindnet, which enforces policies, instead of a second Calico cluster): wm-content #75 | Quality | Claude |
| CB34-06 | done | Import: dry run on the PR, merged after CB31's `k8s-core.*` and CB35's `k8s-security.*` lessons reached main (main merged in, `used_by` updated, course file re-saved without reuse markers): wm-content #75; import: 21 new lessons, 45 shared, 15 labs, 150 quiz questions, Coming soon | Content | Claude |
| CB34-07 | done | Renderer sync (English only, `course_title: ""`): renderer #118 (21 jobs, slug last in `jobs/order.txt`, after `kubernetes-for-beginners`); `claim_video_lessons` run 51460179341 (21 claimed for 7 days); 31 lessons already have videos, 14 `k8s-core.*` queued under CB31's course; `daily` dispatched by hand (limit 100, run 51460336354) under the queue rule, 66 of 66 lessons have videos | Content | Claude |
| CB34-08 | done | Every video names no course (P10-41/42): the 45 reused lessons' jobs rendered locally to stills (`cb34-stills-1..3.png`): title cards show the brand, lesson title and subtitle, end cards "Thanks for learning with us"; narration searched for other course names: none; all 21 new jobs have `course_title: ""` | Quality | Claude |
| CB34-09 | done | Mock pack CKAD (`kubernetes-ckad`, 2 × 40, 8/8/6/10/8 per exam by domain weight) checked against curriculum v1.37 and refreshed in place: 4 questions replaced (Podman OCI archive, CronJob `timeZone`, Helm chart from an OCI registry, Gateway API HTTPRoute), the endpoints question moved to EndpointSlices, the right answer no longer the clearly longest option (24 → 0), exam facts (15-20 tasks, retake and two simulator sessions); validator: valid. Independent accuracy review (80 questions): 2 key fixes (EndpointSlice readiness question reworded, `get hpa` distractor replaced), 3 explanation errors fixed (port-forward targetPort, `logs deployment web`, no `create limitrange`), 9 minor (two giveaways, references, neutral class and chart names); validator valid (#363). `link_courses: [ckad-exam-prep]` (#364); `import_mock_tests` run 51447810419: CKAD › Practice Exam 1 and 2, 40 questions each, course linked | Content | Claude |
| CB34-10 | done | Course cover (house style, `docs/design/course-images/render.js`: Kubernetes centre; Helm, Docker, Podman, Bash, key and shield tiles) rendered to `course_images/ckad-exam-prep.jpg`; `set_course_images` run 51458935547 | Content | Claude |
| CB34-11 | done | Live checks desktop 1440 and iPhone 13 before and after publishing (course page, lesson 1, lab 1, pack page, certification page): no horizontal scroll, 0 console errors; report `testing/cb34-ckad.md`; CHANGELOG | Quality | Claude |
| CB34-12 | done | Price ₹149 and published: `set_course_price_and_publish` dry run 51469596824, `--apply` 51470196196 (1 launch announcement); live at /courses/ckad-exam-prep | Publishing | Claude |

## Course build: CKA: Certified Kubernetes Administrator Exam Prep (owner, 23 Dec)

`cka-exam-prep` (existing Coming-soon shell, no lessons), wave 7, its own session (brief `docs/briefs/cb33.md`).
Written in the session, no API key. Reuses CB31's shared `k8s-core.*` lessons and adds the shared admin module
`k8s-admin.*` (registry wm-content `generator/inputs/k8s-shared.md`). Content lives in `wm-content`; this repo gets
docs, the tracker, the CKA mock-test pack and the short course's retirement.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB33-00 | done | Decisions (owner, 22-23 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared Kubernetes lessons; existing learners "Same rule for all"; rebuild this course and retire the short `kubernetes-essentials-cka-ckad`; refresh the CKA mock pack in place; render by hand under the queue rule; publish by size once every lesson has its video | Decision | You |
| CB33-01 | done | Learner records (`course_learner_records`, run 51433797697): `cka-exam-prep` Coming soon, ₹0, 0 sections/lessons/quizzes/labs, 0 enrolments, orders or records (nothing to replace). Short course `kubernetes-essentials-cka-ckad`: Coming soon, ₹0, 10 sections, 35 lessons (no videos, none shared), 9 quizzes, 0 labs, 1 active FREE enrolment from one ₹0 FREE order, 0 progress or other records. Counts sent to the parent | Planning | Claude |
| CB33-02 | done | Exam research 23 Dec: CKA curriculum v1.37 (github.com/cncf/curriculum) and the Linux Foundation page: Kubernetes v1.37; 5 domains Cluster Architecture, Installation and Configuration 25%, Workloads and Scheduling 15%, Services and Networking 20%, Storage 10%, Troubleshooting 30%; online proctored, performance-based tasks on the command line, 2 hours, pass 66%, US$445 with one retake and two simulator sessions, valid 2 years. Current state taught: Gateway API (Ingress NGINX retired March 2026), kube-proxy IPVS deprecated (v1.37), cgroup v2 required by default (v1.35), static Pods can't reference Secrets/ConfigMaps (v1.37), HPA scale to zero beta, `metrics.k8s.io` v1 | Planning | Claude |
| CB33-03 | done | Plan (BLUEPRINT): sections, lessons (reused `k8s-core.*`, new shared `k8s-admin.*`, course-only), labs, quizzes; outline script; shared keys registered in `k8s-shared.md` with CB31/CB34/CB35. BLUEPRINT v70: 14 sections, ~75 lessons (25 `k8s-admin.*` + 4 course-only written here, ~46 reused), 15 local labs, 14 quizzes; registry wm-content #72 | Planning | Claude |
| CB33-04 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in-session; `tools/ingest_answers.py`. 23 Dec: 29 lessons and 15 lab guides written and checked; quizzes wait for the full outline (reused lessons from CB31/CB34/CB35 not on main yet). Found: Kubernetes v1.36+ needs containerd 2 (Ubuntu apt has 1.7), k8s-admin.02 and the labs install the official binaries. Two independent reviews (30 + 25 findings) fixed: exam tasks are ssh-per-host (no use-context), etcd 3.6 removed `etcdctl snapshot restore`, IPVS deprecated since v1.35, `kubectl autoscale --cpu`, multi-arch lab images. 23 Dec: full course file (14 sections, 75 lessons: 29 new, 46 reused), 15 labs, 14 quizzes saved; validate 0 errors, unit tests OK, import dry run green; wm-content #78 waiting for merge (wm-content #78) | Content | Claude |
| CB33-05 | done | Validate (0 errors), `check` (0 problems), unit tests; two independent reviews split by sections, every finding fixed. 23 Dec: validate 0 errors and 0 warnings (1,950 scripts strict), ingest 58/58, unit tests 108 OK; reviews 30 + 25 findings fixed (wm-content #78) | Quality | Claude |
| CB33-06 | done | Import: wm-content PR dry run, merge (Coming soon). Dry run green, merged, imported as Coming soon: 14 sections, 75 lessons, 15 labs, 14 quizzes (wm-content #78) | Content | Claude |
| CB33-07 | done | Renderer sync (English only, `course_title: ""`), slug in `jobs/order.txt`; `claim_video_lessons`; `daily` renders by hand under the queue rule until every lesson has its video. Renderer PR #119 (29 English jobs, order.txt after ckad-exam-prep) waiting for merge; 29 lessons claimed 23 Dec; the 46 reused lessons already have videos (renderer #119). 24 Dec: all 29 rendered; 75/75 lessons have a video | Content | Claude |
| CB33-08 | done | Every video names no course (P10-41/42): reused lessons' jobs checked; opening and end stills of reused videos. 24 Dec: all 46 reused videos published after the re-render cutoff; stills of all 46 and a narration search show no course name (`testing/cb33-cka.md`) | Quality | Claude |
| CB33-09 | done | Mock pack CKA refreshed in place (`kubernetes-cka.json`: 120 min, v1.37 topics, certification facts, `link_courses`); independent accuracy review; `import_mock_tests`. Refreshed: 120 min, certification facts, `link_courses`, a PSA question, no Ingress NGINX/Bitnami; independent review (0 wrong answers) and its fixes applied: EndpointSlices, explanations, option lengths balanced. Import after merge. Imported 23 Dec with `import_mock_tests` (CKA exams 1 and 2, 40 questions each; certification facts filled) (#362) | Content | Claude |
| CB33-10 | done | Retire `kubernetes-essentials-cka-ckad` into `cka-exam-prep` (`retire_course`); the `RETIRED_COURSES` redirect PR goes to the parent. Redirect PR #361 sent to the parent; `retire_course` runs after the import. Dry run 23 Dec: archives the short course, enrols its 1 active learner free; `--apply` after #361 merges. `--apply` 24 Dec after #361: archived, 1 learner enrolled free; old URL 308s to the course (#361) | Catalog | Claude |
| CB33-11 | done | Course cover in the house style (`docs/design/course-images/render.js`, Kubernetes, Helm, etcd, containerd tiles) and `set_course_images cka-exam-prep`. Cover rendered (`course_images/cka-exam-prep.jpg`: Kubernetes, Helm, containerd, etcd, Linux, Ubuntu); `set_course_images` before publishing. `set_course_images cka-exam-prep` run 23 Dec (#362) | Content | Claude |
| CB33-12 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab, the pack page); report `testing/cb33-cka.md`; CHANGELOG. 24 Dec: course, certification and old-course pages pass; the pack page was 496px on iPhone 13 (code-block answer options), fixed in this PR; report `testing/cb33-cka.md`, CHANGELOG (#375). After publishing: course, lesson 1, lab 1, paid lesson, pack (390 = 390), certification and old URL all pass on desktop and iPhone 13 | Quality | Claude |
| CB33-13 | done | Price by size and publish (`set_course_price_and_publish`, dry run then `--apply`) once every lesson has its video. Published at ₹149 24 Dec (run 51484757658), 1 launch announcement | Publishing | Claude |

## Course build: KCNA: Kubernetes and Cloud Native Associate Exam Prep (owner, 23 Dec)

`kcna-exam-prep` (existing Coming-soon shell, no lessons), wave 7, its own session (brief `docs/briefs/cb32.md`).
Written in the session, no API key. Reuses the wave-7 shared Kubernetes library (`k8s-core.*` CB31, `k8s-dev.*` CB34,
`k8s-security.*` CB35; registry wm-content `generator/inputs/k8s-shared.md`) and writes `cloudnative.01–.15` and
`core-containers.07`. Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB32-00 | done | Decisions (owner, 22–23 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared Kubernetes lessons; mock-test pack; renders dispatched by hand under the queue rule; publish at ₹99/129/149 by size once every lesson has its video; existing learners "Replace; tiny progress is fine" | Decision | You |
| CB32-01 | done | Learner records (`course_learner_records`, run 51433561015): Coming soon, ₹0, 0 sections/lessons/quizzes/labs, 0 enrolments, 0 orders, 0 progress or other learner records; sent to the parent. Nothing to replace, so the import simply fills the shell | Planning | Claude |
| CB32-02 | done | Exam research: KCNA curriculum (cncf/curriculum `KCNA_Curriculum.pdf`, LF exam page and "KCNA program changes", read 23 Dec 2026): updated on or after 24 Nov 2025 to 4 domains, Kubernetes Fundamentals 44%, Container Orchestration 28%, Cloud Native Application Delivery 16%, Cloud Native Architecture 12% (observability moved under Architecture); online proctored multiple choice, 90 min, US$250 with one retake, valid 2 years; transcribe to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB32-03 | done | Plan (BLUEPRINT v69): 14 sections, ~74 lessons (20 written here: `cloudnative.01–.15`, `core-containers.07`, 4 course-only; ~54 reused), 8 kind labs, 14 quizzes; shared keys registered (wm-content #70); outline script `generator/inputs/outlines/kcna-exam-prep.py` | Planning | Claude |
| CB32-04 | done | Written in-session: 20 lessons (`cloudnative.01–.15`, `core-containers.07`, `kcna-exam-prep.01–.04`), 8 kind lab guides, 14 quizzes (140 questions); outline phase B after CB31/CB34 landed (75 lessons, 55 reused); wm-content #79 | Content | Claude |
| CB32-05 | done | validate 0/0, `check` 0 problems, unit tests 108 OK; independent reviews: lessons A (24) and B (11), labs (12; reviewed line by line, not executed: the writing sandbox is cgroup v1 and kind's kubelet won't start), quizzes (44), all fixed (wm-content #79) | Quality | Claude |
| CB32-06 | done | wm-content #79: PR dry run, merged, imported on main (run 51466170801): 14 sections, 20 lessons new, 55 shared by key, 8 labs, 14 quizzes; Coming soon | Content | Claude |
| CB32-07 | done | Renderer #120 (20 English jobs, `course_title: ""`, slug after `cka-exam-prep` in `jobs/order.txt`) merged; `claim_video_lessons` run 51467150269 claimed 20; `daily` 51468950022 (dispatched by hand under the queue rule) rendered 20/20; import dry run 51474531036: "lessons with a video kept: 75" of 75 | Content | Claude |
| CB32-08 | done | P10-42: stills of the opening and end of all 55 reused lessons (current renderer, `course_title` blanked): brand title cards and "Thanks for learning with us" end cards, no course named; narration and scenes searched, nothing found; `testing/cb32-kcna.md` | Quality | Claude |
| CB32-09 | done | Mock-test pack `kubernetes-kcna` (2 × 60 by domain weight 26/17/10/7, 90 min, 75%) written in-session; independent accuracy review (2 MUST, 13 SHOULD, all fixed); wm-lms #368; `import_mock_tests` run 51450468876: NEW pack, certification facts filled, linked to `kcna-exam-prep` | Content | Claude |
| CB32-10 | done | Course cover (house style, `docs/design/course-images/render.js`: Kubernetes centre mark; Helm, Argo, Prometheus, OpenTelemetry, containerd and Podman tiles) in #360; `set_course_images` run 51441844597 | Content | Claude |
| CB32-11 | done | Live checks desktop 1440 and iPhone 13: Coming soon (course page, practice tests, certification) and after publishing (course page ₹149, lesson 1 free preview with its 4:51 video, lab 1 free preview): all 200, no horizontal scroll, 0 console errors; report `testing/cb32-kcna.md`; CHANGELOG | Quality | Claude |
| CB32-12 | done | Published at ₹149 (75 lessons, large band): `set_course_price_and_publish kcna-exam-prep 149 publish` dry run 51474675457, `--apply` 51474812980 ("saved; 1 launch announcement(s) sent"); live at /courses/kcna-exam-prep | Publishing | Claude |

## Course build: AWS Certified DevOps Engineer – Professional (DOP-C02) Exam Prep (owner, 23 Dec)

`aws-devops-engineer-professional-exam-prep` (existing Coming-soon shell, no lessons), wave 6, its own session (brief
`docs/briefs/cb25.md`). Written in the session, no API key. Reuses the shared AWS library (`aws-dev`, `aws-ops`,
`aws-iam`, `aws-security`, Security Specialty lessons) and adds the shared module `aws-devops.01–.33` (wm-content #49).
Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB25-00 | done | Decisions (owner, 22–23 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared AWS lessons; mock-test pack; renders dispatched by hand under the queue rule; publish at ₹99/129/149 by size once every lesson has its video; existing-learners rule "Same rule for all" | Decision | You |
| CB25-01 | done | Learner records (`course_learner_records`, run 51351615000): Coming soon, ₹0, 0 sections/lessons/quizzes/labs, 0 enrolments, 0 orders, 0 progress or other learner records; sent to the parent. Nothing to replace, so the import simply fills the shell | Planning | Claude |
| CB25-02 | done | Exam research: DOP-C02 is current (aws.amazon.com and the exam guide, 23 Dec 2026; no successor announced): 6 domains 22/17/15/15/14/17%, 75 questions (65 scored), 180 min, pass 750, US$300; transcribe to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB25-03 | done | Plan (BLUEPRINT v68): 18 sections, 95 lessons (33 new shared `aws-devops.*`, 4 course-only, 58 reused), 15 labs, 18 quizzes; outline script; shared keys registered (wm-content #49) | Planning | Claude |
| CB25-04 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in-session; `tools/ingest_answers.py` (wm-content #60) | Content | Claude |
| CB25-05 | done | Validate (0 errors), `check` (0 problems), unit tests OK; two independent reviews (sections 1–9, 10–18), every finding fixed, incl. shared-style outros for 13 reused Security Specialty lessons (wm-content #60) | Quality | Claude |
| CB25-06 | done | Import: wm-content #60 (dry run green; merged by the parent after my merge was refused by the permission check); import run 51401068751, Coming soon | Content | Claude |
| CB25-07 | done | Renderer #112 (37 jobs, `course_title: ""`, slug in `jobs/order.txt`); `claim_video_lessons` 37; queued `daily` runs rendered all 37 (none dispatched by hand: a run was always pending); videos 95/95 | Content | Claude |
| CB25-08 | done | No video names a course: all 58 reused lessons re-made after the 22 Dec cutoff; stills of start and end in the report. The 13 reused Security Specialty lessons got shared-style outros (wm-content #60, renderer #114) and are claimed for re-render; their `only` re-renders run one at a time after the wave-6 renders (agreed with the parent) | Quality | Claude |
| CB25-09 | done | Mock pack DOP-C02: 2 × 75 by domain weight, independent accuracy review (no wrong keys, 10 fixes), wm-lms #342, `import_mock_tests` run 51403129651 (new pack, certification fields filled) | Content | Claude |
| CB25-10 | done | Live checks desktop 1440 and iPhone 13 (course, lesson 1, a lab, pack, certification): 200, 0 console errors, no horizontal scroll; report `testing/cb25-aws-dop.md`; CHANGELOG | Quality | Claude |
| CB25-11 | done | Published at ₹149 (`set_course_price_and_publish`, dry run then `--apply`, run 51452504603); launch announcement sent | Publishing | Claude |
| CB25-12 | done | Re-render the 13 reused Security Specialty videos with daily `only` runs, one at a time, once the wave-6 renders are done: 13/13 re-rendered 23–24 Dec, end stills checked (#387) | Content | Claude |

## Course build: AWS Certified Cloud Practitioner (CLF-C02) Exam Prep (owner, 23 Dec)

`aws-certified-cloud-practitioner`, row 21 of `curriculum-resume.md` ("existing, content replaced"), wave 6, its own
session (brief `docs/briefs/cb29.md`; plan BLUEPRINT v67). Written in the session, no API key. Content lives in
`wm-content`; this repo gets docs, the tracker, the mock-test pack and the short course's retirement.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB29-00 | done | Decisions (owner, 22-23 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared AWS lessons; existing learners "Same rule for all"; rebuild this course and retire the short `aws-cloud-practitioner-clf-c02-prep`; refresh the CLF-C02 mock pack in place; render by hand under the queue rule; publish by size once every lesson has its video | Decision | You |
| CB29-01 | done | Exam research 23 Dec: CLF-C02 guide v1.3 (29 Oct 2026) and certification page: still CLF-C02; 65 q (50 scored), 90 min, pass 700, US$100; domains 24/30/34/12%; transcribed to wm-content `generator/inputs/exam-guides/`. Current state: Support plans Basic / Business Support+ / Enterprise / Unified Operations (Developer, Business, Enterprise On-Ramp end 1 Jan 2027); Free Tier credits since 15 Jul 2025; Amazon Quick; Q Business closed to new customers 31 Jul 2026; Q Developer IDE plugins end 30 Apr 2027 | Planning | Claude |
| CB29-02 | done | Learner records (`course_learner_records`, run 51351637622): main course Coming soon, ₹499.98, 17 sections, 130 old lessons (no videos, none shared), 9 quizzes, 46 labs; **69 active enrolments (67 manual, 2 free); orders: 1 created and never paid, 2 ₹0 free; 0 progress, bookmarks, notes, ratings, posts, quiz attempts or lab progress**. Short course: Coming soon, ₹0, 18 lessons, 4 quizzes, 0 labs, 0 enrolments, orders or records. Counts sent to the parent | Quality | Claude |
| CB29-02a | done | **Decision (owner rule "Same rule for all", v67):** no money taken and no progress, so replace the 130 old lessons on the safe import path (backup first); all 69 enrolled keep access at no charge; enrolment count checked afterwards. The short course has no learners to move | Decision | You |
| CB29-03 | done | Plan (BLUEPRINT v67): 16 sections, 79 lessons (47 reused, 28 new shared registered in wm-content #51, 4 course-only), 13 labs, 16 quizzes; outline `generator/inputs/outlines/aws-certified-cloud-practitioner.py` (wm-content branch `claude/cb29-aws-clf`) | Planning | Claude |
| CB29-04 | done | Written in the session (one subagent at a time) and saved through `tools/ingest_answers.py`: 32 new lessons (28 shared, 4 course-only; 590-710 spoken words, 9-10 scenes each), 16 quizzes × 10, 13 lab guides; validate 0 errors, `check` 0 problems, unit tests pass (wm-content branch `claude/cb29-aws-clf`) | Content | Claude |
| CB29-05 | done | Two independent reviews split by sections, every finding fixed (wm-content #57). Review 1 (sections 1-7): 2 high, 7 medium, 11 low (changing the Support plan is no longer root-only, also fixed in shared `aws-iam.01`; Discovery Service and Migration Hub closed to new customers 7 Nov 2025, AWS Transform; Security Hub CSPM; Oracle to Aurora PostgreSQL is a refactor; lab steps). Review 2 (sections 8-16): 0 high, 7 medium, 9 low (AppStream 2.0 is now WorkSpaces Applications; FSx File Gateway closed to new customers; Batch scaling; shared-lesson wording; quiz and lab fixes) | Quality | Claude |
| CB29-06 | done | wm-content #57 merged (Coming soon import); manual Import with `replace`: dry run 51391869890, then run 51397786868 (structure backed up to Blob first): removed the 130 old lessons, 46 labs, 9 quizzes and 17 sections, kept the 47 reused lessons with video. After: 16 sections, 79 lessons, 16 quizzes, 13 labs; **69 active enrolments** (67 manual, 2 free), orders unchanged (run 51398737354) | Content | Claude |
| CB29-07 | done | Renderer #106 (32 CLF jobs, English, `course_title: ""`, slug added to `jobs/order.txt`), `claim_video_lessons` (32 claimed); the scheduled and other sessions' `daily` runs rendered them: lesson videos 79/79 (run 51423984562). Stills of all 47 reused videos: no course names | Content | Claude |
| CB29-08 | done | Mock pack CLF-C02 refreshed in place against guide 1.3 (Amazon Quick, AWS Health Dashboard, current Support plans, Kiro; `link_courses`). Independent accuracy review: 0 wrong answers; fixed Security Hub CSPM, S3 File Gateway, domain labels by task statement (exam 0 16/19/22/8, exam 1 14/19/24/8), answer-length cues, a prompt cue. `import_mock_tests` (run 51392563158): 2 × 65 questions (#331) | Content | Claude |
| CB29-09 | done | `retire_course` (#331): `aws-cloud-practitioner-clf-c02-prep` archived (run 51393385276; 0 learners, no certification, path or featured links to move); `/courses/aws-cloud-practitioner-clf-c02-prep` returns 308 to the main course (live) | Catalog | Claude |
| CB29-07a | done | Re-render shared `aws-iam.01`: renderer #107 (narration), lesson claimed (`rerender_video_lessons --apply`), re-rendered and published by renderer `daily` run 51445044810 (`only`) | Content | Claude |
| CB29-10 | done | Live checks desktop 1440 and iPhone 13 before publishing: course page, lesson and lab (redirect to login), pack, certification page and the old URL: 0 console errors, no horizontal scroll. Report `docs/testing/cb29-aws-clf.md` | Quality | Claude |
| CB29-11 | done | Published at ₹149: dry run 51425529905, `--apply` run by the parent session (51426225294; this session's permission check refused it); no launch email (slug announced before). Live check after publishing: course ₹149, lesson 1 free preview, desktop and iPhone 13 with 0 errors and no horizontal scroll (#366) | Publishing | Claude |

## Course build: Azure Fundamentals (AZ-900) Exam Prep (owner, 23 Dec)

`microsoft-azure-fundamentals` (existing Coming-soon course, content replaced), written in this Claude session (owner: no API key) (plan: BLUEPRINT "Course build: Azure Fundamentals (AZ-900)"). Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test pack. Its own session (CB30, brief `docs/briefs/cb30.md`). Shared Azure lessons `az-core.01`-`.33` are registered in wm-content `generator/inputs/azure-shared.md` (#48) for CB26/CB27/CB28.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB30-00 | done | Decisions (owner, 23 Dec, brief): one session end to end; written in the session (no API key, no paid Curriculum run); English only; reuse and share Azure fundamentals lessons with CB26-CB28; refresh the existing AZ-900 mock pack in place; existing learners "Same rule for all"; duplicate "Rebuild main one, retire short one" (`azure-fundamentals-az-900-prep`); render by hand; publish by size once every lesson has its video | Decision | You |
| CB30-01 | done | Learner records (`course_learner_records`, run 51351641395). Main: Coming soon, ₹8,000, 8 sections, 55 old lessons (no videos, none shared), 11 quizzes, 4 labs; 305 active enrolments (302 manual, 3 free); 3 orders, all ₹0 free; lesson progress 2 rows (2 learners, 1 lesson), 1 bookmark; no notes, ratings, posts, quiz attempts or lab progress. Short prep course: Coming soon, ₹0, 16 lessons, 3 quizzes, 0 enrolments, orders or learner records. Counts sent to the parent; progress rows mean the replace waits for the parent (CB30-01a) | Quality | Claude |
| CB30-01a | done | Decision (owner via parent, 23 Dec): "Replace; tiny progress is fine": back up, clear the 2 progress rows and 1 bookmark, everyone keeps access, check 305 enrolments afterwards. Standing rule: stop only if real money was paid or more than about 10 learners have progress | Decision | You |
| CB30-02 | done | Research 23 Dec: official AZ-900 study guide (skills measured as of 20 July 2026, a minor update: same three groups and weights 25-30/35-40/30-35%) and certification page (45 minutes, pass 700, price by country); transcribed to wm-content `generator/inputs/exam-guides/`; current names and retirements (Entra, Defender for Cloud, Purview; Blueprints retiring 31 Jan 2027; TCO calculator gone) in `generator/inputs/research/` | Planning | Claude |
| CB30-03 | done | Plan: 13 sections, 53 lessons (33 new shared `az-core.*`, 15 course-only, 5 reused `core-exam`), 10 labs in the learner's own Azure account, 13 quizzes; outline `generator/inputs/outlines/microsoft-azure-fundamentals.py` (wm-content branch `claude/cb30-az-900`) | Planning | Claude |
| CB30-04 | done | (wm-content #59) Write lessons (`lesson.md`, `video.json`), quizzes and lab guides in the session (one subagent at a time), saved through `tools/ingest_answers.py` | Content | Claude |
| CB30-05 | done | Validate, `check`, two independent reviews (split by sections); fix every finding. 0 errors/0 problems, 108 unit tests; review A 14 findings, review B 10, all handled (wm-content #59) | Quality | Claude |
| CB30-06 | done | Imported Coming soon by merging wm-content #59 (dry run: 48 new lessons, 5 shared). Replace (owner: "Replace; tiny progress is fine") needed two safe-path fixes, wm-lms #344 (bookmarks) and #357 (bare render claims). Then import run 51483938384: backup to Blob first, 2 progress rows and 1 bookmark cleared, 55 old lessons, 11 quizzes, 4 labs and 8 sections removed. Enrolments still 305 (302 manual, 3 free) | Content | Claude |
| CB30-07 | done | Mock pack refreshed in place (2 x 45, 13/17/15 by domain), independent accuracy review (3 fixes), `import_mock_tests` run 51397778313 (certification fields filled; course already linked) (wm-lms #335) | Content | Claude |
| CB30-08 | done | Short course `azure-fundamentals-az-900-prep` archived with `retire_course` (CB29 #331; run 51394245781: 0 learners, nothing else to move); permanent 308 redirect of the page and everything under it (wm-lms #336), checked live | Content | Claude |
| CB30-09 | done | Renderer PR #106 (48 jobs, all `course_title: ""`, English only; slug already in `jobs/order.txt`); `claim_video_lessons`; `daily` runs by hand under the queue rule; all 53 lessons have videos (S3: 53). Reused-lesson stills checked (P10-42) | Content | Claude |
| CB30-10 | done | Live checks on desktop 1440 and iPhone 13, all with no horizontal scroll and 0 console errors: course page, free lesson 01, free lab 01-1, paid lesson redirects to login; old-course redirect. Report `testing/cb30-azure-az-900.md`; CHANGELOG (this PR) | Quality | Claude |
| CB30-11 | done | Published at ₹149 with `set_course_price_and_publish` (dry run 51484658818, then `--apply` 51484926169): https://webmagicinformatica.com/courses/microsoft-azure-fundamentals | Publishing | Claude |
## Course build: AWS Certified Solutions Architect – Professional (SAP-C03) Exam Prep (owner, 23 Dec)

`aws-solutions-architect-professional-exam-prep`, row 25 of `curriculum-resume.md` ("existing, renamed"), wave 6, its
own session (brief `docs/briefs/cb24.md`; plan BLUEPRINT v62). Written in the session, no API key. Content lives in
`wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB24-00 | done | Decisions (owner, 23 Dec, brief): one session end to end; written in the session (no API key, no paid Curriculum run); English only; reuse shared lessons; existing learners "Same rule for all"; refresh any existing pack in place; render by hand; publish by size once every lesson has its video | Decision | You |
| CB24-01 | done | Research 23 Dec: the exam is **SAP-C03** since 17 Nov 2026 (SAP-C02 retired 16 Nov): 75 q (65 scored), 180 min, pass 750, US$300, domains 25/25/15/15/20%; guide transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB24-02 | done | Live course check (`course_learner_records`, run 51351708550): Coming soon, ₹0, 0 sections/lessons/quizzes/labs, **0 enrolments, 0 orders, no progress**; counts sent to the parent. No SAP mock pack on the site | Quality | Claude |
| CB24-03 | done | **Decision (owner rule "Same rule for all", v62):** nothing to replace and no learners, so the new course imports directly (no `replace`) | Decision | You |
| CB24-04 | done | Plan (BLUEPRINT v62): 15 sections, ~103 lessons (25 new shared `aws-arch.01–.25` registered in wm-content #54, 3 course-only, ~68 reused, 7 of CB25's `aws-devops` lessons when they land), 12 labs, 15 quizzes; outline `generator/inputs/outlines/aws-solutions-architect-professional-exam-prep.py`; built as 96 lesson keys now, CB25's 7 `aws-devops` lessons added by an outline re-run once they land (wm-content #58) | Planning | Claude |
| CB24-05 | done | Write lessons (`lesson.md`, `video.json`), quizzes and lab guides in the session (one subagent at a time), saved through `tools/ingest_answers.py`: 28 new lessons, 15 quizzes, 12 labs (wm-content #58) | Content | Claude |
| CB24-06 | done | Validate, `check`, two independent reviews (split by sections); fix every finding: validate 0 errors, check 0 problems, 108 tests OK; 3 must-fix and 29 should-fix findings fixed (wm-content #58) | Quality | Claude |
| CB24-07 | done | Import (dry run on the PR, then merge): course stays Coming soon. wm-content #58: 28 new and 68 shared lessons, 15 quizzes (150 q), 12 labs, 15 sections | Content | Claude |
| CB24-08 | done | Renderer sync (English only, `course_title: ""`), renderer PR, `jobs/order.txt`, `claim_video_lessons`, `daily` runs dispatched by hand until every lesson has its video; reused lessons' jobs and stills checked (P10-41/42): renderer #106 (28 jobs) and the 7 `aws-devops` jobs via CB25 (#112); 3 shared Associate lessons made neutral and re-rendered (wm-content #64, renderer #108); all 103 lessons have video; stills of the 75 reused lessons checked | Content | Claude |
| CB24-09 | done | New mock pack `aws-solutions-architect-professional` (2 × 75 by domain weight), independent accuracy review (14 findings fixed, incl. Snowball Edge → Data Transfer Terminal), `import_mock_tests`, course linked: 14 findings fixed (wm-content #58); wm-lms #339; `import_mock_tests` run 51394443514; course linked | Content | Claude |
| CB24-10 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab, the pack; no horizontal scroll, no console errors); report `testing/cb24-aws-sap.md`; CHANGELOG: report `testing/cb24-aws-sap.md`, CHANGELOG (this PR) | Quality | Claude |
| CB24-11 | done | Price ₹149 and publish (`set_course_price_and_publish`, dry run then `--apply`): run 51433905834, ₹149, published 23 Dec | Publishing | Claude |

## Course build: Azure Administrator (AZ-104) Exam Prep (owner, 23 Dec)

`microsoft-certified-azure-administrator-associate`, wave 6, its own session (brief `docs/briefs/cb26.md`; plan
BLUEPRINT v65). Written in the session, no API key. Content lives in `wm-content`; this repo gets docs, the tracker and
the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB26-00 | done | Decisions (owner, 23 Dec, brief): one session end to end; written in the session (no API key, no paid Curriculum run); English only; reuse shared lessons and share Azure lessons with CB27/CB28/CB30; refresh the existing AZ-104 mock pack in place; render by hand; publish by size once every lesson has its video (71 lessons: ₹149) | Decision | You |
| CB26-01 | done | Research 23 Dec: AZ-104 study guide (skills measured as of 17 Apr 2026, page updated 30 Nov 2026) and certification page: 100 min, pass 700, skill areas 20-25/15-20/20-25/15-20/10-15%; transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB26-02 | done | Plan (BLUEPRINT v65): 18 sections, 71 lessons (49 new shared `az-admin.01-.49` registered in wm-content #56 (replaced #52), 14 of CB30's `az-core`, 5 `core-exam`, 3 course-only), 16 labs, 18 quizzes; outline script `generator/inputs/outlines/<slug>.py` (wm-content branch `claude/cb26-az-104`) | Planning | Claude |
| CB26-03 | done | Live course check before any replace (`course_learner_records`, run 51351724674): Coming soon, ₹8,000, 7 sections, 55 old lessons (no videos, none shared), 10 quizzes, 5 labs; **389 enrolments (388 MANUAL, 1 FREE); 1 order PAID/FREE ₹0; no progress, bookmarks, notes, ratings, posts, quiz attempts or lab progress**. Counts sent to the parent | Quality | Claude |
| CB26-03a | done | **Decision (owner, 23 Dec, "Same rule for all"):** no money taken and no real progress, so the old lessons are replaced: wm-content Import with `replace` + `clear_progress` (Blob backup first), dry run then apply; all 389 enrolled keep access at no charge; enrolment count checked before and after | Decision | You |
| CB26-04 | done | Written in the session (one subagent at a time) and saved through `tools/ingest_answers.py`: 52 new lessons (49 `az-admin` + 3 course-only), 16 lab guides, 18 quizzes; validate 0 errors, `check` 0 problems, 108 unit tests pass (wm-content #65) | Content | Claude |
| CB26-05 | done | Two independent reviews (sections 1-9, 10-18), ~45 findings all fixed (versioned blob restore, redundancy conversions, VM subscription moves need the VNet, App Service linked-db backup retirement, Node 22, ACR Tasks on free subscriptions, lab clean-up order), then a sweep (≤10 scenes, 660+ spoken words, numbered Try it with clean-up, Exam tips only, cue keywords in their lines); validate 0 errors, `check` 0 problems, unit tests OK (wm-content #65) | Quality | Claude |
| CB26-06 | done | wm-content #65 merged (import: Coming soon, 52 new lessons, 19 shared); manual Import replace + clear_progress (run 51400538466, Blob backup first) removed 55 old lessons, 10 quizzes, 5 labs, 7 sections; live: 18 sections, 71 lessons, 18 quizzes, 16 labs; **enrolments still 389** (388 MANUAL, 1 FREE). Was: Import (dry run on the PR, then merge; waits for CB30's `az-core` lessons on main): Coming soon; then the manual Import with `replace` + `clear_progress` (dry run, then apply) per CB26-03a; enrolments still 389 afterwards | Content | Claude |
| CB26-07 | done | Renderer #111 merged (52 English jobs, `course_title: ""`; slug in `jobs/order.txt`); 52 lessons claimed (run 51401628664); `daily` 51435397691 hand-dispatched under the renderer #93 rule; all 71 lessons have video (run 51449549679: `S3: 71`); the 14 `az-core` lessons came from AZ-900's jobs and the 5 `core-exam` ones were already made; reused jobs name no course and their opening and end stills are clean (P10-41/42/44) | Content | Claude |
| CB26-08 | done | Mock pack `azure-administrator-az-104` refreshed in place for the April 2026 outline (2 × 50, 12/10/12/9/7 per exam): 7 questions replaced, the right answer no longer the uniquely longest option, independent accuracy review (no wrong keys; fixes applied), validator 0 problems; `import_mock_tests` (run 51404692091); course already linked to the certification ("Practice for AZ-104" card) (#347) | Content | Claude |
| CB26-09 | done | Live checks desktop 1440 and iPhone 13 before and after publishing (course page, lesson 01, lab 01-1, a paid lesson, the pack): no horizontal scroll, 0 console errors; report `docs/testing/cb26-azure-az-104.md`; CHANGELOG | Quality | Claude |
| CB26-10 | done | Published at ₹149 (`set_course_price_and_publish`: dry run 51450077159, `--apply` 51450433835); live at /courses/microsoft-certified-azure-administrator-associate | Publishing | Claude |

## Course build: Microsoft Azure AI Apps and Agents Developer (AI-103) Exam Prep (owner, 23 Dec)

`azure-ai-apps-and-agents-developer-ai-103-exam-prep`, row 18 of `curriculum-resume.md` ("existing, content replaced"),
wave 5, its own session (brief `briefs/cb19.md`). **Written in the session, no API key** (owner, 22 Dec). Content lives
in `wm-content`; this repo gets docs, the tracker and the mock-test pack. Plan: BLUEPRINT v56.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB19-00 | done | Decisions (owner, 22–23 Dec, from the parent session): written in the Claude Code session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared lessons (CB18 `az-ai`); mock-test pack; renders dispatched by hand; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB19-01 | done | Exam research: AI-103 study guide (skills measured as of 16 Apr 2026), certification page and current Foundry docs (Agent Service, workflows retirement, memory, observability, Content Understanding, Foundry IQ, Sora 2) read 23 Dec; transcribed to wm-content `generator/inputs/exam-guides/` with research notes | Planning | Claude |
| CB19-02 | done | Plan (BLUEPRINT v56): 13 sections, 87 lessons (29 reused, 15 new shared `az-ai.17–31`, 43 course-only), 17 labs (Foundry portal and Python in Cloud Shell, keyless), 13 quizzes; outline script `generator/inputs/outlines/<slug>.py` | Planning | Claude |
| CB19-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in-session against the generator's dry-run prompts; `tools/ingest_answers.py`: 58 new lessons, 17 labs and 13 quizzes written (wm-content branch `claude/cb19-ai-103`) | Content | Claude |
| CB19-04 | done | Validate, `check`, two independent reviews (split by sections); fix every finding: validate 0 errors, `check` 0 problems, unit tests pass; sections 1–7 (14 findings) and 8–13 (17 findings) fixed; follow-up for two Foundry changes the mock review found (agent object model replaces agent-application publishing; Azure AI Search tool roles). wm-content #46 | Quality | Claude |
| CB19-05 | done | Import: dry run on wm-content #46 (58 lessons new, 29 shared by key, 17 labs, 13 quizzes, 13 sections), merged and imported as Coming soon. Learner records checked first (`course_learner_records`, run 51330054772): empty shell, 0 enrolments, orders, progress or attempts, so no learner data touched | Content | Claude |
| CB19-06 | done | Renderer sync PR #104 (58 English jobs, no Hindi, all `course_title: ""`; slug appended to `jobs/order.txt`) merged; `claim_video_lessons` claimed 58; `daily` runs 51348176669 (51 videos) and 51356884000 (7) published all 58 (about 4 hr 44 min) | Content | Claude |
| CB19-07 | done | Every video names no course (P10-41/42): all 29 reused lessons' jobs have `course_title: ""` (the 8 exam-skills lessons use the GH-200 copies); opening and end stills of all 29 rendered locally show only the brand and lesson title; no course names in their narration | Quality | Claude |
| CB19-08 | done | Mock-test pack AI-103 `azure-ai-apps-and-agents-developer-ai-103` (2 × 50 by domain weight, 14/16/7/7/6), independent accuracy review (16 questions fixed, 61 links checked); wm-lms #319; `import_mock_tests` (run 51347724524): certification created and published, course linked, Practice Exam 1 and 2 with 50 questions each | Content | Claude |
| CB19-09 | done | Live checks desktop 1440 and iPhone 13, before and after publishing: course page (₹149, 87 lessons, 17 labs, 13 quizzes), lesson 01 and a lab logged out (free preview), `/certifications`; no horizontal scroll, 0 console errors. Report `testing/cb19-azure-ai-103.md`; CHANGELOG. PR #338 | Quality | Claude |
| CB19-10 | done | Priced by size at ₹149 and published 23 Dec (`set_course_price_and_publish`: dry run 51390618664, `--apply` 51390730441, launch announcement sent) once every lesson had its video | Publishing | Claude |


## Course build: AWS Certified CloudOps Engineer – Associate (SOA-C03) Exam Prep (owner, 23 Dec)

`aws-certified-sysops-administrator`, row 23 of `curriculum-resume.md` (existing Coming-soon course with ~29 old
SOA-C02 lessons, content replaced), wave 5, its own session (brief `briefs/cb22.md`). Written in the session, no API
key. Shares AWS library lessons with CB21 (SAA-C03) and CB23 (DVA-C03). Content lives in `wm-content`; this repo gets
docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB22-00 | done | Decisions (owner, 22–23 Dec, from the parent session): written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared AWS lessons (coordinated with CB21/CB23); mock-test pack; renders dispatched by hand; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB22-01 | done | Learner records on the live course before any replace (`course_learner_records`, wm-lms #302): Coming soon, 8 sections, 29 lessons (no videos), 181 active enrolments (180 manual, 1 free), 1 order (₹0, free), no progress or other learner record; sent to the parent | Content | Claude |
| CB22-02 | done | Exam research: current SOA-C03 guide (domains, weights, format) and certification page; transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB22-03 | done | Plan (BLUEPRINT): sections, lessons (reused / new shared `aws-*` / course-only), labs, quizzes; outline script `generator/inputs/outlines/<slug>.py` | Planning | Claude |
| CB22-04 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in-session; `tools/ingest_answers.py` | Content | Claude |
| CB22-05 | done | Validate, `check`, two independent reviews (split by sections); fix every finding (review 1: 10 findings, review 2: 19, all fixed; validate 0/0, pytest 103 passed) | Quality | Claude |
| CB22-06 | done | Import: wm-content #41 merged (Coming soon); owner decision "Replace, keep their access" (CB22-12); replace dry run, then replace with backup `course-backups/aws-certified-sysops-administrator-20261223T131452Z-…`: old 8 sections, 29 lessons, 11 quizzes, 5 labs removed; now 13 sections, 74 lessons, 13 quizzes, 17 labs; enrolments still 181 | Content | Claude |
| CB22-07 | done | Renderer sync (English only, `course_title: ""`): renderer #103 merged (55 jobs, slug last in `jobs/order.txt`); `claim_video_lessons` claimed 55; the queued `daily` runs rendered all 55; 74/74 lessons have their video (23 Dec, 17:09 UTC) | Content | Claude |
| CB22-08 | done | Every video names no course (P10-41/42): jobs have `course_title: ""`; opening and end stills of the 19 reused lessons plus 3 samples in `testing/cb22-aws-soa-c03.md` | Quality | Claude |
| CB22-09 | done | Mock-test pack SOA-C03 `aws-cloudops-engineer-associate`: 2 × 65 by domain weight (14/14/14/11/12), independent accuracy review fixed; imported (`import_mock_tests` run 51346267086), linked to the course, live page checked (#320) | Content | Claude |
| CB22-10 | done | Live checks desktop 1440 and iPhone 13 (course page, lesson 1, lab 01-1, the pack page): 200, no horizontal scroll, no console errors; report `testing/cb22-aws-soa-c03.md`; CHANGELOG | Quality | Claude |
| CB22-11 | done | Published at ₹149 (`set_course_price_and_publish`, dry run 51390907849, then `--apply` 51391050524) once all 74 lessons had their video | Publishing | Claude |
| CB22-12 | done | Decision (owner, 23 Dec, via the parent): "Replace, keep their access": replace the old lessons; every enrolled learner keeps access to the new version at no charge; wait only if there is a paid order or real progress (there was neither) | Decision | You |
| CB22-13 | done | Shared lesson keys agreed with CB21/CB23: CB22's operations-depth lessons are `aws-ops.05–.17` and `aws-net.10–.16`, registered in wm-content `generator/inputs/aws-associate-shared.md` | Planning | Claude |

## Course build: AWS Certified Developer – Associate (DVA-C03) Exam Prep (owner, 23 Dec)

`aws-certified-developer-associate`, row 24 of `curriculum-resume.md` (existing Coming-soon course with 27 old lessons,
content replaced), wave 5, its own session (brief `docs/briefs/cb23.md`; plan BLUEPRINT v55). Written in the session, no
API key. Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB23-00 | done | Decisions (owner, 22–23 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared AWS lessons and split new shared keys with CB21/CB22 (`aws-dev.*` is CB23's); mock-test pack; renders dispatched by hand under the queue rule; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB23-01 | done | Exam research: official DVA-C03 guide (PDF) and certification page read 23 Dec: 4 domains 30/26/22/22%, 65 questions (50 scored), 130 min, pass 720, US$150; DVA-C03 live since 1 Dec 2026 (DVA-C02 retired 30 Nov); new Task 2.3 (AI service security) and AI-tool skills; transcribed to wm-content `generator/inputs/exam-guides/`. Current state: Q Developer IDE plugins end of support 30 Apr 2027 (Kiro), X-Ray SDKs/daemon end of support 25 Feb 2027 (OpenTelemetry), Copilot CLI ended 12 Jun 2026, CodeCommit GA again | Planning | Claude |
| CB23-02 | done | Learner records on the live course (`course_learner_records`, run 51326827102): Coming soon, ₹3000, 27 old lessons (no videos), 9 quizzes, 5 labs; 179 active enrolments (178 manual, 1 free); orders: 2 created and never paid, 1 ₹0 free order; 0 progress, bookmarks, notes, ratings, posts, quiz attempts or lab progress. Reported to the parent; owner decided to replace (CB23-12) | Planning | Claude |
| CB23-12 | done | Decision (owner, 23 Dec, via the parent; BLUEPRINT v60): "Replace, keep their access": replace the 27 old lessons with the new course on the safe import path (backup first); all 179 enrolled learners keep access at no charge; check the enrolment count is still 179 afterwards | Decision | You |
| CB23-03 | done | Plan (BLUEPRINT v55): 13 sections, 71 lessons (52 new: 47 shared `aws-dev.01–.47` written course-neutral for CB21/CB22, 5 course-only; 19 reused), 12 labs in the learner's own AWS account with cost notes and clean-up, 13 quizzes; outline script `generator/inputs/outlines/aws-certified-developer-associate.py` (wm-content branch `claude/cb23-aws-dva`) | Planning | Claude |
| CB23-04 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in-session against the generator's dry-run prompts, saved through `tools/ingest_answers.py`: 52 new lessons (636–695 spoken words each), 12 labs, 13 quizzes; wm-content PR #40 | Content | Claude |
| CB23-05 | done | Validate, `check`, two independent reviews (split by sections); fix every finding: validate 0 errors, check 0 problems, unit tests OK; reviews of sections 1–6 (15 findings) and 7–13 (9 findings) all fixed; wm-content PR #40 | Quality | Claude |
| CB23-06 | done | Import: wm-content PR #40 merged (dry run clean; imported as Coming soon); manual `replace` import (dry run, then apply, run 51339742425; backup `course-backups/aws-certified-developer-associate-20261223T131046Z-2a034ad09e36.json`) removed the old 6 sections, 27 lessons, 9 quizzes and 5 labs; afterwards 13 sections, 71 lessons, 13 quizzes, 12 labs; enrolments still 179 (178 manual, 1 free) per `course_learner_records` run 51340787378 | Content | Claude |
| CB23-07 | done | Renderer sync: 52 jobs with `course_title: ""` merged in renderer PR #102 (slug already in `jobs/order.txt`); `claim_video_lessons` claimed 52 lessons (run 51341819867); `daily` runs dispatched by hand under the queue rule until every lesson has its video | Content | Claude |
| CB23-08 | done | Every video names no course (P10-41/42): 52 new jobs have `course_title: ""`; stills of all 19 reused jobs show no course name; 2 of 5 reused SCS outros that name the next SCS topic now match by reordering (wm-content #45); the other 3 noted in `testing/cb23-aws-dva.md` | Quality | Claude |
| CB23-09 | done | Mock-test pack DVA-C03: two 65-question practice exams by domain weight (20/17/14/14), written in-session, independent accuracy review (all findings fixed; 174 links checked); `import_mock_tests` (run 51344869642) created the certification and pack and linked the course; live on `/mock-tests/aws-certified-developer-associate`; wm-content #40, wm-lms #315 | Content | Claude |
| CB23-10 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab, mock pack and certification: no horizontal scroll, 0 console errors); report `testing/cb23-aws-dva.md`; CHANGELOG; the published page is checked after CB23-11 | Quality | Claude |
| CB23-11 | done | Published at ₹149 (`set_course_price_and_publish` dry run 51390838264, apply 51391015678) after all 71 lessons had videos; no launch email (the old course was already announced); live check passed | Publishing | Claude |

## Course build: Agentic DevOps Engineer Expert (AZ-401) Exam Prep (owner, 23 Dec; was AZ-400)

`designing-and-implementing-microsoft-devops-solutions`, row 32 of `curriculum-resume.md` ("existing, content
replaced"), wave 6, its own session (brief `briefs/cb28.md`). Written in the session, no API key. Shares GitHub, CI/CD
and DevSecOps lessons; Azure shared lessons are registered in wm-content `generator/inputs/azure-shared.md` with
CB26/CB27/CB30. Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB28-00 | done | Decisions (owner, 22–23 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared lessons; refresh or build the mock pack; render by hand under the queue rule; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB28-01 | done | Learner records (`course_learner_records`, run 51351718934): Coming soon, ₹8,000, 12 sections, 109 old lessons (no videos, none shared), 9 quizzes, 0 labs; 106 enrolments (105 MANUAL/ACTIVE, 1 FREE/ACTIVE); orders 1 PAID/FREE ₹0 and 1 CANCELLED/RAZORPAY (no money taken); progress, bookmarks, notes, ratings, posts, quiz attempts, labs all 0. Counts sent to the parent. Under "Same rule for all": replace, all 106 keep access | Quality | Claude |
| CB28-02 | done | Exam research 23 Dec: AZ-401 study guide (updated 30 Nov 2026; 15–20/10–15/35–40/15–20/15–20%, pass 700; exam and certification still "(beta)", English only, no Practice Assessment, AZ-401 the only listed exam); AZ-400 guide (27 Jul 2026) for the change lesson; **AZ-400 retires 1 Feb 2027**. Both transcribed to wm-content `generator/inputs/exam-guides/`; research notes with sources (Agentic Workflows GA Oct 2026, Azure SRE Agent GA Mar 2026, remote Azure DevOps MCP server GA Aug 2026, Copilot coding agent renamed Copilot cloud agent, Observability Agent core GA with issues in preview) in `generator/inputs/research/` | Planning | Claude |
| CB28-03 | done | **Decision (owner, 23 Dec, via the parent): "Switch to AZ-401" (option A).** Same slug (enrolments and SEO stay), retitled "Agentic DevOps Engineer Expert (AZ-401) Exam Prep"; one short lesson says AZ-400 closes on 1 Feb 2027; an AZ-401 mock pack; AZ-401 is still **beta** on Microsoft Learn (23 Dec: cert and exam titled "(beta)", English only, no Practice Assessment, AZ-401 the only listed exam), said plainly on the course page. Replace OK: no money taken, no progress; all 106 keep access | Decision | You |
| CB28-04 | done | Shared lessons: `az-devops.01–.30` registered in wm-content `generator/inputs/azure-shared.md` (wm-content #61, which replaced #50 after CB30's #48 and CB26's #56 merged); reuses CB30 `az-core.30/.33` and CB26 `az-admin.18/.27/.29/.43` once they are on main (the outline adds them on re-run) | Planning | Claude |
| CB28-05 | done | Plan (BLUEPRINT v66): 16 sections, 100 lessons once the sibling lessons are on main (94 today): 30 new shared `az-devops.*`, 31 course-only, 33 reused library lessons (GitHub Actions, GHAS, Copilot, Git, CI/CD, DevSecOps, exam skills) + 6 sibling Azure lessons; 15 labs; 16 quizzes; outline script `generator/inputs/outlines/<slug>.py` (wm-content branch `claude/cb28-az-400`). ₹149 band | Planning | Claude |
| CB28-06 | done | Wrote in-session (no API) and saved with `tools/ingest_answers.py`: 30 shared `az-devops.*` lessons, 31 course lessons, 16 quizzes and 15 labs (wm-content #68) | Content | Claude |
| CB28-07 | done | `validate.py --renderer` 0 errors / 0 warnings, `check` 0 problems, unit tests pass (108); two independent reviews (sections 1–8: 18 findings; 9–16: 22 findings, e.g. a broken feature-flag filter in lab 09-1, the Entra issuer for workload identity federation, upstream-first hotfix wording, quiz option-length tells); all fixed and re-checked (wm-content #68) | Quality | Claude |
| CB28-08 | done | wm-content #68 (PR dry run, merged, imported as Coming soon); manual Import with replace: dry run, then apply (backup `course-backups/designing-and-implementing-microsoft-devops-solutions-20261223T184639Z-cb8598d112f1.json`; 109 old lessons, 9 quizzes, 12 sections removed). Now 16 sections, 100 lessons, 16 quizzes, 15 labs; enrolments still 106 (105 manual, 1 free) | Content | Claude |
| CB28-09 | done | Renderer #113 (61 jobs, English, `course_title: ""`), slug last in `jobs/order.txt`, `claim_video_lessons` (61), `daily` dispatched by hand under the queue rule; all 61 published by 21:41 UTC; import dry run: video on 100 of 100 lessons; P10-42 stills of all 39 reused lessons (no course name; two DevSecOps end cards say "Next: …", noted) (#366) | Content | Claude |
| CB28-10 | done | Mock-test pack `azure-devops-engineer-az-401` (#348): 2 × 50 questions by domain weight (9/6/18/8/9), written in-session; independent accuracy review (1 wrong key, 4 outdated facts, 1 ambiguous, length tells, 7 references fixed); `import_mock_tests`: certification published, course linked | Content | Claude |
| CB28-11 | done | Live checks desktop 1440 and iPhone 13: course page, free-preview lesson and lab, practice tests, certification; no horizontal scroll, 0 console errors; report `docs/testing/cb28-azure-az-400.md`; CHANGELOG (#366) | Quality | Claude |
| CB28-12 | done | Published at ₹149 (100 lessons, large band): `set_course_price_and_publish` dry run, then `--apply` (run 51445728683); live at /courses/designing-and-implementing-microsoft-devops-solutions (#366) | Publishing | Claude |

## Course build: Azure Solutions Architect Expert (AZ-305) Exam Prep (owner, 23 Dec)

`microsoft-azure-architect-design`, wave 6, its own session (brief `docs/briefs/cb27.md`; plan BLUEPRINT v64).
Written in the session, no API key. Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test
pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB27-00 | done | Decisions (owner, 22–23 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared lessons and coordinate the Azure registry with CB26/CB28/CB30; new or refreshed mock pack; render by hand under the queue rule; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB27-01 | done | Research 23 Dec: AZ-305 study guide (skills measured as of 17 Apr 2026), exam and certification pages; four domains 25–30/20–25/15–20/30–35%, pass 700, prerequisite AZ-104; current-state notes on retirements and renames; transcribed to wm-content `generator/inputs/exam-guides/` and `research/` | Planning | Claude |
| CB27-02 | done | Plan (BLUEPRINT v64): 15 sections, 70 lessons (6 reused, 6 new shared `az-arch.01–.06` registered in wm-content #55, 58 course-only), 9 labs, 15 quizzes; outline script `generator/inputs/outlines/microsoft-azure-architect-design.py` | Planning | Claude |
| CB27-03 | done | Live course check before any replace: Coming soon, ₹8,000, 15 sections, 51 old lessons (no videos, none shared), 8 quizzes; `course_learner_records` (run 51351660082): **317 enrolments (316 MANUAL, 1 FREE); 1 order PAID/FREE with ₹0 taken; lesson progress 1 row from 1 learner; quiz attempts 1 row from 1 learner**; no bookmarks, notes, ratings, posts or lab progress. Counts sent to the parent | Quality | Claude |
| CB27-03a | done | **Decision (owner, 23 Dec, via the parent): "Replace; tiny progress is fine."** Replace on the safe import path (backup first), clear the 1 lesson-progress row and the 1 quiz attempt, everyone keeps access, check enrolments still 317 (done in CB27-06). Standing rule: only stop if real money was paid or more than about 10 learners have progress (BLUEPRINT v68 Decisions agreed) | Decision | You |
| CB27-04 | done | Written 23 Dec: 64 new lessons, 15 quizzes, 9 lab guides (wm-content `claude/cb27-az-305`); validate 0 errors, `check` 0 problems. Write lessons (`lesson.md`, `video.json`), quizzes and lab guides in the session (one subagent at a time), saved through `tools/ingest_answers.py`: 28 new lessons, 15 quizzes, 12 labs (wm-content #58) | Content | Claude |
| CB27-05 | done (wm-content #63) | Validate 0 errors, `check` 0 problems, unit tests OK; two independent reviews (sections 1–7: 20 findings; 8–15: 22), all fixed | Quality | Claude |
| CB27-06 | done (wm-content #63; #345, #357) | Imported Coming soon (run 51395499246); replace with clear_progress: dry run 51483510201, import 51483694061 (backup `course-backups/microsoft-azure-architect-design-20261224T013542Z-eaccd2a9e391.json`; 51 old lessons, 8 quizzes, 15 sections removed; 1 progress row and 1 quiz attempt cleared); enrolments still 317 (run 51483838209) | Content | Claude |
| CB27-07 | done (renderer #109) | 64 jobs, all `course_title: ""`, slug last in `jobs/order.txt`; claimed (run 51399378970); rendered by daily runs 51412997892 (61) and 51425412619 (3), all succeeded; 70/70 lessons with video | Content | Claude |
| CB27-08 | done (this PR) | 6 reused `core-exam` videos rendered 23 Dec after the re-render cutoff; opening and end stills show no course name; narration has no course or exam names (report) | Quality | Claude |
| CB27-09 | done (#346) | AZ-305 pack (2 × 50; 14/11/9/16), accuracy review 15 findings fixed, 116 links checked; `import_mock_tests` run 51403163116; linked from the course page | Content | Claude |
| CB27-10 | done (this PR) | Live checks desktop 1440 and iPhone 13 (course page, free-preview lesson and lab, pack card): no horizontal scroll, 0 console errors; report `testing/cb27-azure-az-305.md`; CHANGELOG | Quality | Claude |
| CB27-11 | done (runs 51483967425, 51484092182) | Published at ₹149 (large, 70 lessons): https://webmagicinformatica.com/courses/microsoft-azure-architect-design | Publishing | Claude |

## Course build: Google Cloud Generative AI Leader Exam Prep (owner, 23 Dec)

`google-cloud-generative-ai-leader-exam-prep`, row 19 of `curriculum-resume.md` ("existing, content replaced"), wave 5,
its own session (brief `briefs/cb20.md`; plan BLUEPRINT v54). **Written in the session, no API key** (owner, 22 Dec).
Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB20-00 | done | Decisions (owner, 22–23 Dec, brief): one session end to end; written in the session (at most 1 subagent at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared lessons (CB2, core-ai); mock-test pack; renders dispatched by hand under the queue rule; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB20-01 | done | Exam research: certification page, exam guide and study guide read 23 Dec: 4 sections ~30/35/20/15%, 90 min, 50–60 questions, US$99; 2026 renames (Agent Platform, Agent Studio, Agent Search, Gemini Notebook); transcribed to wm-content `generator/inputs/exam-guides/`, notes in `generator/inputs/research/`. Live course: Coming-soon shell, 0 sections, 0 enrolments; linked to certification `google-cloud-certified-generative-ai-leader`; no mock pack yet | Planning | Claude |
| CB20-02 | done (#304) | Plan (BLUEPRINT v54): 14 sections, 59 lessons (17 reused, 5 new shared `gcp-ai.06–.10`, 37 course-only), 10 browser and document labs, 14 quizzes; outline script `generator/inputs/outlines/<slug>.py` | Planning | Claude |
| CB20-03 | done (wm-content #42) | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in-session against the generator's dry-run prompts; `tools/ingest_answers.py`. 42 lessons, 14 quizzes, 10 labs, one subagent at a time | Content | Claude |
| CB20-04 | done (wm-content #42) | Validate, `check`, two independent reviews (split by sections); fix every finding. Validate 0/0, check 0, unit tests OK; review 1 (sections 1–7) found 9, review 2 (8–14) found 9 (Agent Identity vs service accounts, repeated narration, empty scenes, quiz giveaways), all fixed | Quality | Claude |
| CB20-05 | done (wm-content #42) | Import (dry run on the PR, then merge): Coming soon; the shell had no learner records, nothing replaced. Live: 14 sections, 59 lessons, 10 labs, 14 quizzes | Content | Claude |
| CB20-06 | done (#333) | Renderer sync (English only, `course_title: ""`), renderer PR merged, `jobs/order.txt`, `claim_video_lessons`, `daily` runs dispatched by hand. Renderer #102 merged (42 jobs, all `course_title: ""`; slug in `order.txt`); 42 lessons claimed (run 51341282201); daily run 51341782893 rendered all 42; all 59 lessons have video (re-claim 51357236589: 0) | Content | Claude |
| CB20-07 | done (#333) | Every video names no course (P10-41/42): all 17 reused videos were published after the re-render cutoff; 15 of their jobs have `course_title: ""`, and `gcp-ai.01/.02` keep the CB2 title, which the renderer never draws; narration and scenes name no course; opening and end stills of all 17 checked (`testing/cb20-gcp-genai-leader.md`) | Quality | Claude |
| CB20-08 | done (#318) | Mock-test pack: two 50-question practice exams by domain weight (15/17/10/8), written in-session (wm-content #44); independent accuracy review found 6 problems (near-duplicates, recycled keys, a misdefined distractor), all fixed; site validator OK; `import_mock_tests` run 51346267086 imported 2 × 50, filled the certification facts and linked the course | Content | Claude |
| CB20-09 | done (#333) | Live checks desktop 1440 and iPhone 13, before and after publishing (course page, lesson 01, lab 01-1, a paid lesson, the pack page): no horizontal scroll, 0 console errors; report `testing/cb20-gcp-genai-leader.md`; CHANGELOG. Found and fixed "4 hr 60 min" on the course page (`formatDuration` rounding) | Quality | Claude |
| CB20-10 | done (#333) | Published at ₹149 (59 lessons, large band): `set_course_price_and_publish` dry run 51357757507, `--apply` 51358119976 ("saved; 1 launch announcement(s) sent"); lesson 01 and lab 01-1 are free previews | Publishing | Claude |

## Course build: Azure AI Fundamentals (AI-901) Exam Prep (owner, 23 Dec)

`azure-ai-fundamentals-ai-901-exam-prep`, row 17 of `curriculum-resume.md` ("existing, content replaced"), wave 4, its
own session (brief `briefs/cb18.md`). **Written in the session, no API key** (owner, 22 Dec). Content lives in
`wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB18-00 | done | Decisions (owner, 22–23 Dec, from the parent session): written in the Claude Code session (at most 2 subagents at a time), no API key, no paid Curriculum or `mock` run; English only; reuse shared lessons; mock-test pack; renders dispatched by hand; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB18-01 | done | Exam research: AI-901 study guide (skills measured as of 15 Apr 2026), exam and certification pages, the official AI-901 lab exercises and Foundry docs read 23 Dec; transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB18-02 | done | Plan (BLUEPRINT v52): 11 sections, 57 lessons (18 reused, 16 new shared `az-ai.01–16`, 23 course-only), 13 labs (Foundry portal and Python in Cloud Shell), 11 quizzes; outline script `generator/inputs/outlines/<slug>.py`. Live course: Coming-soon shell with no lessons | Planning | Claude |
| CB18-03 | done (wm-content #33) | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in-session against the generator's dry-run prompts; `tools/ingest_answers.py` | Content | Claude |
| CB18-04 | done (wm-content #33) | Validate, `check`, two independent reviews (split by sections); fix every finding: validate 0/0, check 0, review 1 found 9 and review 2 found 7, all fixed | Quality | Claude |
| CB18-05 | done (wm-content #33) | Import (dry run on the PR, then merge): Coming soon; check the live shell for learner records first | Content | Claude |
| CB18-06 | done (renderer #96, run 51305812887) | Renderer sync (English only), merge the renderer PR, `jobs/order.txt`, `claim_video_lessons`, daily renders dispatched by hand until every lesson has its video | Content | Claude |
| CB18-07 | done (#313) | Every video names no course (P10-41/42): reused lessons' jobs checked for `course_title`, opening and end stills of reused videos | Quality | Claude |
| CB18-08 | done (#285) | Mock-test pack AI-901: rewrite the live pack `azure-ai-fundamentals-ai-901` (2 × 45, written before the 15 Apr 2026 skills) in place by position, by the current domain weights, in-session; independent accuracy review; course linked; `import_mock_tests` | Content | Claude |
| CB18-09 | done (#313) | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab, the pack page; no horizontal scroll, no console errors); report `testing/cb18-azure-ai-901.md`; CHANGELOG | Quality | Claude |
| CB18-10 | done (₹149, #313) | Price by size and publish (`set_course_price_and_publish`, dry run then `--apply`) once every lesson has its video | Publishing | Claude |

## Course build: AWS Certified Solutions Architect – Associate (SAA-C03) Exam Prep (owner, 23 Dec)

`aws-certified-solutions-architect-associate`, row 22 of `curriculum-resume.md` ("existing, content replaced"), wave
5, its own session (brief `docs/briefs/cb21.md`; plan BLUEPRINT v57). Written in the session, no API key. Content lives
in `wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB21-00 | done | Decisions (owner, 23 Dec, brief): one session end to end; written in the session (no API key, no paid Curriculum run); English only; reuse shared lessons and share AWS fundamentals with CB22/CB23; refresh the existing SAA-C03 mock pack in place; render by hand; publish by size once every lesson has its video (77 lessons: ₹149) | Decision | You |
| CB21-01 | done | Research 23 Dec: official SAA-C03 guide v1.1 (29 Oct 2026) and certification page: 65 q (50 scored), 130 min, pass 720, US$150, domains 30/26/24/20%; transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB21-02 | done | Plan (BLUEPRINT v57): 15 sections, 77 lessons (15 reused, 34 new shared AWS lessons registered for CB22/CB23 in wm-content #39, 28 course-only), 13 labs, 15 quizzes; outline script `generator/inputs/outlines/aws-certified-solutions-architect-associate.py` (wm-content branch `claude/cb21-saa-c03`) | Planning | Claude |
| CB21-03 | done | Live course check before any replace: Coming soon, ₹3,000, 35 sections, 191 old lessons (no videos, none shared), 10 quizzes; `course_learner_records` (#302, run 51326778161): **507 enrolments, all MANUAL/ACTIVE; 0 orders; lesson progress 6 rows from 1 learner**; no bookmarks, notes, ratings, posts or quiz attempts. Counts sent to the parent | Quality | Claude |
| CB21-03a | done | **Decision (owner, 23 Dec, via the parent): "Replace, keep their access".** The old 191 lessons are replaced by the new course; the 507 enrolled learners keep access to the new version at no charge; old lesson progress may be lost. Safe path: wm-content Import with `replace` + `clear_progress` (backup to Blob first), dry run before apply; no enrolment removed or downgraded (count checked before and after) | Decision | You |
| CB21-04 | done (wm-content #47) | Write lessons (`lesson.md`, `video.json`), quizzes and lab guides in the session (one subagent at a time), saved through `tools/ingest_answers.py`: 28 new lessons, 15 quizzes, 12 labs (wm-content #58) | Content | Claude |
| CB21-05 | done (wm-content #47) | Validate, `check`, two independent reviews (split by sections); fix every finding (review 1: 17 of 18 fixed, one unconfirmed claim dropped; review 2: 19 of 19) | Quality | Claude |
| CB21-06 | done (wm-content #47; replace run 51349306149, enrolments still 507) | Import (dry run on the PR, then merge): course stays Coming soon; then the manual Import with `replace` + `clear_progress` (dry run, then apply) per CB21-03a; enrolments still 507 afterwards | Content | Claude |
| CB21-07 | done (renderer #105; daily run 51356884000; 77/77 with video) | Renderer sync (English only, `course_title: ""`), merge the renderer PR, `jobs/order.txt`, `claim_video_lessons`, `daily` runs dispatched by hand until every lesson has its video; reused lessons' jobs and stills checked (P10-41/42) | Content | Claude |
| CB21-08 | done (#323; import run after merge; exam facts filled on the certification page) | Mock pack SAA-C03 refreshed in place against guide 1.1 (3 × 65 by domain weight), independent accuracy review (12 fixes, no wrong keys), `import_mock_tests`, course linked | Content | Claude |
| CB21-09 | done (this PR) | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab, the pack; no horizontal scroll, no console errors); report `testing/cb21-aws-saa-c03.md`; CHANGELOG | Quality | Claude |
| CB21-10 | done (run 51391644657, ₹149, published) | Price ₹149 and publish (`set_course_price_and_publish`, dry run then `--apply`) | Publishing | Claude |

## Course build: AWS Certified Generative AI Developer - Professional (AIP-C01) Exam Prep (owner, 23 Dec)

`aws-generative-ai-developer-professional-exam-prep`, row 16 of `curriculum-resume.md` ("existing, content replaced"), written in this Claude session (owner: no API key) (plan: BLUEPRINT v51). Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test pack. Its own session (CB17, brief `docs/briefs/cb17.md`).

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB17-00 | done | Decisions (owner, 22-23 Dec, from the parent session): one session builds it end to end; **written in the session with subagents, no Anthropic API key**; English only; reuse shared lessons (shared Bedrock lessons coordinated with CB16); mock-test pack; render by hand as soon as jobs are in; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB17-01 | done | Exam research: official AIP-C01 guide and certification page read 23 Dec: 5 domains 31/26/20/12/11%, 75 questions (65 scored), 180 minutes (out of beta), pass 750/1000, US$300; transcribed to wm-content `generator/inputs/exam-guides/`; current Bedrock and AgentCore facts checked | Planning | Claude |
| CB17-02 | done | Plan (BLUEPRINT v51): 16 sections, 87 lessons (19 reused, 10 new shared `aws-ai.10-.19` agreed with CB16, 58 course-only), 15 labs in the learner's own AWS account with cost notes and clean-up, 16 quizzes; outline script `generator/inputs/outlines/<slug>.py`; live course is a Coming-soon shell; certification exists (pack fills it) | Planning | Claude |
| CB17-03 | done | Write lessons (notes + English script), quizzes and lab guides in the session (subagents, 2 at a time), saved through `tools/ingest_answers.py` (renderer `validate-jobs --strict`, style, quiz and lab checks). Done in wm-content #36 | Content | Claude |
| CB17-04 | done | Validate, `check`, two independent reviews (split by sections); fix every finding. Done in wm-content #36 | Quality | Claude |
| CB17-05 | done | Import (dry run on the PR, then merge): Coming soon; replace the old shell's sections only if it has no learner records. Done in wm-content #36; shell had no sections, nothing replaced | Content | Claude |
| CB17-06 | done | Renderer sync (English only, `course_title: ""`), merge the renderer PR, `jobs/order.txt`, `claim_video_lessons`, dispatch daily renders by hand until every lesson has its video. Done in renderer #98/#100/#101; daily run 51333447520 published all 68 new lessons (87/87 with video) | Content | Claude |
| CB17-07 | done | Every video names no course (P10-41/42): reused lessons' jobs `course_title: ""`; opening and end stills of reused lessons checked. Done in renderer #101 | Quality | Claude |
| CB17-08 | done | Mock-test pack AIP-C01: two 75-question practice exams by domain weight, written in the session, independent accuracy review, certification created or filled, course linked, `import_mock_tests`. Done in wm-content #38, wm-lms #289 | Content | Claude |
| CB17-09 | done | Live checks desktop 1440 + iPhone 13 (course page, a lesson, a lab, mock pack; no horizontal scroll, no console errors); report `testing/cb17-aws-aip-c01.md`; CHANGELOG. Done in wm-lms #322 | Quality | Claude |
| CB17-10 | done | Price by size and publish (`set_course_price_and_publish`, dry run then `--apply`), authorised by the owner once every lesson has its video. Published 23 Dec at ₹149 (runs 51343900977 dry, 51345020867 applied) | Publishing | Claude |

## Course build: LLMOps: Running AI in Production (owner, 23 Dec)

`llmops-running-ai-in-production`, row 12 of `curriculum-resume.md` (existing Coming-soon shell, content replaced),
wave 4, its own session (brief `docs/briefs/cb14.md`; plan BLUEPRINT v50). Written in the session, no API key. Not
an exam course: no mock-test pack. Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB14-00 | done | Decisions (owner, 23 Dec, brief): one session end to end; written in the session (no API key, no paid Curriculum run); English only; reuse shared lessons; render by hand; publish by size once every lesson has its video (46 lessons: ₹129) | Decision | You |
| CB14-01 | done | Research 23 Dec: OTel GenAI conventions (Development, own repo), LiteLLM 2026 compromises, Promptfoo and Langfuse acquisitions, EU AI Act Digital Omnibus dates, OWASP LLM 2026 and Agentic Top 10, Inference Gateway, llm-d, KServe; live course: Coming-soon shell with no sections | Planning | Claude |
| CB14-02 | done | Plan (BLUEPRINT v50): 10 sections, 46 lessons (11 reused, 35 course-only), 13 Codespace labs on small open models in Ollama (no API key), 10 quizzes; outline script `generator/inputs/outlines/llmops-running-ai-in-production.py` (wm-content branch `claude/cb14-llmops`); dry run 58 items (about US$13.68 with the API; not used) | Planning | Claude |
| CB14-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides (each run end to end against a real Ollama) and quizzes in the generator's formats with subagents (2 at a time), saved through `tools/ingest_answers.py`. 35 lessons, 10 quizzes, 13 labs; 11 labs run end to end on a real Ollama, the kind lab checked statically (kind can't start in the sandbox: cgroup v1) | Content | Claude |
| CB14-04 | done | Validate, `check`, two independent reviews (sections 1–5, 6–10); fix every finding. Validate 0/0, `check` 0, unit tests OK; fixed lesson/lab mismatches, actions moved to v6 (Node 24), YAML quoting in eval files, fallback answers no longer cached, blocker rule in the capstone, quiz giveaways (wm-content #35) | Quality | Claude |
| CB14-05 | done | Import (dry run on the PR, then merge): Coming soon. wm-content #35, import run 51284680888: 10 sections, 35 new lessons, 11 shared, 13 labs, 10 quizzes (100 questions); nothing replaced | Content | Claude |
| CB14-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, `daily` runs dispatched by hand until every lesson has its video; reused lessons' jobs checked for `course_title` (P10-41/42). Renderer #97 merged (35 jobs, all `course_title: ""`, slug added to `order.txt`); 35 lessons claimed (run 51285853859). Reused: 9 jobs `""`; `core-ai-risk.04` and `core-cicd.05` still carry a title, which the renderer never draws (`src/job.js`), and both videos were rendered 22 Dec after the P10-43 cutoff. Rendered by `daily` runs 51305812887 and 51333447520; `claim_video_lessons` then claimed 0 (run 51347581536): all 46 lessons have video | Content | Claude |
| CB14-07 | done | Live checks desktop 1440 and iPhone 13 (course page; no horizontal scroll, 0 console errors), stills of the 11 reused videos (no course name), report `testing/cb14-llmops.md`, CHANGELOG | Quality | Claude |
| CB14-08 | done | Price ₹129 and publish (`set_course_price_and_publish`, dry run then `--apply`). Dry run 51348103230; `--apply` run 51431617314, started by the parent session: ₹129, PUBLISHED, 1 launch announcement. Live check desktop and iPhone 13: course, a lesson and a lab load, no horizontal scroll, 0 console errors | Publishing | Claude |

## Course covers: house-style cover for every course (owner, 23 Dec)

Owner (23 Dec): "also update course image and share image with icon used for tools", then "check old course image".
Many courses from the recent build waves had no cover, so the catalog showed a plain gradient. Every course gets the
house-style cover (`docs/design/course-images/render.js`: navy grid, glowing centre tile with the main product mark,
glass cards, white tiles with the tools the course teaches). The share image is generated from the cover.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CI-01 | done | `set_course_images --missing` (read-only list of courses without a cover, with tools and sections); `set_course_images` skips courses that already have a cover unless `--replace`. #354 (shipped in #355). `--missing` live (run 51483447340): 27 without a cover, no drafts | Admin script | Claude |
| CI-02 | done | 26 covers with `render.js` (Simple Icons marks; AWS service marks from Simple Icons 13; generic glyphs for Azure), each looked at; independent review, 8 fixes applied. KCNA/CKA/CKAD/CKS/Zero to Pro kept the covers from their own sessions. #355; AIOps cover (the 27th) in this PR | Design | Claude |
| CI-03 | done | `set_course_images` for the 26 (run 51483529383: 26 set, 0 skipped) and AIOps (run 51485266096, after #380); `--missing` afterwards (run 51485311343): 0 courses without a cover | Publishing | Claude |
| CI-04 | done | Live checks desktop 1440 and iPhone 13 (catalog, 4 course pages, 3 share images; no horizontal scroll, 0 console errors, 0 broken images); report `testing/ci-course-covers.md`; CHANGELOG | Quality | Claude |
| CI-05 | done | HANDOFF "Cover" bullet, `docs/briefs/README.md` standing brief line, tracker rule: "make the cover with render.js and run set_course_images before publishing" (#355) | Docs | Claude |

## Course build: Working With Customers: The Forward Deployed Engineer's Playbook (owner, 23 Dec)

`working-with-customers-fde-playbook`, row 13 of `curriculum-resume.md` (existing Coming-soon shell, content
replaced), wave 4, its own session (brief `docs/briefs/cb15.md`; plan BLUEPRINT v49). Written in the session, no API
key. Not an exam course: no mock-test pack. Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB15-00 | done | Decisions (owner, 23 Dec, brief): one session end to end; written in the session (no API key, no paid Curriculum run); English only; reuse shared lessons; labs are realistic document exercises, not cloud labs; render by hand; publish by size once every lesson has its video (44 lessons: ₹129). Answers the FDE review's D1 (build it) and D3 option A (integrations and SQL inside this course) | Decision | You |
| CB15-01 | done | Research: the FDE review's 25 job ads and explainers; data-protection state (DPDP Rules Nov 2025, phased); live course checked 23 Dec: Coming-soon shell, 0 sections, 0 enrolments | Planning | Claude |
| CB15-02 | done | Plan (BLUEPRINT v49): 10 sections, 44 lessons (12 reused, 32 course-only), 15 document labs on one fictional engagement (SQL lab on a synthetic SQLite database), capstone, 10 quizzes; outline script `generator/inputs/outlines/working-with-customers-fde-playbook.py` (wm-content branch `claude/cb15-fde-playbook`); free dry run: 57 items (about US$13 with the API; not used) | Planning | Claude |
| CB15-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in the generator's formats with subagents (2 at a time), saved through `tools/ingest_answers.py`: 32 lessons, 15 labs (the SQL lab's script and queries run, model answer matches), 10 quizzes (100 questions). wm-content #34 | Content | Claude |
| CB15-04 | done | Validate 0/0, `check` 0, unit tests pass; two independent reviews (sections 1–5, 6–10): no invented facts; every finding fixed (redaction step in the data flow, draft-only tool needs no approval, lab model-answer scoring, readout and business-case scope, dates, quiz option lengths, wording). wm-content #34 | Quality | Claude |
| CB15-05 | done | Import (dry run on the PR, then merge): Coming soon. wm-content #34: 32 lessons new, 12 shared, 15 labs, 10 quizzes, 100 questions, 10 sections; live catalogue shows 44 lessons, still Coming soon | Content | Claude |
| CB15-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, `daily` runs dispatched by hand until every lesson has its video; reused lessons' jobs checked for `course_title` (P10-41/42). Renderer #95, 32 claimed, 44 of 44 videos | Content | Claude |
| CB15-07 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab; no horizontal scroll, no console errors), stills of reused videos, report `testing/cb15-fde-playbook.md`, CHANGELOG | Quality | Claude |
| CB15-08 | done | Price ₹129 and publish (`set_course_price_and_publish`, dry run then `--apply`); live, launch email sent | Publishing | Claude |

## Course build: Linux Foundation Certified System Administrator (LFCS) Exam Prep (owner, 22 Dec)

`lfcs-exam-prep`, row 2 of `curriculum-resume.md` (new course), written with the Claude API (plan: BLUEPRINT
"Course build: LFCS"), its own session, end to end to published (owner, 22 Dec). Content lives in `wm-content`; this
repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB4-00 | done | Decisions (owner, 22 Dec, from the parent session): **written in Claude sessions, no API key** (owner changed it on 22 Dec: "use Claude Code usage"); English only; reuse library lessons; mock-test pack; renders dispatched by hand; publish once every lesson has its video at ₹99/129/149 by size | Decision | You |
| CB4-01 | done | Exam research: official LFCS page and LF docs read 22 Dec: 5 domains Operations Deployment 25%, Networking 25%, Storage 20%, Essential Commands 20%, Users and Groups 10%; 17–20 performance-based tasks, 2 hours, pass 67%, US$445 with one retake, 2-year validity, distribution-independent; man pages and /usr/share docs allowed; transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB4-02 | done | Plan (BLUEPRINT v44): 12 sections, 66 lessons (21 reused Linux and exam lessons, 45 new), 25 hands-on labs on two local Ubuntu VMs (Multipass) plus a Rocky Linux VM for SELinux, 12 quizzes; outline script `generator/inputs/outlines/lfcs-exam-prep.py`. The course doesn't exist on the site yet, so nothing is replaced | Planning | Claude |
| CB4-03 | done | Write the 82 items (45 lessons with English video scripts, 25 lab guides, 12 quizzes) with parallel writer agents answering the generator's own prompts (the free dry run's prompts; it estimated US$9.42 had the API been used); answers pass the generator's checks and save code (renderer `validate-jobs`, style, quiz and lab checks) | Content | Claude |
| CB4-04 | done | Validate, `check`, two independent reviews (sections 1–6 and 7–12); every finding fixed | Quality | Claude |
| CB4-05 | done | Import (dry run on the PR, then merge): Coming soon. wm-content #27 merged 23 Dec; import created 12 sections, 45 new lessons, 21 shared, 25 labs, 12 quizzes (120 questions) | Content | Claude |
| CB4-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, daily renders dispatched by hand until every lesson has its video. Renderer #91; claimed 45; daily run 51290566722 published all 45 (23 Dec); the 21 reused were re-rendered after the cutoff. #298 | Content | Claude |
| CB4-07 | done | Every video names this course or no course (P10-41/42): reused lessons' jobs and videos checked (stills), re-rendered where needed. 21 reused jobs checked: `course_title` is never drawn (renderer `job.js`), no course name in narration or scenes, and the title and end stills of all 21 show none (`testing/screenshots/cb4-reused-stills-*.jpg`). `rerender_video_lessons` claimed them (`--course linux-for-beginners`: 38, `--course lfcs-exam-prep`: 21) | Quality | Claude |
| CB4-08 | done | Mock-test pack LFCS: two practice exams by domain weight (80 scenario questions on the exam's tasks), written in-session in the `mock` stage's part format and assembled with its own `assemble`/`check_links` (no API key), independent accuracy review, certification facts, course linked, `import_mock_tests`. #274; `import_mock_tests` created the certification `linux-foundation-lfcs`, the pack (2 × 40) and linked the course | Content | Claude |
| CB4-09 | done | Live checks on desktop 1440 and iPhone 13 (course page, a lesson, a lab, the pack page; no horizontal scroll, no console errors); report `testing/cb4-lfcs.md`. All pass after publishing (free-preview lesson with video, lab, course, certification). #298 | Quality | Claude |
| CB4-10 | done | Price (₹149 if over ~50 lessons) and publish with `set_course_price_and_publish` (dry run, then `--apply`), after every lesson has its video and CB4-07 passes. Published 23 Dec at ₹149 (run 51306195587), launch email and push sent once; free previews lesson 1 and lab 1. #298 | Publishing | Claude |
| CB4-11 | done | Course cover in the house style (`docs/design/course-images/render.js`, Linux mark with Ubuntu, Rocky Linux, Bash and Podman tiles) and `set_course_images lfcs-exam-prep`. #276; cover live | Content | Claude |
## Course build: HashiCorp Vault Associate Exam Prep (owner, 22 Dec)

`hashicorp-vault-associate-exam-prep`, row 8 of `curriculum-resume.md` (new course), written in Claude sessions
(owner: no API keys) (plan: BLUEPRINT v43). Content lives in `wm-content`; this repo gets docs, the tracker and the
mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB10-00 | done | Decisions (owner, 22 Dec, from the parent session): one session builds it end to end; **written in the session with subagents, no Anthropic API** (no paid run was started); English only; reuse shared lessons; mock-test pack; renders dispatched by hand; publish at ₹99–149 by size once every lesson has its video | Decision | You |
| CB10-01 | done | Exam research: official Vault Associate (003) content list, learning path, sample questions and certification pages read 22 Dec (9 objectives, no published weights or question count; 1 hour; true/false, multiple choice and multiple answer; Vault 1.19; US$70.50; online proctored; valid 2 years); transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB10-02 | done | Plan (BLUEPRINT v43): 11 sections, 60 lessons (9 reused: `core-exam.01/.02/.04/.06/.07/.08`, `core-security.03/.04/.06`; 51 course-only, no new shared lessons), 20 free labs on a Vault dev server in Docker (own computer or Codespace), 11 quizzes; outline script `generator/inputs/outlines/<slug>.py`; generator dry run 82 items (the API would have cost ≈US$19.64) | Planning | Claude |
| CB10-03 | done | Write the course with subagents in the generator's formats (notes, English video scripts, labs, quizzes): answers to the dry-run prompts, saved through the generator's own checks. All 82 items saved; wm-content PR #30 | Content | Claude |
| CB10-04 | done | Validate, `check`, two independent reviews (split by sections); fix every finding. validate 0 errors, `check` 0 problems, unit tests pass; reviewers ran all 20 labs on Vault 2.2.3 in Docker and checked UI names on 2.2.3 and 1.19; about 40 findings fixed (wm-content PR #30) | Quality | Claude |
| CB10-05 | done | Import (dry run on the PR, then merge): Coming soon. Imported 23 Dec as Coming soon (wm-content #30): 51 new lessons, 9 shared, 20 labs, 11 quizzes, 110 questions | Content | Claude |
| CB10-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, renders dispatched by hand until every lesson has its video; reused lessons' `course_title` checked (P10-41/42). Renderer sync merged (renderer #91, 51 jobs); `claim_video_lessons` claimed 51 lessons; `daily` dispatched by hand under the queue rule. P10-41: core-security.04 done by renderer #88, core-security.06 by renderer #92 (CB12). All 51 rendered and attached by daily run 51297807030 (23 Dec 11:30 UTC); 60/60 lessons have video, every job's `course_title` is `""` (wm-lms #305). | Content | Claude |
| CB10-07 | done | Mock-test pack Vault Associate (003): two 54-question practice exams, 6 per objective (no published weights), written in the session, independent accuracy review (done: no wrong keys; 1 false fact, 2 ambiguous items, 6 duplicates and 6 weak distractors fixed; all 62 references load), pack copied to `backend/app/scripts/data/mock_tests/`, certification `hashicorp-vault-associate` created, `link_courses`, `import_mock_tests` Imported 23 Dec: Practice Exam 1 and 2, 54 questions each; course linked to `hashicorp-vault-associate` (wm-lms #269). | Content | Claude |
| CB10-08 | done | Live checks on desktop and iPhone 13, test report `testing/cb10-vault-associate.md`, CHANGELOG. Course, free-preview lesson and lab, and a locked lesson: no horizontal scroll, 0 console errors (wm-lms #305). | Quality | Claude |
| CB10-09 | done | Price by size (60 lessons: ₹149) and publish (`set_course_price_and_publish`, dry run then `--apply`). Dry run 51321763848, `--apply` 51322667511: published at ₹149, 1 launch announcement sent (wm-lms #305). | Publishing | Claude |

## Course build: AI Automation With n8n (No Code) (owner, 22 Dec)

`ai-automation-with-n8n`, row 10 of `curriculum-resume.md` (existing Coming-soon shell, content replaced), written in
Claude sessions (owner: no API keys) (plan: BLUEPRINT v42). Content lives in `wm-content`; this repo gets docs and
the tracker. Not an exam course: no mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB12-00 | done | Decisions (owner, 22 Dec, from the parent session): one session builds it end to end; **written in the session with subagents, no Anthropic API** (no paid run was started); English only; reuse shared lessons; renders dispatched by hand; publish by size once every lesson has its video (47 lessons: ₹129) | Decision | You |
| CB12-01 | done | Research: n8n docs read 22 Dec (n8n 3.x: Docker-only self-hosting, removed legacy nodes, autosave + Publish, Agents in Preview, Guardrails, human review for tools, MCP, evaluations, data tables; Cloud trial 14 days); live course is a Coming-soon shell with 0 sections and 0 enrolments | Planning | Claude |
| CB12-02 | done | Plan (BLUEPRINT v42): 10 sections, 47 lessons (13 reused `core-ai`, `core-ai-risk`, `core-security.06`; 34 course-only), 22 short labs in the learner's own n8n (Docker or Cloud trial), 10 quizzes; outline script `generator/inputs/outlines/ai-automation-with-n8n.py` | Planning | Claude |
| CB12-03 | done | Write the course with one subagent per section in the generator's formats (notes, English video scripts, labs, quizzes), each item saved through the generator's own checks. wm-content #21 | Content | Claude |
| CB12-04 | done | Validate, `check`, two independent reviews (sections 1–5, 6–10); fix every finding. Validate 0/0, check 0; every finding fixed (wm-content #21) | Quality | Claude |
| CB12-05 | done | Import (dry run on the PR, then merge): Coming soon. wm-content #21: 34 lessons new, 13 shared, 22 labs, 10 quizzes, 100 questions | Content | Claude |
| CB12-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, renders dispatched by hand until every lesson has its video; reused lessons' `course_title` checked (P10-41/42). Renderer #90 merged (34 jobs), 34 claimed; `core-security.06` links the DevSecOps job: `""` in renderer #92; no re-render needed (all 13 reused videos re-made after the P10-41 cutoff, renderer never draws `course_title`). All 34 videos published (runs 51279729509, 51287397446); `claim_video_lessons` now claims 0 | Content | Claude |
| CB12-07 | done | Live checks on desktop and iPhone 13, test report `testing/cb12-ai-automation-n8n.md`, CHANGELOG. No horizontal scroll, no console errors; PR #292 | Quality | Claude |
| CB12-08 | done | Price ₹129 and publish (`set_course_price_and_publish`, dry run then `--apply`). Published 23 Dec (run 51298393064), launch announcement sent; PR #292 | Publishing | Claude |
## Course build: AWS Certified Security – Specialty (SCS-C03) (owner, 22 Dec)

`aws-certified-security-specialty-exam-prep`, row 3 of `curriculum-resume.md` ("new course"), written in Claude sessions (owner: no API keys) (plan: BLUEPRINT v41). Content lives in `wm-content`; this repo gets
docs, the tracker and the mock-test pack. Its own session (CB5).

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB5-00 | done | Decisions (owner, 22 Dec, from the parent session): one session builds it end to end; **written in the session with subagents, no Anthropic API key** (owner, 22 Dec: "use claude code usage"); English only; reuse shared lessons; mock-test pack; render by hand as soon as jobs are in; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB5-01 | done | Exam research: official SCS-C03 guide (v1.0, 26 Mar 2026; SCS-C03 replaced SCS-C02 on 2 Dec 2025) and certification page read 22 Dec: 6 domains 16/14/18/20/18/14%, 65 questions (50 scored), 170 min, pass 750/1000, US$300; transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB5-02 | done | Plan (BLUEPRINT v41): 14 sections, 86 lessons (11 reused, 14 new shared `aws-iam.01-06`, `aws-ops.01-02`, `aws-security.01-04`, `aws-net.01`, `core-security.05`, 61 course-only), 22 labs in the learner's own AWS account with cost notes and clean-up, 14 quizzes; outline script `generator/inputs/outlines/<slug>.py`. The site has no course with this slug: a new course | Planning | Claude |
| CB5-03 | done | Write 75 lessons (notes + English script), 14 quizzes and 22 lab guides with 8 parallel writing agents, saved through the generator's own checks (renderer `validate-jobs --strict`, style, quiz and lab checks); 86 lessons, 22 labs (20 min max), 14 quizzes written in session; check 0 problems (wm-content 9c03a6f) | Content | Claude |
| CB5-04 | done | Validate, `check`, two independent reviews (split by sections); fix every finding; check 0 problems, validate 0 errors; reviews of sections 1–7 and 8–14 fixed every finding (wm-content #29) | Quality | Claude |
| CB5-05 | done | Import (dry run on the PR, then merge): Coming soon. Dry run on wm-content #29: would create, 75 new + 11 shared lessons, 22 labs, 14 quizzes; merged; import run 51247140924 `created` (Actions were blocked 02:05–04:20 UTC by billing, Y-41) | Content | Claude |
| CB5-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, dispatch daily renders by hand until every lesson has its video. Sync #89: 75 English jobs; claimed 75; all 75 published by 07:46 UTC (run 51270911287 and the next); Video report 51279427679: 86/86 with English video | Content | Claude |
| CB5-07 | done | Every video names this course or no course (P10-41): the course links the DevSecOps copies of core-security.04 and .10; renderer #88 set all 4 copies to `""`; all 11 reused jobs `""` and published after the 17:28Z cutoff; no course name in their narration or screen text | Quality | Claude |
| CB5-08 | done | Mock-test pack SCS-C03: two 65-question exams by domain weight (10/9/12/13/12/9), written in the session, independent accuracy review, certification created, course linked, `import_mock_tests`; reviewed (no wrong keys, 6 questions rewritten, answer-length balanced), 159 URLs checked; wm-lms #263; `import_mock_tests` run 51249207239: certification created and published, course linked, 2 × 65 questions | Content | Claude |
| CB5-09 | done | Live checks desktop 1440 + iPhone 13: course, lesson and lab (logged out: redirect to login), mock pack, certification; no horizontal scroll, 0 console errors; report `docs/testing/cb5-aws-security-specialty.md`; CHANGELOG | Quality | Claude |
| CB5-10 | done | Published at ₹149 (86 lessons): dry run 51280288325, `--apply` 51280513347 ("saved; 1 launch announcement sent"); live course page shows ₹149 and "Log in to enroll" | Content | Claude |
## Course build: Certified Argo Project Associate (CAPA) Exam Prep (owner, 22 Dec)

`capa-argo-exam-prep`, row 7 of `curriculum-resume.md` (new course), written in Claude sessions (owner: no API keys)
(plan: BLUEPRINT v40). Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB9-00 | done | Decisions (owner, 22 Dec, from the parent session): one session builds it end to end; **written in the session with subagents, no Anthropic API** (no paid run was started); English only; reuse shared lessons; mock-test pack; renders dispatched by hand; publish at ₹99–149 by size once every lesson has its video | Decision | You |
| CB9-01 | done | Exam research: CNCF CAPA curriculum and Linux Foundation page read 22 Dec (Argo Workflows 36%, Argo CD 34%, Argo Rollouts 18%, Argo Events 12%; multiple choice, 90 min, US$250 with one retake, valid 2 years; ~60 questions and ~75% as reported); transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB9-02 | done | Plan (BLUEPRINT v40): 11 sections, 54 lessons (6 reused `core-exam`, 22 new shared `gitops-argo.01-22`, 26 course-only), 17 free labs on a local kind cluster, 11 quizzes; outline script `generator/inputs/outlines/<slug>.py`; dry run 76 items (the API would have cost ≈US$18) | Planning | Claude |
| CB9-03 | done | Write the course with subagents in the generator's formats (notes, English video scripts, labs, quizzes), saved through the generator's own checks: 54 lessons, 17 labs, 11 quizzes (110 questions) (wm-content #25) | Content | Claude |
| CB9-04 | done | Validate, `check`, two independent reviews (split by sections); fix every finding. 23 Dec: validate 0 errors 0 warnings, `check` 0 problems, unit tests pass; review of sections 1–5 fixed 5 small points, review of sections 6–11 fixed 4 (wm-content #25) | Quality | Claude |
| CB9-05 | done | Import (dry run on the PR, then merge): Coming soon. 23 Dec: imported after Actions came back (wm-content #25): 48 new lessons, 6 shared `core-exam` lessons, 17 labs, 11 quizzes | Content | Claude |
| CB9-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, renders dispatched by hand until every lesson has its video; reused `core-exam` lessons' `course_title` checked (P10-41/42). 23 Dec: renderer #91 (48 jobs, all `course_title` ""), 48 claimed, rendered in daily runs 51290566722 and 51297807030; Video report: 54 of 54 lessons with English video | Content | Claude |
| CB9-07 | done | Mock-test pack CAPA: two 60-question practice exams by domain weight (22/20/11/7), written in the session, independent accuracy review, certification created, `link_courses`, `import_mock_tests`. 23 Dec: #265; `import_mock_tests` created the certification `argo-capa` (published), linked the course and created both exams | Content | Claude |
| CB9-08 | done | Live checks on desktop and iPhone 13, test report `testing/cb9-capa-argo.md`, CHANGELOG. 23 Dec: course, free-preview lesson (video plays) and lab, and certification pages: 200, no horizontal scroll, no console errors | Quality | Claude |
| CB9-09 | done | Price by size (54 lessons: ₹149) and publish (`set_course_price_and_publish`, dry run then `--apply`). 23 Dec: published at ₹149, launch announcement sent (run 51322828260) | Publishing | Claude |

## Course build: GitHub Administration (GH-100) Exam Prep (owner, 22 Dec)

`github-administration-gh-100-exam-prep`, row 6 of `curriculum-resume.md` (new course), written in Claude sessions
(owner: no API keys) (plan: BLUEPRINT v39). Content lives in `wm-content`; this repo gets docs, the tracker and the
mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB8-00 | done | Decisions (owner, 22 Dec, from the parent session): one session builds it end to end; **written in the session with subagents, no Anthropic API** ("use Claude Code usage"; no paid run was started); English only; reuse shared lessons; mock-test pack; renders dispatched by hand; publish at ₹99–149 by size once every lesson has its video | Decision | You |
| CB8-01 | done | Exam research: Microsoft Learn study guide for GH-100 "GitHub Enterprise Administrator" (skills measured as of July 2026, page of 30 Nov 2026) and the "GitHub Administration" certification page read 22 Dec: 5 domains, identities and access 15–20%, enterprise environment 10–15%, secure development and compliance 25–30%, Actions 20–25%, monitor and optimize 10–15%; 100 minutes, 700 to pass, English, no published question count; transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB8-02 | done | Plan (BLUEPRINT v39): 15 sections, 79 lessons (35 reused, 25 new shared `gh-admin.03-23` and `gh-actions.58-61`, 19 course-only), 21 labs in a free GitHub organization (Enterprise-only steps marked optional), 15 quizzes; outline script `generator/inputs/outlines/<slug>.py`; generator dry run 80 items (the API would have cost ≈US$18) | Planning | Claude |
| CB8-03 | done | Write the course with subagents in the generator's formats (notes, English video scripts, labs, quizzes): answers to the dry-run prompts saved through the generator's own checks and save code (wm-content #26) | Content | Claude |
| CB8-04 | done | Validate, `check`, two independent reviews (split by sections); fix every finding: validate 0/0 with the renderer, `check` 0 problems, unit tests OK; four section reviewers found and fixed 58 issues against docs.github.com (wm-content #26) | Quality | Claude |
| CB8-05 | done | Import (dry run on the PR, then merge): Coming soon. Dry run: would create, 44 new lessons, 35 shared, 21 labs, 15 quizzes; merged and imported 23 Dec (wm-content #26) | Content | Claude |
| CB8-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, renders dispatched by hand until every lesson has its video; reused lessons' `course_title` checked (P10-41/42): 44 jobs with no course name (renderer #89), 44 claimed, rendered in daily run 51270911287 (44/44); the 13 older reused videos re-rendered by P10-43; stills of all 35 reused lessons show no course name | Content | Claude |
| CB8-07 | done | Mock-test pack GH-100: 2 × 60 questions (domains 11/8/18/15/8), independent review (5 duplicates rewritten, 2 explanations fixed), certification GitHub Administration created and published, course linked, imported (#267); pass mark set to 70% (700/1000) in this report's PR | Content | Claude |
| CB8-08 | done | Live checks on desktop 1440 and iPhone 13 (course, a lesson and a lab redirect to login, mock pack, certification: no sideways scroll, 0 console errors), test report `testing/cb8-github-gh-100.md`, CHANGELOG | Quality | Claude |
| CB8-09 | done | Published at ₹149 (79 lessons): `set_course_price_and_publish` dry run 51281119222, `--apply` 51281206200 (launch announcement sent) | Publishing | Claude |
| CB8-10 | todo | Follow-up: the shared lesson `gh-security.22` (GH-500 and GH-100) video still says push protection bypass reviewers live on Global settings; the notes are fixed (wm-content #26). Re-render it with the next batch of shared-lesson fixes | Content | Claude |

## Course build: Cloud and DevOps Interview Prep (owner, 22 Dec)

`cloud-devops-interview-prep`, row 4 of `curriculum-resume.md` (new course), planned in BLUEPRINT v38 ("Course build:
Cloud and DevOps Interview Prep"). Content lives in `wm-content`; this repo gets docs and the tracker only.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB6-00 | done | Decisions (owner, 22 Dec, from the parent session): one session per course, end to end; English only; not an exam course (no mock-test pack); renders dispatched by hand; publish at ₹99/129/149 by size once every lesson has its video. **Change of plan (owner, 22 Dec): written in Claude sessions, not with the API key** (as CB1) | Decision | You |
| CB6-01 | done | Plan (BLUEPRINT): 10 sections, 45 lessons (3 reused, 7 new shared `core-career.01-07`, 35 course-only), 18 labs in the learner's own GitHub account (`career-kit`, profile README, Pages site, `devops-portfolio-app` in Codespaces), 10 quizzes; outline script `generator/inputs/outlines/cloud-devops-interview-prep.py`. Free dry run: 70 items (would have been about US$16 with the API; not run) | Planning | Claude |
| CB6-02 | done | Written in session by 7 parallel writing agents through the generator's own `check`/`save` code (no API): 42 lessons (notes + English script), 10 quizzes (100 questions), 18 lab guides; section 5-6 and 8 labs run end to end here with Docker (wm-content #23) | Content | Claude |
| CB6-03 | done | `validate.py --renderer` 0 errors 0 warnings, `check` 0 problems; two independent reviews (sections 1-4 + 7; 5, 6, 8-10): no factual errors or invented figures; fixed every finding (fresher resume order, quiz answer-length giveaways in 02-08, a required-check story learners never built, `dig` fallbacks, AWS-only internet gateway wording, Pages `header_pages`, nginx 1.28, small wording) (wm-content #23) | Quality | Claude |
| CB6-04 | done | Import: dry run on wm-content #23 (would create; 42 new + 3 shared lessons, 18 labs, 10 quizzes, 100 questions), merged; import run 51247886578 `created`, page shows Coming soon (Actions were blocked 02:05–04:20 UTC by billing, Y-41, cleared when the owner made the repos public) (#291) | Content | Claude |
| CB6-05 | done | Renderer sync (English only, `course_title` ""): renderer #91 (42 jobs); `claim_video_lessons` claimed 42; daily run 51287397446 rendered 42/42; Video report 51295086136: 45/45 lessons with English video (#291) | Content | Claude |
| CB6-06 | done | Every video names this course or no course (P10-41): reused `gh-platform.11` job set to `""` (renderer #85, #87), `rerender_video_lessons --apply`, re-rendered in daily run 51257073260; `core-exam.08` and `core-ai-risk.07` already `""` (#291) | Quality | Claude |
| CB6-07 | done | Live checks desktop 1440 + iPhone 13, logged out: course page, a lesson and a lab (both go to Log in; no free previews ticked yet), no horizontal scroll, 0 console errors; report `testing/cb6-cloud-devops-interview-prep.md`, CHANGELOG (#291) | Quality | Claude |
| CB6-08 | done | Price ₹129 (45 lessons, medium) and published: `set_course_price_and_publish` dry run 51295428991, `--apply` 51296080616 (saved, launch announcement sent) (#291) | Publishing | Claude |
## Course build: Prometheus Certified Associate (PCA) Exam Prep (owner, 22 Dec)

`prometheus-certified-associate-pca-exam-prep`, row 5 of `curriculum-resume.md` (new course), written in Claude
sessions (owner: no API keys) (plan: BLUEPRINT v37). Content lives in `wm-content`; this repo gets docs, the tracker
and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB7-00 | done | Decisions (owner, 22 Dec, from the parent session): one session builds it end to end; **written in the session with subagents, no Anthropic API** ("use Claude Code usage"; no paid run was started); English only; reuse shared lessons; mock-test pack; renders dispatched by hand; publish at ₹99–149 by size once every lesson has its video | Decision | You |
| CB7-01 | done | Exam research: official CNCF PCA curriculum and Linux Foundation pages read 22 Dec (5 domains: Observability Concepts 18%, Prometheus Fundamentals 20%, PromQL 28%, Instrumentation and Exporters 16%, Alerting & Dashboarding 18%; 60 multiple-choice questions, 90 min, 75% to pass, US$250 with one retake, valid 2 years; Prometheus 3.17 current); transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB7-02 | done | Plan (BLUEPRINT v37): 12 sections, 61 lessons (6 reused `core-exam`, 47 new shared `core-obs.01-08`, `obs-prometheus.01-37`, `obs-grafana.01-02`, 8 course-only), 10 free Docker Compose labs (Codespace or own computer), 12 quizzes; outline script `generator/inputs/outlines/<slug>.py`; generator dry run 77 items (the API would have cost ≈US$9.59) | Planning | Claude |
| CB7-03 | done | Write the course with subagents in the generator's formats (notes, English video scripts, labs, quizzes): answers to the dry-run prompts saved through the generator's own checks by `tools/ingest_answers.py` (wm-content #31) | Content | Claude |
| CB7-04 | done | Validate, `check`, two independent reviews (split by sections); fix every finding. All 10 labs also run end to end in Docker by a tester agent (six corrected) (wm-content #31) | Quality | Claude |
| CB7-05 | done | Import (dry run on the PR, then merge): Coming soon. Imported 23 Dec 04:27 UTC: 55 new lessons, 6 shared, 10 labs, 12 quizzes (wm-content #31) | Content | Claude |
| CB7-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, renders dispatched by hand until every lesson has its video; reused `core-exam` lessons' `course_title` checked (P10-41/42). Done 23 Dec: renderer sync PR #89 (55 jobs), 55 lessons claimed, all 55 videos published by hand-dispatched daily runs (the last at about 09:40 UTC). Found and reported the stale-state duplicate-render issue (fixed in renderer #93) | Content | Claude |
| CB7-07 | done | Mock-test pack PCA: two 60-question practice exams by domain weight (11/12/17/10/10), written in the session, independent accuracy review, certification created, `link_courses`, `import_mock_tests`. Done: wm-content #31 + wm-lms #270; `import_mock_tests` 23 Dec (PCA › Practice Exam 1 and 2, 60 questions each), certification page live | Content | Claude |
| CB7-08 | done | Live checks on desktop and iPhone 13, test report `testing/cb7-prometheus-pca.md`, CHANGELOG. Done: `docs/testing/cb7-prometheus-pca.md` | Quality | Claude |
| CB7-09 | done | Price by size (61 lessons: ₹149) and publish (`set_course_price_and_publish`, dry run then `--apply`). Done 23 Dec 09:45 UTC: ₹149, PUBLISHED, launch email and push sent; lesson 1 and lab 1 free previews | Publishing | Claude |

## Course build: Google Cloud Professional Cloud DevOps Engineer Exam Prep (owner, 22 Dec)

`google-cloud-professional-cloud-devops-engineer-exam-prep`, row 9 of `curriculum-resume.md` (new course), written
in Claude sessions (owner: no API keys) (plan: BLUEPRINT v45). Content lives in `wm-content`; this repo gets docs,
the tracker and the mock-test pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB11-00 | done | Decisions (owner, 22 Dec, from the parent session): one session builds it end to end; **written in the session with subagents, no Anthropic API** ("use Claude Code usage"); English only; reuse shared lessons; mock-test pack; renders dispatched by hand; publish at ₹99–149 by size once every lesson has its video | Decision | You |
| CB11-01 | done | Exam research: the guide was replaced on 23 Nov 2026; the new guide read 22 Dec (5 sections 18/30/18/22/12%, agent and AI topics added), certification facts (2 h, 50–60 questions, US$200, EN/JA); transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB11-02 | done | Plan (BLUEPRINT v45, #241): 14 sections, reused and new shared `gcp-*` lessons, ~18 labs in the learner's own project with clean-up, 14 quizzes; outline script `generator/inputs/outlines/<slug>.py` (63 lessons: 8 reused, 12 new shared, 43 course-only; 18 labs); no course or certification on the site yet | Planning | Claude |
| CB11-03 | done | Write the course with subagents (nine writers by sections) in the generator's formats (notes, English video scripts, labs, quizzes), checked by the generator's own checks offline. All 63 lessons, 18 labs and 14 quizzes saved; validate, renderer validate and `check` 0 errors (wm-content branch, PR to follow) | Content | Claude |
| CB11-04 | done | Validate, `check`, two independent reviews (split by sections); fix every finding. Reviews of sections 1–7 and 8–14 (with the whole lab chain) fixed about 25 findings; validate, renderer validate and `check` 0 errors (wm-content #28) | Quality | Claude |
| CB11-05 | done | Import (dry run on the PR, then merge): Coming soon. Imported 23 Dec (wm-content #28): 63 lessons (55 new, 8 shared), 18 labs, 14 quizzes | Content | Claude |
| CB11-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, renders dispatched by hand until every lesson has its video; reused lessons' `course_title` checked (P10-41/42). Renderer #91 (55 jobs); claimed 55; rendered in daily runs 51287397446 (32) and 51290566722 (23); reused videos all after the cutoff, `course_title` not drawn, no re-render; `claim_video_lessons` then claims 0 (#295) | Content | Claude |
| CB11-07 | done | Mock-test pack: two 50-question practice exams by section weight (9/15/9/11/6), written in the session, independent accuracy review, `link_courses`, `import_mock_tests`. Pack written and reviewed (5 questions rewritten), passes the site validator; in #266 (CI blocked by Y-41); `import_mock_tests` after the course import. Imported (run 51252683817), linked to the course (#266) | Content | Claude |
| CB11-08 | done | Live checks on desktop and iPhone 13, test report `testing/cb11-gcp-cloud-devops-engineer.md`, CHANGELOG. Course, certification, mock, preview lesson, preview lab and a locked lesson at 1440 and iPhone 13: no horizontal scroll, 0 console errors; report and CHANGELOG (#295) | Quality | Claude |
| CB11-09 | done | Price by size and publish (`set_course_price_and_publish`, dry run then `--apply`). Published 23 Dec at ₹149 (runs 51300700811 dry, 51301402973 apply; 1 launch announcement; lesson 1 and lab 1 free previews) (#295) | Publishing | Claude |

## Course build: Generative AI on AWS: Amazon Bedrock in Practice (owner, 23 Dec)

`generative-ai-on-aws-bedrock`, row 14 of `curriculum-resume.md` ("existing, content replaced"), in its own session
(wave 4, brief `docs/briefs/cb16.md`). **Written in the session, no API key** (owner, 22 Dec). Hands-on, not an exam
course: no mock-test pack. Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB16-00 | done | Decisions (owner, 22–23 Dec, from the brief): written in the Claude Code session (at most 2 subagents at a time), no API key and no paid Curriculum run; English only; reuse library lessons (CB3's `aws-ai.*`); no video names a course; renders dispatched by hand; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB16-01 | done | Research: AWS docs read 23 Dec 2026. Big changes taught as current: **Bedrock Agents is now "Agents Classic", closed to new accounts since 30 Jul 2026** (AgentCore harness or code-defined agents for new work); **Managed Knowledge Bases** (managed ingestion, embeddings, reranking, agentic retrieval); new console with Workbench (7 Dec); OpenAI-compatible and Anthropic Messages APIs on bedrock-runtime, plus bedrock-mantle; Bedrock API keys; serverless models enabled by default; service tiers; AgentCore Policy, Evaluations, Optimization, Registry; Amazon Ergo-1.0. Live course: Coming-soon shell with no sections (nothing to replace) | Planning | Claude |
| CB16-02 | done | Plan (BLUEPRINT v60): 10 sections, 49 lessons (15 reused with `course_title: ""`, 34 course-only), 13 labs in the learner's own AWS account (console + CloudShell, us-east-1, Nova models, cost and clean-up in each) building a Ridgeway Gear help desk, 10 quizzes; outline script `generator/inputs/outlines/generative-ai-on-aws-bedrock.py` (wm-content branch `claude/cb16-bedrock`) | Planning | Claude |
| CB16-03 | done (wm-content #32) | Write 34 lessons (`lesson.md`, `video.json`), 13 lab guides and 10 quizzes in the generator's formats (answers to the free dry run's prompts, saved through `tools/ingest_answers.py`) | Content | Claude |
| CB16-04 | done (wm-content #32) | Validate, `check`, two independent reviews (split by sections); fix every finding | Quality | Claude |
| CB16-05 | done (wm-content #32) | Import (dry run on the PR, then merge): Coming soon | Content | Claude |
| CB16-06 | done (#314) | Renderer sync (English only), merge the renderer PR, `jobs/order.txt`, `claim_video_lessons`, daily renders dispatched by hand until every lesson has its video | Content | Claude |
| CB16-07 | done (#314) | Every video names no course (P10-41/42): reused lessons' jobs checked (`course_title` ""), opening and end stills of reused videos | Quality | Claude |
| CB16-08 | done (#314) | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab; no horizontal scroll, no console errors); report `testing/cb16-bedrock.md`; CHANGELOG | Quality | Claude |
| CB16-09 | done (#314) | Price ₹129 (49 lessons, medium band) and publish (`set_course_price_and_publish`, dry run then `--apply`) once every lesson has its video | Publishing | Claude |
| CB16-10 | done (wm-content #62, #67; renderer #110; #349) | Refresh shared lesson `aws-ai.07` (AIF-C01) and the AIF-C01 help-desk agent labs (08-1, 11-1, 12-2 now use Strands in CloudShell): Bedrock Agents is now Bedrock Agents Classic, closed to new accounts since 30 Jul 2026; teach the AgentCore harness, Strands and AgentCore; quiz 08 Q5/Q6 wording; re-render its video (owner, 23 Dec: "Yes, refresh it") | Content | Claude |

## Course build: AI Coding Assistants for Engineers (owner, 22 Dec)

`ai-coding-assistants-for-engineers`, row 11 of `curriculum-resume.md` ("existing, content replaced"), in its own
session (wave 3). **Written in the session with subagents, not with the API key** (owner, 22 Dec), as CB1 was. Not an
exam course: no mock-test pack. Content lives in `wm-content`; this repo gets docs and the tracker.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB13-00 | done | Decisions (owner, 22 Dec, from the parent session): written in the Claude Code session (subagents write sections in parallel, different subagents review), **no API key and no paid Curriculum run**; English only; reuse shared lessons; no mock tests; vendor-neutral (Copilot, Claude Code, Cursor, Codex, Gemini CLI), labs on free tiers with a sample repository; render by hand as soon as jobs are in; publish at ₹99/129/149 by size once every lesson has its video | Decision | You |
| CB13-01 | done | Research: current docs of each tool read 22 Dec (big 2026 changes: Cursor renamed Grok Build on 30 Nov; Copilot premium requests became AI credits and the coding agent is now Copilot cloud agent; Gemini CLI's free individual tier ended in June, so the free terminal agent in the labs is Copilot CLI) and sources for the risk facts (Veracode 2025, USENIX 2025 package hallucination, METR 2025, DORA 2025). Live course checked 22 Dec: a Coming-soon shell with no sections (nothing to replace) | Planning | Claude |
| CB13-02 | done | Plan (BLUEPRINT v46): 9 sections, 35 lessons (8 reused with `course_title: ""`, 27 course-only), 11 Codespaces labs on Copilot Free and Copilot CLI building one `shoplite` repository, 9 quizzes; outline script `generator/inputs/outlines/<slug>.py` (wm-content branch `claude/cb13-ai-coding-assistants`); a free dry run writes each item's prompt (the API would have cost about US$10.81; not used) | Planning | Claude |
| CB13-03 | done | Write lessons (`lesson.md`, `video.json`), lab guides and quizzes in the generator's formats, in parallel subagents. 27 lessons, 11 labs, 9 quizzes (wm-content #22) | Content | Claude |
| CB13-04 | done | Validate, `check`, two independent reviews (split by sections); fix every finding. 0 errors, 0 problems; all findings fixed (wm-content #22) | Quality | Claude |
| CB13-05 | done | Import (dry run on the PR, then merge): Coming soon. Imported 23 Dec (wm-content #22) | Content | Claude |
| CB13-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, daily renders dispatched by hand until every lesson has its video. Renderer #89; daily runs 51259365194 and 51263882024 (27 of 27) | Content | Claude |
| CB13-07 | done | Every video names this course or no course (P10-41): all 27 new jobs and the 8 reused lessons' jobs have `course_title: ""` (renderer #89) | Quality | Claude |
| CB13-08 | done | Live checks desktop 1440 and iPhone 13 (course page, a lesson, a lab; no horizontal scroll, no console errors); report `testing/cb13-ai-coding-assistants.md`; CHANGELOG. Report docs/testing/cb13-ai-coding-assistants.md | Quality | Claude |
| CB13-09 | done | Price by size and publish (`set_course_price_and_publish`, dry run then `--apply`), authorised by the owner once every lesson has its video. Live at ₹129, 23 Dec | Publishing | Claude |

## Course build: AWS Certified AI Practitioner (AIF-C01) (owner, 22 Dec)

`aws-certified-ai-practitioner-exam-prep`, row 15 of `curriculum-resume.md` ("existing, content replaced"), written with
the Claude API (plan: BLUEPRINT v32). Content lives in `wm-content`; this repo gets docs, the tracker and the mock-test
pack.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB3-00 | done | Decisions (owner, 22 Dec, from the parent session): written by the Anthropic API from the wm-content Curriculum workflow; English narration only, as for CB2; mock-test pack written with the API; price and publish stay with the owner | Decision | You |
| CB3-01 | done | Exam research: official AIF-C01 guide read 22 Dec (rev 1.2, 29 Oct 2026): 5 domains 20/24/28/14/14%, 65 questions (50 scored), 90 min, 700/1000, in- and out-of-scope services; transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB3-02 | done | Plan (BLUEPRINT v32): 13 sections, 75 lessons (18 reused, 13 new shared `core-ai.07/.08/.11/.12` and `aws-ai.01-09`, 44 course-only), 16 short console labs in the learner's own AWS account with cost notes and clean-up, 13 quizzes; outline script `generator/inputs/outlines/<slug>.py`. The live course was an empty Coming-soon shell (0 sections), so nothing is replaced | Planning | Claude |
| CB3-03 | done | Paid API run: dry run 86 calls ≈ US$10.47 (Batch); run 51120116132 wrote 86/86 items for US$11.32 (wm-content #18) | Content | Claude |
| CB3-04 | done | Validate, `check`, independent reviews (two agents, sections 1–7 and 8–13); every finding fixed (wm-content #18) | Quality | Claude |
| CB3-05 | done | Import (dry run on the PR, then merge): 13 sections, 75 lessons, 16 labs, 13 quizzes, Coming soon (wm-content #18, import run 51126862133) | Content | Claude |
| CB3-06 | done | Renderer sync (English only), merge the renderer PR, `claim_video_lessons`, daily renders until every new lesson has its video. Sync run 51127013336 → renderer #82 (57 jobs, all `course_title: ""`), `jobs/order.txt` #83, 57 lessons claimed; daily run 51130645055. Run 51152380767 rendered the last 3; Video report 51154509210: 75/75 lessons with English video | Content | Claude |
| CB3-07 | done | **Every video names this course or no course** (P10-41/42): for each of the 18 reused lessons with a video, check its renderer job's `course_title`; set non-empty ones to `""` (renderer PR), `rerender_video_lessons … --apply`, re-render one `only` run at a time; list every lesson's `course_title` and look at opening and end stills of every reused lesson in the report. Renderer #81 (12 jobs set to `""`, 6 already were), 12 of 12 claimed; stills checked: no course name; re-renders pending. All 18 reused jobs have videos published after the P10-43 cutoff (runs 51165427526 and 51185511515; renderer #84 order). All 75 jobs `""` (report) | Quality | Claude |
| CB3-08 | done | Mock-test pack AIF-C01: two 65-question practice exams by domain weight (13/16/18/9/9), explanations and official references, written by the API through the wm-content `mock` stage (CB2-11); independent accuracy review; certification facts filled; course linked to the certification (`link_courses` in the importer, this PR); `import_mock_tests`. Spec and run: wm-content #20, run 51131661241. Review: no wrong keys, 17 near-duplicates replaced. Importer `link_courses` (#234), pack (#235), `import_mock_tests` run 51139752804; the course card is live | Content | Claude |
| CB3-09 | done | Live checks on desktop and iPhone 13 (course page, mock-test card, pack page; no horizontal scroll) and test report `testing/cb3-aws-ai-practitioner.md`: desktop and iPhone 13, no horizontal scroll, 0 console errors; `testing/cb3-aws-ai-practitioner.md` | Quality | Claude |
| CB3-10 | done | Price and publish (owner): after every lesson has its video and CB3-07 passes. Owner chose ₹149 (22 Dec); `set_course_price_and_publish … 149 publish --apply` (run 51189715465), published with the waitlist launch announcement | Publishing | You |
| CB3-11 | done | Decision (owner, 22 Dec): AIF-C01 course price ₹149 | Decision | You |

## Course build: Google Cloud Professional Agentic Architect (owner, 21 Dec)

`google-cloud-professional-agentic-architect-exam-prep`, row 20 of `curriculum-resume.md`, written with the Claude
API (plan: BLUEPRINT v30). Content lives in `wm-content`; this repo gets docs and the tracker only.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB2-00 | done | Decisions (owner, 22 Dec): written by the API from the wm-content Curriculum workflow with the Actions secret `ANTHROPIC_API_KEY`; the spend limit has room; **no Hindi** for this course | Decision | You |
| CB2-01 | done | Exam research: official guide read (5 sections, ~13/17/33/22/15%, tool list; two-part exam with hands-on labs), transcribed to wm-content `generator/inputs/exam-guides/` | Planning | Claude |
| CB2-02 | done | Plan (BLUEPRINT v30): 10 sections, 53 lessons (7 reused, 7 new shared, 39 course-only), 17 short labs in the learner's own project with clean-up, 10 quizzes; outline script `generator/inputs/outlines/<slug>.py`; old LMS outline is an empty Coming-soon shell | Planning | Claude |
| CB2-03 | done | Generator: the exam guide in the writer's context, Curriculum workflow (P10-09), reviewed independently and the findings fixed (wm-content #12). Dry run in Actions works; the plan is on wm-content PR #13, whose import dry run adds 10 sections, 46 new and 7 shared lessons and 17 labs to the empty Coming-soon course, with nothing to replace | Content | Claude |
| CB2-04 | done | Paid run of the API: run 51043553430, 73 items ok, **US$11.52** (Batch API) | Content | Claude |
| CB2-05 | done | Validate 0/0, `check` 0, two independent reviews (sections 1–5, 6–10); every finding fixed (lab chain names, region, retries, clean-up, quizzes); wm-content #13 | Quality | Claude |
| CB2-06 | done | Import: dry run (empty shell, nothing to replace), merge import run 51049152631: 10 sections, 46 new + 7 shared lessons, 17 labs, 10 quizzes; Coming soon | Content | Claude |
| CB2-07 | done | Renderer sync (English only): wm-course-renderer #78 merged (46 jobs), lessons claimed; renders 51050293867 (30) and 51064165665 (16) attached all 46; `claim_video_lessons` then claimed 0, so every lesson has its video | Content | Claude |
| CB2-08 | done | Live check desktop + iPhone 13: no horizontal scroll, no console errors; report `testing/cb2-gcp-agentic-architect.md` | Quality | Claude |
| CB2-09 | done | Decision (owner, 22 Dec): ₹149, publish once every lesson has its video | Decision | You |
| CB2-10 | done | Priced ₹149 and published 22 Dec (`set_course_price_and_publish`, dry run then `--apply`; launch email and push sent); live check: course page shows ₹149 and "Log in to enroll", a lesson and a lab redirect to login, no horizontal scroll, no console errors | Publishing | Claude |
| CB2-11 | done | Mock-test pack for the exam (owner, 22 Dec): plan (BLUEPRINT v34); wm-content `mock` stage of the Curriculum workflow (wm-content #17), pack spec from the official guide; 2 exams × 60 questions | Content | Claude |
| CB2-12 | done | Importer: optional `certification_fill_empty` fills an existing certification's empty exam facts, never overwrites; `tests/test_mock_import_db.py` | Platform | Claude |
| CB2-13 | done | Paid API runs **US$9.20** (owner OK'd both; the first, $4.43, lost its output to a bug in the new stage, fixed: parts are saved and never paid twice). Validator clean; two independent reviews: no wrong keys or false facts; 7 near-duplicates replaced, references moved to current docs, answer-length cue removed (right answer longest in 15/50 and 9/50, was 34 and 37); re-check of the new questions OK | Quality | Claude |
| CB2-14 | done | Imported on production (`import_mock_tests` run 51130643838: NEW pack, FILL of the certification's empty exam facts); live check desktop + iPhone 13: course page shows "Practice for Agentic Architect", pack page loads (2 exams, 120 questions, 120 min, domains with weights, USD 200 facts), no horizontal scroll, no console errors | Quality | Claude |

## Course build: Linux: Zero to Pro (owner, 19 Dec)

`linux-for-beginners`, first of `curriculum-resume.md`, written by Claude in its own session (plan: BLUEPRINT v26,
"Course build: Linux: Zero to Pro"). Content lives in `wm-content`; this repo gets docs and the tracker only.

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| CB1-01 | done | Plan improved (BLUEPRINT v26): 10 sections, 38 lessons (18 new shared library lessons, 1 reused, 19 course-only), 26 short labs, 10 quizzes; Codespaces then a Multipass VM for labs | Planning | Claude |
| CB1-02 | done | Course file, page copy and the lesson and lab plans (`courses/linux-for-beginners.yaml`, `meta.json`) (wm-content #5) | Content | Claude |
| CB1-03 | done | Lessons: `lesson.md` and English `video.json` for the 37 new lessons (wm-content #5) | Content | Claude |
| CB1-04 | done | Hindi (Hinglish) `video.hi.json` for all 38 lessons (wm-content #5) | Content | Claude |
| CB1-05 | done | 26 lab guides and 10 section quizzes, 100 questions with explained answers (wm-content #5) | Content | Claude |
| CB1-06 | done | Validate 0 errors and 0 warnings, unit tests, `build-bundle`, renderer `validate-jobs --strict`; three independent reviews (sections 1–5, 6–10, Hindi), all findings fixed (`testing/cb1-linux-zero-to-pro.md`) | Quality | Claude |
| CB1-07 | done | Merged and imported (wm-content #5); manual-only `replace` added to the import (wm-content #6); dry run found no learner records in the way, so the replace removed the 6 old sections, 25 placeholder lessons and 1 quiz after a Blob backup | Content | Claude |
| CB1-08 | done | Live check of the course page on desktop and iPhone 13, with no horizontal scroll and no console errors. Lessons and labs are locked while Coming soon, so their stored HTML was checked inside the live page (`testing/cb1-linux-zero-to-pro.md`) | Quality | Claude |
| CB1-09 | done | Videos: all 38 English and 38 Hindi rendered and attached on 20 Dec (renderer jobs from #42; three daily runs: one by hand at 03:36 UTC, the 06:34 scheduled run, and one by hand at 07:05 UTC for the last 15 Hindi). The shared `core-security.01` English video came from DevSecOps | Content | Claude (renderer #42) |
| CB1-10 | in_progress | Set prices and publish the 8 courses whose lessons all have videos, with the launch email (CB1-11); waits on the platform session's price-and-publish admin script; then a live check of a lesson and a lab on desktop and phone | Publishing | Claude |
| CB1-11 | done | Decision (owner, 20 Dec): publish every course whose lessons all have videos, with lab videos to follow (replaces Y-33); prices ₹99 / ₹129 / ₹149 by size, Azure Foundation ₹129, AI at Work ₹59. The 8 courses were found with the read-only "Video report" workflow (wm-content #10, #11) and an import dry run | Decision | You |
| CB1-12 | done | Tool icons: 21 tools (Linux, GH-200/300/500/900, DevSecOps pages) showed a plain letter. SVGs in `ops/tool-icons/` (#215); the "Apply course images" workflow now sets `Tool.icon_url` from them (TOOL kind only, old value printed first) and takes an `only` folder input ; applied 20 Dec: all 21 set (were empty) | Content + ops | Claude (#215, #216) |
| CB1-13 | done | Long inline code (e.g. `owner/repo/.github/workflows/file.yml@ref`) made the DevSecOps preview lab 420px wide on a 390px phone; `.prose` inline code and links and the quiz player now break anywhere | Frontend | Claude (#219; live 22 Dec: 390px on iPhone 13) |
| CB1-14 | done | Prod VM disk full (253 MB free of 29 GB; ~19 GB is personal work in the login user's home folder): deploys since ~08:40 UTC 20 Dec silently kept the old containers. `deploy.yml` now prunes images, refuses under 1.5 GB free and checks the running images; Server diagnostics lists the biggest folders. Waits on the owner freeing space (Y-36), then a re-deploy | Ops | Claude (#220; disk freed by the owner, deploys pass again) |

## Phase 9 · One subscription, bilingual videos, a simpler site (owner, 13 Dec)

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| P9-01 | done | Remove every "free videos on YouTube" promotion from the site: instructor card link (course page, lesson/quiz/lab sidebars), first-lesson and certificate prompts, Certificates page and dashboard cards, the "Free lessons on YouTube" button on the courses-paused home, and the admin YouTube link field | Frontend | Claude (#155) |
| P9-00 | done | Decisions (owner, 13 Dec): Premium includes every course at ₹499/month (auto-pay or 30-day pass) and ₹2,999/year; the plan is called just "Premium" (not "Premium Career"), with its benefits on the homepage; Hindi narration in Hinglish with the free Kokoro Hindi voice; streamlining starts with a review page the owner ticks | Decision | You |
| P9-06 | done | Menu: "Premium" becomes a plain "Pricing" item (no highlight) for everyone while Premium is sold; Mock tests leaves the top menu (it stays under Learn → Certifications) | Frontend | Claude (#156) |
| P9-02 | done | 9a access: `PREMIUM` enrollment source (My Learning, progress, certificates; opens only while Premium is live), "Start learning" for members, course page reads Premium status (#158) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P9-07 | done | 9a prices ₹499 / ₹2,999 and the name "Premium" everywhere (UI, plan name and feature list, email triggers) by migration (#158) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P9-08 | done | 9a course page: Buy vs Premium side by side, and the "Premium is better value" pop-up before buying or adding to cart (#158) | Frontend | Claude |
| P9-09 | done | 9a homepage Premium benefits section, /premium copy (every course included), funnel tags (#158) | Frontend | Claude |
| P9-10 | done | 9a docs, tests, screenshots, independent review (#158) | Docs | Claude |
| P9-03 | done | Video player: captions off by default (#157); renderer stops drawing captions into the picture and all 42 Azure Foundation videos are (re)made in one run (renderer #8, run 49091956407: 42/42 uploaded on 13 Dec) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P9-04 | in_progress | English + Hindi narration and captions per lesson, with a language picker in the player (plan: BLUEPRINT v19 9c) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P9-11 | done | 9c renderer: Hindi script files, `hm_psi` voice, Hindi uploads to the lesson's Hindi track, `only`/`dry_run` sample runs (renderer #9) | Pipeline | Claude |
| P9-12 | done | 9c LMS: `lesson_video_tracks`, pipeline track upload/attach, `video_tracks` in lesson content, player language picker (#160) (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P9-13 | done | 9c sample: Azure Foundation lesson 001 in Hindi, owner approved (13 Dec); published by renderer run 49100761608 (renderer #11) | Review | You |
| P9-14 | in_progress | 9c Hindi scripts for the other 41 Azure Foundation lessons, rendered by the daily run | Content | Claude |
| P9-15 | done | 9e Azure Foundation course page complete: copy, tools with icons, cover image, free preview, 15 quizzes × 10, guided labs in the learner's own Azure account (BLUEPRINT v20 9e) (#162; live 13 Dec via run-course-script run 49122413317) | Content | Claude |
| P9-16 | done | Decision (owner, 13 Dec): Azure labs in the learner's own free Azure account; 10 questions per section quiz | Decision | You |
| P9-17 | done | Decision (owner, 13 Dec): Azure labs are UI-driven, about 70–80% portal and 20–30% CLI; Claude records each lab in the portal (identity blurred) and the written steps follow the recording; the portal-first rewrite goes live now | Decision | You |
| P9-18 | in_progress | 9e Azure labs rewritten portal-first (16 labs, same titles, updated in place by `update_azure_foundation`) | Content | Claude |
| P9-19 | blocked | (replaced by P9-31) 9e Record the 16 Azure labs in the portal (GitHub workflow, Playwright, identity blurred), then align the steps with the recordings. Waits on Y-28 | Content | Claude |
| P9-20 | in_progress | 9f Curriculum plan: outlines with quizzes and labs for all 55 courses plus recommended new ones (GitHub and other certifications), a shared lesson library and a reuse report (BLUEPRINT v22 9f) | Content | Claude |
| P9-21 | in_progress | 9f Courses written with the Claude API, shown as Coming soon (BLUEPRINT v24 9f): generator `tools/curriculum` + Curriculum workflow **in wm-lms** (dry run by default, PR per course; public renderer checked out read-only for validate-jobs), pilot outline from the approved sample; importer `import_course_outline` (coming soon, idempotent, `--replace` with Blob backup and learner-record guard); fuller coming-soon course page (#165); renderer `hold` for held jobs (renderer #12). Waits on Y-29 for the API runs (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P9-22 | done | Decision (owner, 13 Dec): course writing on the Anthropic API (`claude-opus-5-5`, owner's key); courses go live as Coming soon with the full outline; pilot CI/CD with GitHub Actions first | Decision | You |
| P9-23 | done | Decisions (owner, 13 Dec): the generator and the master copy of outlines and lessons move to the private wm-lms repo (the renderer is public); the pilot import **replaces** the old CI/CD content (backup first; the learner-record refusal stays) | Decision | You |
| P9-25 | done | Decision (owner, 14 Dec): the pilot replace was refused by 17 learner lesson-progress rows on old lessons; back them up and clear them. New `import_course_outline --clear-progress` (with `--replace`): saves those rows in the backup, deletes them, then replaces; every other learner record still refuses (#167) | Admin script | Claude |
| P9-24 | done | Removed the 150 Python wheel files committed to the repo root by mistake in #162 (unreferenced) (#165) | Repo | Claude |
| P9-26 | blocked | Course writing for all courses (owner: "All", Batch API, pause after 10): 7 courses done and live as Coming soon (#166, #168–#173, about US$98); the Anthropic API spend limit stopped the rest. 50 courses pending, listed with the resume steps in `docs/curriculum-resume.md`; driver `tools/curriculum/wave.py`. Waits on Y-32 | Content | Claude |
| P9-27 | done | Videos for the 7 written courses: 429 English jobs sent to the renderer without hold (owner, 14 Dec: "let's create videos for them"), renderer #14; the daily run renders them. First two runs (14 Dec) rendered but every upload was refused: the lessons were never claimed; fixed with the admin script `claim_video_lessons` (#175, #176); all 429 videos published on 14 Dec | Video | Claude |
| P9-28 | done | Short labs (owner feedback, 14 Dec): labs of 10-15 minutes placed after the lesson they practise. Importer orders labs between lessons (`after_lesson`), generator schema and prompts changed, the 7 written courses' 70 long labs split into short ones (217) and re-imported on 14 Dec, backups in Blob `course-backups/` (#177) | Content | Claude |
| P9-29 | done | Azure Foundation short labs (owner, 15 Dec: Azure labs in English and Hindi first): the 16 long labs (25-75 min) split into short labs placed after the lesson they practise; `update_azure_foundation` places labs by `after_lesson` and deletes labs no longer in the data (owner, 15 Dec: few learners, OK to delete). Live 15 Dec: 42 short labs, 15 old deleted (#180) | Content | Claude |
| P9-30 | done | Lab videos on the site: the video pipeline can upload and attach a lab's video (like lessons), labs get a Hindi track with the EN / हि switch, the lab page plays it in the site's own player (#181; also fixes lesson videos breaking when an admin saves the lesson form) | Full stack | Claude |
| P9-31 | in_progress | Record the Azure Foundation short labs in the portal (identity blurred, frame-checked), narrate in English and Hindi, samples for owner approval first. Replaces P9-19. 19 Dec: owner signed in on the VM and chose the production subscription "Visual Studio 1" (only `rg-azlab*` groups created or deleted; other groups blurred). Recording on the VM; rendering in GitHub Actions (`wm-course-renderer` `lab-render`, renderer #26) from the private Blob container `lab-recordings`. Sample "Set up your lab environment" recorded, rendering for approval. Guide fixes for `setup` in labs.json: Budgets is under Cost Management → Monitoring → Budgets; reset period defaults to "Billing month" (pick Monthly); no "Validation passed" banner on resource group Review + create; a "Scope automatically selected" pop-up appears (Cancel keeps the scope); the creation toast vanishes fast (use Refresh) | Video | Claude |
| P9-32 | todo | Lessons: sign a lesson's Blob video only when it is that lesson's own pipeline or studio upload (labs do this since #181), so a lesson can't be pointed at another course's video | Security | Claude |
| P9-05 | done (#260) | Streamlining review: what to cut, merge or hide so the site is simpler: `reviews/2026-12-22-site-review.md` (17 items; owner ticks, Y-43) | Review | Claude |

## Phase 8 · AI course studio (owner: "click New course, it creates everything")

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| P8-00 | done | Decision: Foundry for text, Kokoro `am_fenrir` voice, GitHub Actions render in public `wm-course-renderer`, WebMagic branding on the dabeer.ai channel | Decision | You |
| P8-00b | done | Decision (13 Dec, replaces Opus): all course text on models paid by the Azure credit, no card spend. Primary: GPT-5.5 (sold by Microsoft in Foundry). Claude/Anthropic is out (Marketplace, needs a card). Course spend capped so the website keeps ~₹4,500/month of the credit | Decision | You |
| P8-00d | done | GPT-5.5 deployed on `webmagic-ai` as `gpt-5-5` (100K TPM); budgets ₹11,000 subscription / ₹5,500 AI with alerts to dab8106@gmail.com (owner, 13 Dec) | Azure | You |
| P8-00c | blocked | Decision: how labs are verified and recorded (AWS console access) | Decision | You |
| P8-01 | done | 8A: New course with AI: topic → outline the admin approves → modules and lessons as a draft course (#148) | Full stack | Claude |
| P8-02 | done | 8A: lesson text, quizzes, lab guides and video scripts per lesson, with progress page and retry (#148) | Full stack | Claude |
| P8-03 | done | 8A: AI spend caps (daily, monthly) and a per-course cost readout (#148) | Backend | Claude |
| P8-04 | done | 8B: renderer engine in `wm-course-renderer`: scene templates, Kokoro narration, timing, render, mix, captions (#148) | Renderer | Claude |
| P8-05 | done | 8B: LMS ↔ GitHub Actions: start a render per lesson, secret-token lesson fetch, upload to Blob, callback (#148) | Full stack | Claude |
| P8-06 | done | 8B-3: YouTube upload queue within daily limits; lesson video → YouTube link; delete Blob copy (now part of 8d: P8-19, P8-20) | Backend | Claude |
| P8-07 | todo | 8C: labs (after P8-00c) | Full stack | Claude |
| P8-08 | done | Docs: HANDOFF, admin guide, CHANGELOG, testing report (`testing/p8-course-studio.md`) (#148) | Docs | Claude |
| P8-09 | todo | Move DB backups (and certificates) out of `lms-files`: that container allows anonymous blob reads, so they rely on unguessable names only | Backend | Claude |
| P8-10 | done | Decision (13 Dec): AI tools inside the existing editors; for existing courses fill / video / add section / improve | Decision | You |
| P8-11 | done | 8b backend: editor job per course, item modes (fill, video, improve), section jobs with lazy lesson creation, course AI API (PR #149) | Backend | Claude |
| P8-12 | done | 8b UI: AI panel in the lesson pane, Fill empty lessons and Add section with AI in the curriculum, progress banner and badges, Start with AI on New course; studio settings under Settings; old studio pages redirect (PR #149) | Frontend | Claude |
| P8-13 | done | Decision (13 Dec): AI for learning paths and certification tracks: build from a goal, create missing courses, improve existing, map exam domains | Decision | You |
| P8-14 | done | 8c backend: path/certification proposals (goal → courses + copy + missing courses; improve; domain map) on the studio engine (PR #149) | Backend | Claude |
| P8-15 | done | 8c UI: Start with AI on new path/certification, proposal review, Create missing course with AI, Improve with Keep/Discard, domain coverage map (PR #149) | Frontend | Claude |
| P8-16 | done | 8b/8c docs, tests, screenshots, independent review (PR #149) | Docs | Claude |
| P8-17 | done | Owner request (13 Dec): "can't find any of the AI settings" in the course editor. While the studio is off, admins now see an "AI tools are switched off · Turn it on in Settings" card in the curriculum (PR #150) | Frontend | Claude |
| P8-18 | done | Decision (13 Dec): video pipeline with no Azure credit ("You do it"). Claude writes, GitHub renders in the public renderer repository, YouTube hosts unlisted. 30 a day by default, gaps only, outlines go in without review | Decision | You |
| P8-19 | done | 8d LMS: `/api/video-pipeline` with its own token (claim lessons, upload links, attach Blob or YouTube, list empty courses, import an outline), plus a Video pipeline card in Settings | Full stack | Claude (#151) |
| P8-20 | done | 8d renderer: daily workflow (render N jobs from `jobs/`, Blob, YouTube unlisted with captions, attach), `youtube-auth` helper, script guide | Renderer | Claude |
| P8-21 | in_progress | 8d content: the daily Claude writing session (scheduled task), plus the first course written (Azure Foundation) | Content | Claude |
| P8-22 | todo | 8d docs, tests, review | Docs | Claude |
| P8-23 | done | Decision (13 Dec): no YouTube; Blob plus our own player with core controls, chapters, phone gestures and PiP, and an email watermark; move old courses off YouTube | Decision | You |
| P8-24 | done | Renderer: YouTube switched off (renderer #4); claim-first 409 is a retryable failure (renderer #3) | Renderer | Claude |
| P8-25 | done | Site video player: core controls, chapters, phone gestures and PiP, Media Session, watermark; `chapters_url` in lesson content and a chapters write link at upload | Full stack | Claude (#152) |
| P8-26 | done | Renderer writes `chapters.vtt` from scenes. Move the 9 YouTube lessons to Blob, then delete them from YouTube | Renderer | Claude (renderer #5, #6; YouTube copies deleted 19 Dec) |
| P8-27 | done | Old courses off YouTube. **Superseded (owner, 24 Dec):** the 5 courses are rebuilt the new way (wm-content + renderer) by OC1–OC5; the re-render from the old source stopped before any upload. Kept: the lesson map and tools in `ops/yt-migration/` (#429, #432), claims (removed by the replace imports), lab videos off (P8-40) | Content | Claude |
| P8-30 | done | Decision (owner, 23 Dec): reuse the source, change the logo, re-render; don't rewrite. Owner's-voice lines about dabeer.ai, YouTube or "free" are cut, never re-voiced | Decision | You |
| P8-31 | done | Inventory: 188 lessons in 5 courses mapped to source folders (`ops/yt-migration/lessons.json`, #429); 158 labs with a YouTube video (dry run 25 Dec) | Content | Claude |
| P8-32 | done | Tools: `ops/yt-migration/` (brand shim, `prep.py`, `audit.py`, `check.js`, `chapters.py`, `upload.py`, specs) (#280, #429, #432) | Content | Claude |
| P8-33 | done | Admin scripts `claim_youtube_lessons` and `restore_youtube_lessons` (keep the YouTube id on the pipeline row, no links in logs). Reviewed by a second agent; fixed: a YouTube attach on a move claim is refused, restore never overwrites a video changed since and drops language tracks, the queue clears stale YouTube ids, odd ids skipped | Backend | Claude (#277) |
| P8-34 | done | Pilot: AI for Beginners "How This Course Works" and Prompting lesson 1, stills to the owner for a go-ahead. Redone with Kokoro `am_fenrir` (owner, 23 Dec) | Content | Claude |
| P8-35 | done | **Superseded by OC1–OC5 (owner, 24 Dec), not done this way.** Prompting for Professionals (12) and AI for Beginners (38): edit specs, render, upload, switch, check (go-ahead 23-24 Dec; top priority 24 Dec; shared rewrite rules in `prep.py`, `audit.py`, `chapters.py`, `upload.py`, `run.sh`) | Content | Claude |
| P8-36 | done | **Superseded by OC1–OC5 (owner, 24 Dec), not done this way.** AWS Foundation (39) and AI Builder (60): edit specs (Kokoro re-voice allowed), render, upload, switch | Content | Claude |
| P8-37 | done | **Superseded by OC1–OC5 (owner, 24 Dec), not done this way.** Docker: Zero to Pro (39): narration made again with Kokoro, render, upload, switch | Content | Claude |
| P8-38 | done | **Superseded by OC1–OC5 (owner, 24 Dec), not done this way.** Docs (HANDOFF, admin scripts, CHANGELOG), test report, independent review | Docs | Claude |
| P8-39 | done | Decisions (owner, 23 Dec): no "dabeer.ai" or "subscribe" in any video (narration, screen, captions, chapters); Kokoro `am_fenrir` for every lesson, never the owner's voice; lab videos off the site until re-made | Decision | You |
| P8-40 | done | Admin script to clear a course's YouTube lab videos when it switches (old link kept so it can be put back): `clear_youtube_lab_videos` / `restore_youtube_lab_videos` (lab ids, `--course`, `--all`), id kept in `video_pipeline_labs.youtube_id`. PR #430; run 25 Dec: 158 YouTube lab videos taken off the site, ids kept (`restore_youtube_lab_videos` puts them back) | Backend | Claude |
| P8-41 | todo | Re-make the 158 lab videos (and the Docker capstone review, a screen recording) as new screen recordings on the lab VM (P9-31 flow, Kokoro `am_fenrir`, WebMagic cards), after the lesson videos | Content | Claude |
| P8-28 | todo | 8e docs (learner guide, admin guide, HANDOFF), tests and an independent review | Docs | Claude |
| P8-29 | done | Remove the email watermark from the video player (owner, 13 Dec) | Frontend | Claude (#153) |

## Phase 7 · Premium monthly auto-pay (owner: "e-mandate, recurring automatically")

| ID | Status | What | Area | Owner |
|---|---|---|---|---|
| P7-00 | done | Decision: monthly auto-pay highlighted; keep one-time 30-day and 1-year passes | Decision | You |
| P7-01 | done | Razorpay monthly plan for Premium, created/reused from the monthly price (#137) | Backend | Claude |
| P7-02 | done | /premium checkout: Monthly auto-pay (default), 30-day pass, 1-year pass (#137) | Full stack | Claude |
| P7-03 | done | Renewals and failures from Razorpay subscription webhooks, idempotent (#137) | Backend | Claude |
| P7-04 | done | Manage/cancel auto-pay in My Profile and Admin → Premium (#137) | Full stack | Claude |
| P7-05 | done | Emails: renewal receipt, payment failed, auto-pay cancelled; reminders skip active auto-pay (#137) | Backend | Claude |
| P7-06 | done | Funnel and daily report count auto-pay starts, renewals, cancellations (#137) | Backend | Claude |

## Phase 6 · Protect, measure, grow (owner: "Do it, skip fifth")

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P6-00 | done | Decision: build improvements 1–4 and 6–8; skip the ₹49 trial / Premium days | Decision | You |
| P6-01 | done | PR checks on every pull request: tsc, eslint, full production build, backend import, single alembic head + up/down/up, pack validation, tests (#127) | Infra | Claude |
| P6-02 | done | Node 20 → 22 LTS image; npm audit fixes (48 issues, 1 critical); Actions off deprecated Node 20 (#127) | Infra | Claude |
| P6-03 | done | Admin Premium funnel: visitors → sign-ups → readiness checks → Get Premium clicks → paid, by source tag (#127) | Full stack | Claude |
| P6-04 | done | Prep courses linked to certifications: CLF-C02, AZ-900, Terraform Associate, Kubernetes CKA/CKAD (#127; created on live 30 Nov) | Content | Claude |
| P6-05 | done | Public practice-question pages per exam domain, certification landing pages, sitemap and structured data (#127) | Full stack | Claude |
| P6-06 | done | YouTube videos in lessons and blog posts (lite embed, admin picks the video) (#127) | Full stack | Claude |
| P6-07 | done | Two-step sign-in (TOTP + backup codes) for admins/instructors; new-device sign-in alert (#127) | Full stack | Claude |
| P6-08 | done | Email alert on a new kind of server error; "clear errors before…" in Error log; clear the 29 Nov rows after P2-29. Alerts and clearing shipped (#127); the 29 Nov rows are cleared after the P2-29 resend. 30 Nov: 530 old rows (528 reminder mail timeouts, 1 daily report, 1 course delete) cleared | Full stack | Claude |
| P6-09 | done | Polish: hide footer links to missing pages; empty paths out of the sitemap; Career home useful at 0 verified skills (#127) | Frontend | Claude |
| P6-10 | done | Decision: practice pages for every exam topic with 7+ unused questions (5–8 shown); Quiz structured data, not FAQPage (Google only shows FAQ results for government and health sites) | Decision | Claude |
| P6-11 | done | Decision: the four prep courses are free, like Docker Zero to Pro; they lead into the readiness check and Premium mock exams | Decision | Claude |
| P6-12 | done | Decision: footer links are checked against the pages that exist when the site is built (links to other sites always kept) | Decision | Claude |
| P6-13 | done | An admin's 2FA reset of another account emails that account (editable "two_step_reset" email), so a reset from a stolen admin session is noticed (#127) | Security | Claude |
| P6-14 | done | Deleting a course that has community posts fails with a 500 (foreign key community_posts.course_id; seen 28 Nov in the error log). Show a clear message, or archive instead of delete. Already fixed by P2-28 (clear 409 since then); the error-log row predates that fix | Backend | Claude |
| P6-15 | done | Come-back reminders sent in hourly batches within an email budget (BULK_EMAILS_PER_HOUR, default 40) so they can't use up Azure's hourly limit and block password resets; resend_failed_reminders re-queues instead of sending (#129) | Backend | Claude |
| P6-16 | done | Owner: the four prep courses went live without videos and with no course image. Back to Coming soon; scripts now create courses as Coming soon; course and share images in the house format. Done 30 Nov (#130, #131 merged): all four Coming soon on live, house-style covers uploaded; share image says "reading" not "video" and course pages only list labs/quizzes a course has | Content | Claude |
| P6-17 | done | Owner: the top menu looked thin. Mock tests added to the top bar after Learn; Premium moved to the end of the top bar (owner) (desktop and phone menu); admin view unchanged (Premium parts stay hidden for admins, by choice) (#132) | Frontend | Claude |
| P6-18 | done | Owner: at least 250 companies in Job Feed → Companies. 293 boards checked live (Greenhouse, Lever, Ashby, SmartRecruiters): 130 with roles in India today, 5 open to remote in India, the rest valid boards watched daily; wrong/unsure name matches dropped. add_job_sources script (#134). Live 30 Nov: 267 added (293 total); first fetch: 93 companies, 349 matching roles going to AI review (80/day) | Backend | Claude |
| P6-19 | done | Owner: the Premium link showed the site-wide live-class photo when shared. /premium now has its own link preview (house style, live prices) (#135) | Frontend | Claude |
| P6-20 | in_progress | Owner: AWS Foundation YouTube videos on the website. `set_lesson_videos` script (#139); 6 Dec: 19 attached and checked (lessons 1–19); 10 more (lessons 20–29, DynamoDB to CloudWatch) added. Lessons 30–39 wait for the last 10 URLs (add to `scripts/data/lesson_videos/aws-foundation.json`, merge, run `set_lesson_videos aws-foundation`). YouTube playlist/thumbnails need the channel login (AWS Foundation session) | Content | Claude |
| P6-21 | done | Owner: nobody should have to watch Admin → Errors. Live log read: nearly all errors were DB pool exhaustion during traffic bursts (3 Dec 00:00/09:40, 5 Dec 23:18). Homepage settings cached, pool 20+30; 600-request burst test OK (#139). Older entries are 30 Nov email-limit failures (already fixed by P6-15) | Full stack | Claude |
| P6-22 | done | Owner (11 Dec): hide all courses from the website, no new enrolments; enrolled learners still log in and see their courses. Switch "Show courses on the website" in Site Features: catalog, course pages, learning paths, career/certification tracks, homepage course sections and sitemap hidden; enrol/checkout refused (#143) | Full stack | Claude |
| P6-23 | done | Owner (11 Dec): switch to stop new sign-ups ("enable/disable credential", read as account creation); existing users still log in (#143) | Full stack | Claude |
| P6-24 | done | Owner (11 Dec): switch to stop ALL outbound emails (incl. password resets) (#143) | Backend | Claude |
| P6-25 | done | Owner (11 Dec): set live switches: courses OFF, new sign-ups ON, emails OFF. `set_site_switches` admin script (Cloudflare blocks scripted admin logins), run via Actions Live 11 Dec: courses off, sign-ups on, emails off; visitor view checked (#144) | Ops | Claude |
| P6-26 | done | Owner (11 Dec): turn off mock tests, jobs, everything. The "Show courses" switch becomes "Show courses, mock tests, jobs and Premium": off also hides Mock tests/Jobs/Premium links and pages, refuses mock-test and Premium purchases, drops them from the sitemap, and removes the footer's course claims. Existing Premium members and enrolled learners keep their access (#147) | Full stack | Claude |

## Phase 3 · Admin clarity

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P3-01 | done | One Admin → Premium page (Members / Plan & prices / Revenue); old plans hidden (#117) | Full stack | Claude |
| P3-02 | done | One "is Premium" rule in code (replaces the three current definitions) (#117) | Backend | Claude |
| P3-03 | done | Admin menu regrouped; one settings hub; one home per setting (#117) | Frontend | Claude |

## Phase 4 · Onboarding and Career home

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P4-01 | done | Onboarding: CTC, skill self-rating, weak areas, alert preference, WhatsApp, education (#124) | Full stack | Claude |
| P4-02 | done | Career home for Premium members (#124) | Frontend | Claude |

## Phase 5 · Trust and growth fixes (from growth-plan.md)

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P5-01 | done | One learner count everywhere from one admin setting, default 10K+ (owner: keep the claims, make them consistent; hero said 5,000+, footer 10K+) (#124) | Full stack | Claude |
| P5-02 | done | Verify or remove alumni logos, "4.8 from 230+ Google reviews" and generic testimonials (#124) | Content | Claude |
| P5-03 | done | "WebMagic Informatica team" instructor profile (logo, bio, YouTube link) on every course instead of "Admin"; no personal names (#124) | Full stack | Claude |
| P5-04 | done | Hide empty learning paths, empty footer categories and the cart icon (#124) | Frontend | Claude |
| P5-05 | done | New homepage title/description (still says "Live Online Training"); replace the homepage mock-up and sample certificate with a real course (#124) | Content | Claude |
| P5-06 | done | 301-redirect old WordPress `/location/...` URLs (#124) | Backend | Claude |
| P5-07 | done | "Share on WhatsApp" on course pages and the Notify-me screen (#124) | Frontend | Claude |
| P5-08 | done | Cache public pages (time to first byte 0.65–1.7 s) (#124) | Infra | Claude |
| P5-09 | done | Ask learners who finish a course for a review; show each course's own reviews on its page (#124) | Full stack | Claude |
| P5-10 | done | Small leftovers from reviews: the dev-only "1 Issue" hydration warning (AdSense/theme scripts in the root layout); Enrollments page heading says "Manual Enrollment"; remove the leftover COMMERCE_TABS (#124) | Frontend | Claude |

## Parked

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| X-01 | blocked | Web search for jobs beyond the company list. Bing Search API is retired; Azure "Grounding with Bing" needs an AI Foundry project, a Bing grounding resource and an Entra ID service principal (no API keys), billed per search. Meanwhile Companies → Find board adds any company in a few clicks | Backend | You |

## Phase 1 · Career engine (done)

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P1-01 | done | Job feed from company career pages, AI review, approval queue, Companies, Feed settings, `fetch_jobs` (#108) | Full stack | Claude |
| P1-02 | done | ATS check + AI cover letter on the job readiness page (#109) | Full stack | Claude |
| P1-03 | done | Application tracker + weekly job alerts (#109) | Full stack | Claude |
| P1-04 | done | AI mock interviews (#109) | Full stack | Claude |
| P1-05 | done | Student area regrouped: 10-item sidebar, hub tabs, Paths & tracks with progress and recommendations (#110) | Frontend | Claude |
| P1-06 | done | Decision: jobs only from official company boards, admin approves each (no LinkedIn, no Adzuna) | Decision | You |
| P1-07 | done | Decision: process = blueprint + tracker + changelog + guides as .md files in GitHub | Decision | You |

## Phase 0 · Foundations (done, before 29 Nov)

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P0-01 | done | Self-paced mode, mock tests with Razorpay, referrals, LinkedIn certificate sharing (#77–#80) | Full stack | Claude |
| P0-02 | done | AI course assistant, AI Models admin, Azure OpenAI connection (#81, #82, #90) | Full stack | Claude |
| P0-03 | done | Premium Career plan, verified skills, job matching, AI assessments, coach (#85–#87) | Full stack | Claude |
| P0-04 | done | CV upload + CV builder, Premium onboarding, Mock Tests admin, admin regroup v1 (#88, #89) | Full stack | Claude |
| P0-05 | done | Premium Career as the single PREMIUM plan definition (#92) | Full stack | Claude |
| P0-06 | done | Azure OpenAI resource and budgets; live AI verified | Azure | Claude |
| P0-07 | done | `grant_premium` script; test user `dab8106` has Premium until 29 Nov 2027 (#102) | Backend | Claude |
| P0-08 | done | `HANDOFF.md`; branch clean-up (#104, #106) | Docs | Claude |
| P0-09 | done | AWS SAA-C03 mock bank, certifications by vendor, 12 AI blog posts, homepage revamp, SEO, push notifications | Content | Claude |
