# Mock tests

Timed practice exams per certification (e.g. AWS SAA-C03). Models: `backend/app/models/mock_test.py`; API:
`backend/app/api/routes/mock_tests.py` (packs, full exams, admin) and `routes/mock_readiness.py` (readiness check,
AI tutor, study plan, placement cards); logic: `backend/app/services/mock_readiness.py`; pages: `/mock-tests`,
`/mock-tests/<certification-slug>` (public, indexable), `/mock-tests/attempt/<id>` (a full exam),
`/mock-tests/result/<id>`, `/mock-tests/check/<id>` (the readiness check), `/mock-tests/readiness/<id>` (its result);
admin: **Admin → Learning → Mock Tests**: time, pass mark and show/hide; each pack's exams, readiness checks, buyers,
attempts and scores; browse, edit, add and delete questions; and import a question bank.

## Who gets what (Phase 2e)

Mock tests are part of **Premium Career** ("Learn → Get certified → Get hired").

| Learner | Readiness check (15 questions) | Full exams | Explanations | AI tutor + study plan |
|---|---|---|---|---|
| Visitor | Sign up first (the link returns to the pack page) | – | 5 public sample questions | – |
| Signed in, no Premium | Free, every 7 days | Locked: "Included in Premium" | 3 per readiness check | Locked button / preview |
| Bought the pack (PAID order, ₹199 since MT-01, or before Premium) | Free | That pack, for good | All | Locked (static explanations only) |
| Premium member, admin | Free (admins any time) | Every pack | All | Yes (30 tutor questions a day) |

- **One pack on its own, next to Premium (MT-01, 22 Dec):** `pack_on_sale(pack, premium_enabled)` in
  `routes/mock_tests.py`: with Premium off every pack is sold (the old flow); with Premium on a pack is sold when
  `sold_separately` (column, default true) and `price > 0`. `POST /api/mock-tests/{id}/order` follows it and
  otherwise answers 409 ("This mock test is included in Premium and isn't sold on its own…"). `PackRead.sales_open`
  and the placement card's `sales_open` / `price` say so. Price (owner): **₹199 for every pack** (migration
  `d7a3c9e1f5b2` set the existing ones; new packs and the importer default to 199). The pack page shows **Buy just
  this mock test · ₹199** as a secondary button under Get Premium (visitors: a login link that returns to `#buy`);
  the "Practice for …" card adds a quiet "Or buy just this mock test for ₹199" link to the pack page's `#buy`. A
  locked full exam's 402 says "Get Premium, or buy just this mock test". Orders stay in **Orders**, and
  `pack_access` / `user_owns_pack` honour them (old ones too).
