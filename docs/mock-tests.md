# Mock tests

Paid, timed practice exams per certification (e.g. AWS SAA-C03). Models: `backend/app/models/mock_test.py`; API: `backend/app/api/routes/mock_tests.py`; pages: `/mock-tests`, `/mock-tests/<certification-slug>`, `/mock-tests/attempt/<id>` (the exam), `/mock-tests/result/<id>`; admin: **Admin → Learning → Mock Tests**: price, time, pass mark and show/hide; each pack's exams, buyers, attempts and scores; browse, edit, add and delete questions; and import a question bank.

## Adding or updating a question bank

**From admin (simplest):** Admin → Mock Tests → *Import a question bank*, upload the JSON file. Same checks and behaviour as below.

**From the repository:**

1. Put one JSON file per certification in `backend/app/scripts/data/mock_tests/<certification-slug>.json`.
2. Merge to `main` (it deploys).
3. Run **Actions → Run a course setup script → `import_mock_tests`**.

The importer validates every file first and imports nothing if any question is invalid (the log lists each problem). A new pack is created published, at ₹499. Re-importing updates the duration, pass mark and domains, and replaces the questions of each exam with the same title. It never touches price or visibility.

## File format

```json
{
  "certification_slug": "aws-certified-solutions-architect-associate",
  "exam_code": "SAA-C03",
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
- `single` has exactly one correct index. `multiple` needs `choose` equal to the number of correct indexes and is scored all-or-nothing.
- `domain` must be one of `domains[].name`.
- Reference URLs must be `https://`.

## Scoring

A question counts as correct only if exactly the right options are chosen. The percentage is correct ÷ total, and the pass mark is `pass_percent` (72 by default). The "scaled score" shown is percent × 10 on AWS's 100–1000 scale (720 = pass); it is an estimate, since AWS's real scaling isn't public. Results are broken down by domain.

The timer is the server's deadline. Answers save as the learner goes, and an attempt is graded automatically once time runs out. Retakes are unlimited.
