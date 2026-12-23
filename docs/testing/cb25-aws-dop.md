# CB25 AWS Certified DevOps Engineer – Professional (DOP-C02) Exam Prep: test report (23 Dec 2026)

**What was built:** the course `aws-devops-engineer-professional-exam-prep` in `wm-content`, filling an empty
Coming-soon shell. A new DOP-C02 mock-test pack was built with it.

- **Size:** 18 sections, 95 lessons, 15 labs and 18 quizzes (180 questions).
  - Each new lesson has `lesson.md` notes and an English `video.json`. There is no Hindi narration.
- **Practice exams:** two 75-question exams (17/13/11/11/10/13 by domain), 180 minutes, about 1 in 6 multiple-answer.
- **Lessons:**
  - 33 new shared lessons, `aws-devops.01`–`.33`, written course-neutral and registered in
    `generator/inputs/aws-associate-shared.md` (wm-content #49). CB24 (SAP-C03) reuses 7 of them.
  - 4 lessons belong to this course only: exam overview, service drill, Domains 1–3 review, Domains 4–6 review.
  - 58 reused from the library (`aws-dev`, `aws-ops`, `aws-iam`, `aws-security`, `aws-net`, `aws-db`, `core-exam`)
    and 13 Security Specialty lessons.
- **Narration length:** every new lesson has at least 550 spoken words (target 650–1,000).
- **Labs:** 15 labs in the learner's own AWS account (us-east-1, console and AWS CloudShell), each with a cost note
  and clean-up. No NAT gateways, database instances, EKS clusters or Transit Gateway.
- **Exam source:** the DOP-C02 exam guide (HTML) and certification page, read on 23 Dec 2026, transcribed to
  `generator/inputs/exam-guides/` with a current-state list (OpsWorks, Incident Manager, CodeGuru Security,
  CodeConnections, ECS native blue/green and linear/canary, X-Ray SDK, CloudTrail Lake, Security Hub CSPM).

**Written in the session, not by the Claude API.** No API key; at most one subagent at a time; everything saved with
`tools/ingest_answers.py` (same `check` and `save` code as the API path). No paid Curriculum or `mock` run.

**PRs:** wm-content #49 (shared keys), #60 (course, labs, quizzes, mock source); wm-lms: this PR (plan v68, tracker,
CHANGELOG, mock pack).

## Learner records

`course_learner_records` (run 51351615000): Coming soon, ₹0, no sections, lessons, quizzes or labs, 0 enrolments,
0 orders, no learner records. Nothing to replace.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer .renderer` | **0 errors, 0 warnings** |
| `python3 -m tools.curriculum check aws-devops-engineer-professional-exam-prep` | **0 problems** |
| `python3 -m unittest discover -s tools/tests -t .` | **OK** (4 skipped) |
| PR #60 "Library checks" and "Import to the site" (dry run) | **pass**; would add 18 sections, 37 new lessons, 58 shared by key, 15 labs, 18 quizzes |
| Mock pack links | 199 checked, 1 dead OpsWorks FAQ link dropped (the question keeps another reference) |

## Independent reviews

1. **Content, sections 1–9** (45 lessons, quizzes 01–09, labs 02–09): 1 high, 7 medium, 12 low. Fixed: cfn-init
   `dnf` key (unsupported) → `yum`; SysOps → CloudOps Engineer naming; CodeDeploy config name and service role; Inspector
   SBOM export added; lab 02 clean-up (artifact bucket, policies, log group); exam-tip wording moved out of shared
   notes; Security Hub CSPM naming; `cdk synth` does not run tests; SAM transform name; PARALLEL execution mode;
   CodeBuild RETRY; Synthetics Java runtime; runbook step name; `ec2messages` for older agents; registry-level scan on
   push; quiz 09 "lowest latency"; launch template `$Latest`/`$Default`; lab 08 existing inventory association.
2. **Content, sections 10–18** (50 lessons, quizzes 10–18, labs 10–17): 1 high, 4 medium, 5 low. Fixed: quiz 17 Q1 and
   the D4–6 review no longer recommend CloudTrail Lake (closed to new customers); EventBridge needs a logging trail
   (`aws-ops.11`); lab 17 now creates the rule before the first sample findings; quiz wording (warm standby, access log
   group, external ID); Parameter Store RAM sharing; lab clean-ups (13, 11) and an IAM propagation note (15); notes
   now carry the commands the narration shows (`aws-devops.21`, `.23`).
3. **Shared-lesson outros:** 13 reused Security Specialty lessons had "Next, we'll look at …" outros in their own
   course order. They now end with a takeaway and no next pointer, and two "the lab that follows" lines are generic.
4. **Mock pack accuracy** (all 150 questions): **no wrong or debatable keys**; structure clean (every "Choose two" has
   5 options and 2 keys; keys spread evenly). 3 medium and 7 low explanation fixes applied (EBS encryption by default is
   not a declarative-policy attribute; DynamoDB on-demand doubling and warm throughput; EventBridge retry defaults;
   managed vs automatic rotation; Access Analyzer organization analyzer; multi-Region keys; NACLs and countries; SNS
   body filtering; two prompts clarified).

## Still to do (tracked in CB25-06…11)

Import on merge of #60, renderer sync and renders, no-course-name check and stills, `import_mock_tests`, live checks
(desktop 1440 and iPhone 13: course page, a lesson, a lab, the pack page), publish at ₹149.