- **Referral credits** stay usable while Premium is on (a redeem isn't a sale): a learner without access who has a
  credit sees **Unlock free with a referral credit** on the pack page, and `/redeem-credit` unlocks that pack for good
  (like a past purchase: full exams and explanations, no AI tutor or study plan). What a credit should earn under
  Premium (keep packs, convert to Premium days, or stop new credits) is an open owner question.
- **Premium switched off** (Settings → Site features): the site falls back to the old behaviour so mock tests are never
  stranded: the pack page shows the price with Buy (and referral credits), the admin sees the price field again.
- Every page shows at most one upgrade prompt; the Get Premium links carry `?from=mock-<slug>` (pack page and readiness
  result), `mock-result-<slug>` (full-exam result) or `mock-catalog`.

## Free readiness check

- **15 questions, 20 minutes**, chosen from the pack's own questions, so any pack gets one without extra JSON. The set
  is fixed per pack (fair to compare): questions in a stable order (exam order, then question order), seats shared out
  across domains by weight (Sainte-Laguë, capped by how many questions a domain has; equal shares by question count
  when a pack has no weights), questions picked evenly through each domain's list. The 5 public sample questions are
  left out when the pack has at least 35 questions. Each attempt stores the ids it used.
- Signed-in learners only; a new check can start **7 days** after the last one *started* (the page says when). A check
  that ran out of time without a submit is graded when it's opened again or when the learner tries to start another,
  and it still counts toward the 7 days, so abandoning a check never gives an extra result. At most one ungraded check
  per learner and pack (partial unique index `uq_mock_readiness_open`; starts are serialised by the per-learner advisory
  lock). Same exam screen as a full exam, without "Flag for review" (the check doesn't store flags).
- Result: overall readiness (ring against the pass mark, label "Exam-ready" / "Almost exam-ready" / "Getting there" /
  "Not ready yet"), a bar per domain, **3 questions reviewed** with explanations (wrong answers first, then skipped,
  then right), the rest listed with their outcome but locked. Below the score: the Premium prompt for learners
  without access, or **Start full exam** for members and past buyers.
- **Results email**: editable trigger `mock_readiness_result` (Settings → Email & notifications → Email triggers).
  Sent once per check, at most one a day per learner **and pack** (India day), and not if they turned off email
  reminders (Profile → Notifications). The sent-today check and the claim run under the per-learner advisory lock. A
  second result for the same pack on the same day (e.g. an abandoned check graded later) gets no email; there's no
  queue. Variables are listed on the trigger.

## Practice questions by topic (P6-05)

Public, indexable pages for search traffic: `/mock-tests/<cert-slug>/practice/<domain-slug>` (frontend
`app/mock-tests/[slug]/practice/[domain]`, API `GET /api/mock-tests/{cert_slug}/practice/{domain_slug}`).

- Selection (`services/mock_readiness.practice_sets`): the pack's questions minus the readiness set and the 5
  samples; per named domain (the pack's `domains` list; questions outside it are never used), if at least
  `PRACTICE_MIN_LEFT` (7, i.e. `PRACTICE_MIN` + 2) are left, `len // 3` clamped to 5–8 questions evenly spaced through the domain's list.
  Deterministic, like the readiness set.
- Domain slug: lowercase, non-alphanumerics to `-` (`domain_slug`); a clash gets `-2`.
- Page: questions with answers in the HTML (`<details>`), topic chips, readiness-check CTA (sign-up link for
  visitors; for signed-in learners `StartReadinessButton` starts or resumes the check in place, using `pack_id`
  and `readiness` from the practice API, or the date the next check opens during the 7-day wait), sibling topics, canonical URL, `Quiz` (each `Question` with
  `suggestedAnswer` / `acceptedAnswer` and the explanation as `answerExplanation`) and `BreadcrumbList` JSON-LD.
  FAQPage was not used: Google only shows FAQ results for government and health sites.
- The pack page (`GET /api/mock-tests/{slug}` → `practice_domains`) lists the topics; the sitemap lists every
  page (backend `/api/public/sitemap-urls`; those entries load every question of every published pack, so they
  are cached in-process under `PRACTICE_SITEMAP_CACHE` for 10 minutes and invalidated by the admin pack/question
  edit, add, delete and import endpoints).
- Quiz `text` comes from `markdownToText`: inline marks and list markers removed, but code-fence content kept
  verbatim with its line breaks (YAML stays YAML).

## Premium extras on a full exam

- **Ask the AI tutor** under every reviewed question: the question, options, correct answer, the learner's answer and
  our explanation go to the active AI model (Admin → AI Models). Saved per attempt and question (asking again is free);
  30 new questions a day per member (India day), with a friendly message at the limit. The day's slot is taken before
  the AI is called (a placeholder row with an empty answer, inserted under the per-learner advisory lock), so parallel
  requests can't go over the limit; a second request for a question that's being answered gets 409, and a failed AI
  call gives the slot back. Non-members see a locked button and no AI call is made (the endpoint answers 402 before
  anything else).
- **Study plan** after every full exam: domains weakest first (ties: the heavier domain), each linked to up to 3 lessons
  from our published courses (the certification's own courses first), then the **next exam to take** (one not taken
  yet, else the lowest score). Lessons are matched by the AI once per pack for all domains and cached in
  `mock_study_matches` (`matched_by = 'ai'`). Without an AI model, or if the AI call fails, they're matched by keywords
  on lesson and course titles and that is cached too (`matched_by = 'keywords'`); it's matched again (AI first) at most
  once every 24 hours. Matching runs under a per-pack advisory lock, so several first views make one AI call.
  Re-importing a pack clears its cache.

## Where mock tests are placed

- Course page and the lesson **Jobs** tab: a "Practice for <exam>" card when the course is linked to a certification
  with a published pack (Paths & Certifications → the certification's courses). On course completion the card asks
  "Are you <exam> exam-ready?" and offers the readiness check.
- Student dashboard: **Get certified** card with the latest readiness score, or a pack to start with (one tied to their
  courses, else the first pack).
- Job pages: if the job's title, tags or description mention a covered certification (exam code or name, also without
  "Certified"), a small "This role asks for <exam>" link to its readiness check.
- Certification pages, the Learn menu, the homepage Premium tile, `/premium` (a mock test section) and the Premium
  plan's feature list all say mock tests are included in Premium.
- `/mock-tests/<slug>` is public and indexable: exam overview, domains with weights, the full exams, 5 sample questions
  with answers and explanations, "About the exam" (from the certification), FAQ (the certification's own FAQ first,
  then standard questions), related courses, Course and FAQPage structured data. Listed in the sitemap with the
  certifications.

## Adding or updating a question bank

**From admin (simplest):** Admin → Mock Tests → *Import a question bank*, upload the JSON file. Same checks and
behaviour as below.

**From the repository:**

1. Put one JSON file per certification in `backend/app/scripts/data/mock_tests/<certification-slug>.json`.
2. Merge to `main` (it deploys).
3. Run **Actions → Run a course setup script → `import_mock_tests`**.

The importer validates every file first and imports nothing if any question is invalid (the log lists each problem).
A new pack is created **published**. If no certification has `certification_slug` yet, the optional `certification`
object creates it (published); without that object the file is skipped. An existing certification is never changed,
except that `"certification_fill_empty": true` fills its empty fields from the `certification` object.
`"link_courses": ["<course-slug>", …]` adds each course to the certification's prep plan (stage "Exam prep", after
the existing steps) when it isn't linked yet, so the course and lesson pages show the mock-test card; it never
removes or reorders a link. Every import run re-reads every file, so to unlink a course for good take its slug out
of the file too, or the next import links it again.
Re-importing updates the duration, pass mark and domains, and updates the questions of each exam with the same
title **in place by position** (question 1 of the file updates question 1 of the exam, and so on), so question ids
stay the same: past readiness results, checks in progress, attempts' answers and saved AI tutor answers keep working.
Extra questions are added at the end; if the file has fewer questions, the ones past its end are deleted (the import
log says how many) along with their saved tutor answers. Because matching is by position, **don't reorder questions**
in a file once it's live: edit them where they are and add new ones at the end. It never touches price or visibility.

## File format

```json
{
  "certification_slug": "aws-certified-solutions-architect-associate",
  "exam_code": "SAA-C03",
  "certification": {
    "title": "AWS Certified Solutions Architect – Associate",
    "description": "What the certification proves (plain text).",
    "official_url": "https://aws.amazon.com/certification/...",
    "exam_duration": "130 minutes",
    "exam_questions": "65 questions",
    "exam_fee": "USD 150",
    "exam_delivery": "Pearson VUE test centre or online proctored"
  },
  "duration_minutes": 130,
  "pass_percent": 72,
  "domains": [
    {"name": "Design Secure Architectures", "weight": 30},
    {"name": "Design Resilient Architectures", "weight": 26},
    {"name": "Design High-Performing Architectures", "weight": 24},
    {"name": "Design Cost-Optimized Architectures", "weight": 20}
  ],
  "exams": [
    {
      "title": "Practice Exam 1",
      "questions": [
        {
          "type": "single",
          "domain": "Design Secure Architectures",
          "prompt": "Markdown: `code`, **bold**, lists, fenced code blocks.",
          "options": ["A", "B", "C", "D"],
          "correct": [2],
          "explanation": "Why C is right and why the others are wrong (Markdown).",
          "references": [{"title": "Amazon S3 Block Public Access", "url": "https://docs.aws.amazon.com/..."}]
        },
        {
          "type": "multiple",
          "choose": 2,
          "domain": "Design Resilient Architectures",
          "prompt": "... (Choose two.)",
          "options": ["A", "B", "C", "D", "E"],
          "correct": [0, 3],
          "explanation": "...",
          "references": []
        }
      ]
    }
  ]
}
```

Rules:
- `correct` holds 0-based option indexes.
- `single` has exactly one correct index. `multiple` needs `choose` equal to the number of correct indexes and is
  scored all-or-nothing.
- `domain` must be one of `domains[].name`.
- Reference URLs and `certification.official_url` must be `https://`.
- `certification_fill_empty` (optional, `true`/`false`): with a `certification` object, fills only the empty fields
  of an existing certification (never the title, never a field that already has a value); the log line starts
  with `FILL`. Without it an existing certification is never changed.
- `link_courses` (optional, a list of course slugs): links each course to the certification if it isn't linked
  (log line `LINK`); an unknown slug only logs `WARN`, it doesn't stop the import.
- `certification` is optional; when present it needs a `title`, and only the fields above are allowed (text, up to the
  column lengths: title 255, official_url 1024, exam_duration 100, exam_questions 150, exam_fee 100, exam_delivery 150).

## Scoring

A question counts as correct only if exactly the right options are chosen. The percentage is correct ÷ total, and the
pass mark is `pass_percent` (72 by default). The "scaled score" shown is percent × 10 on AWS's 100–1000 scale (720 =
pass); it is an estimate, since AWS's real scaling isn't public. Results are broken down by domain.

The timer is the server's deadline. Answers save as the learner goes, and an attempt (full exam or readiness check) is
graded automatically once time runs out. Full-exam retakes are unlimited.
