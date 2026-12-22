# CB3 AWS Certified AI Practitioner (AIF-C01) Exam Prep: test report (22 Dec 2026)

**What was built:** the whole `aws-certified-ai-practitioner-exam-prep` course in `wm-content`: 13 sections,
75 lessons, 16 labs and 13 quizzes (130 questions). Each lesson has `lesson.md` notes and an English `video.json`.
There is no Hindi narration (owner decision, as for CB2). There are also two 65-question practice exams.
- **Lessons:** 18 are reused from the library (`core-exam.*`, `core-ai.*`, `core-ai-risk.*`). 13 are new shared
  lessons (`core-ai.07/.08/.11/.12`, `aws-ai.01`–`.09`) and 44 belong to this course only.
- **Labs:** 16 short console labs in the learner's own AWS account (us-east-1), each with a cost note and clean-up
  steps. Four of them build one help-desk assistant (07-2 → 08-1 → 11-1 → 12-2), and 12-2 deletes everything.
- **Exam source:** sections follow the five domains (20/24/28/14/14 %) of the official AIF-C01 exam guide, rev 1.2
  (29 Oct 2026), transcribed to `generator/inputs/exam-guides/`.

**Written by the Claude API** through the wm-content Curriculum workflow:
- Content, run 51120116132 (Batch API): 86/86 items for **US$11.32** (lessons $9.46, labs $0.98, quizzes $0.88).
  The dry run estimated $10.47.
- Mock tests, run 51131661241: 10 calls for **US$3.81** (the dry run estimated $4.46).

**PRs:**
- wm-lms: #230 (plan, BLUEPRINT v32), #234 (`link_courses` in the mock-test importer), #235 (AIF-C01 pack), and
  this report.
- wm-content: #18 (course), #20 (mock stage options, AIF-C01 spec and pack).
- wm-course-renderer: #81 (12 reused jobs set to `course_title: ""`), #82 (57 new jobs), #83 (`jobs/order.txt`).

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py` (with renderer `validate-jobs --strict`) | **0 errors, 0 warnings**, before and after the review fixes |
| `python3 -m tools.curriculum check <slug>` | 0 problems |
| `build-bundle` | 13 sections, 75 lessons, 13 quizzes (130 questions), 16 labs |
| Unit tests | 98 OK (4 skipped); `tools.tests.test_mock` 9 OK |
| Renderer `validate-jobs` | 546 scripts after the run, then 692 job files: 0 problems |
| CI on #18 and #20 ("Library checks", "Import to the site" dry run) | green |

## Import

- **Before:** the live course was an empty Coming-soon shell (0 sections). No learner records were in the way, and
  nothing was replaced.
- **Import dry run on #18:** it would add 13 sections, 57 new lessons, 18 shared lessons, 16 labs and 13 quizzes,
  and remove nothing.
- **Import on merge (run 51126862133):** `updated`, with the same counts. The live catalogue shows 75 lessons, and
  the 18 reused lesson ids are exactly the expected ones. The course stays **Coming soon**.
- **Renderer sync (run 51127013336):** wm-course-renderer #82 added 57 English job files and no Hindi. Renderer CI
  passed and the PR was merged. #83 moves the course second in `jobs/order.txt`.
- **Claims:** `claim_video_lessons aws-certified-ai-practitioner-exam-prep` (run 51129960442) claimed 57 lessons.

## Every video names this course or no course (P10-41/42, CB3-07)

- **Before:** 12 of the 18 reused lessons had a renderer job whose `course_title` named GH-200 or GH-300; the other
  6 were already `""`.
- **Fix:** wm-course-renderer #81 set those 12 to `""`. Then `rerender_video_lessons` ran: dry run 51130067889 (would
  claim 12 of 12), then `--apply` in run 51130203432 (claimed 12 of 12).
- **Stills:** opening (2 s) and end (last second) stills of all 18 reused jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2,<end> --no-voice`.
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - End cards say "Thanks for learning with us / See you in the next lesson".
  - No course name appears.
  - A search of the 18 narrations and scene texts for `this course|GH-\d+|Copilot|GitHub Actions|exam prep|next section`
    found nothing.

  ![Reused lessons, stills 1](screenshots/cb3-reused-stills-1.png)
  ![Reused lessons, stills 2](screenshots/cb3-reused-stills-2.png)
- **Every lesson's job `course_title`:** all 75 are `""`.

| # | Section | Lesson | Job file | `course_title` |
|---:|---|---|---|---|
| 1 | Start here: the AIF-C01 exam and your AW | The AIF-C01 exam: five domains, 65 questions, 90 minutes | `aws-certified-ai-practitioner-exam-prep/001-2c6f7a38-8918-4ce4-ab0b-801643c63afa.json` | "" |
| 2 | Start here: the AIF-C01 exam and your AW | How certification exams work: formats, scoring and booking | `github-actions-gh-200-exam-prep/002-84bf0a7c-ca3f-4fe4-b04e-c79f4d61bdeb.json` | "" |
| 3 | Start here: the AIF-C01 exam and your AW | Reading an exam guide: domains, weights and objectives | `github-actions-gh-200-exam-prep/003-8cca6439-f058-4e83-925a-88cb669059bd.json` | "" |
| 4 | Start here: the AIF-C01 exam and your AW | Your AWS account for AI labs: budgets, MFA, one Region and B | `aws-certified-ai-practitioner-exam-prep/004-da523cbc-8e27-40ed-a5b5-c368f82aba1d.json` | "" |
| 5 | AI and machine learning basics | AI vs ML vs deep learning vs generative AI | `github-copilot-gh-300-exam-prep/008-9776b062-04a6-413c-a98c-8e56d5f0875e.json` | "" |
| 6 | AI and machine learning basics | Neural networks, computer vision, NLP and agentic AI in plai | `aws-certified-ai-practitioner-exam-prep/006-b1a10c20-f3ef-4947-895d-45c45ca36548.json` | "" |
| 7 | AI and machine learning basics | How machines learn: supervised, unsupervised and reinforceme | `aws-certified-ai-practitioner-exam-prep/007-5ab66ec4-845e-4cb2-80a5-21d7f8a75f08.json` | "" |
| 8 | AI and machine learning basics | Data for AI: labeled and unlabeled, structured and unstructu | `aws-certified-ai-practitioner-exam-prep/008-5dec5202-e1cc-4903-bde7-9de056871a44.json` | "" |
| 9 | AI and machine learning basics | Training vs inference | `github-copilot-gh-300-exam-prep/018-03773c1e-9263-488c-aee0-dc0de410c08f.json` | "" |
| 10 | AI and machine learning basics | Inference options on AWS: real-time, serverless, asynchronou | `aws-certified-ai-practitioner-exam-prep/010-ab7b2209-f01a-4d6b-9948-82caa94f8aaf.json` | "" |
| 11 | AI and machine learning basics | Model fit: overfitting, underfitting, bias and variance | `aws-certified-ai-practitioner-exam-prep/011-ea8eec90-f9b0-4c37-b1c4-028f22c8318e.json` | "" |
| 12 | AI use cases and AWS AI services | When AI helps and when it doesn't: value, cost-benefit and f | `aws-certified-ai-practitioner-exam-prep/012-6f1197d8-f653-45e2-8c37-72844d2e30f3.json` | "" |
| 13 | AI use cases and AWS AI services | Choosing a technique: regression, classification and cluster | `aws-certified-ai-practitioner-exam-prep/013-da26c6ed-25da-4c32-9810-9ef9f68103a9.json` | "" |
| 14 | AI use cases and AWS AI services | AWS AI services for language and speech: Comprehend, Transla | `aws-certified-ai-practitioner-exam-prep/014-b3a7b288-4245-4d7c-a1fb-7172aa5acf0d.json` | "" |
| 15 | AI use cases and AWS AI services | AWS AI services for images, documents and recommendations: R | `aws-certified-ai-practitioner-exam-prep/015-f0650add-a94c-456c-acf2-d0d0e78f16ed.json` | "" |
| 16 | AI use cases and AWS AI services | Traditional ML or a foundation model? Explainability, regula | `aws-certified-ai-practitioner-exam-prep/016-502a02b5-6ddd-4abf-a4c6-da6492a6fccb.json` | "" |
| 17 | The ML lifecycle, SageMaker AI and MLOps | The ML pipeline: from business goal and data to deployment a | `aws-certified-ai-practitioner-exam-prep/017-c3fd5b84-0e50-410a-8a17-d843bb9b43ab.json` | "" |
| 18 | The ML lifecycle, SageMaker AI and MLOps | Amazon SageMaker AI: one place for the ML lifecycle | `aws-certified-ai-practitioner-exam-prep/018-68b0f33f-aff5-4058-9f43-91e2dd59d69c.json` | "" |
| 19 | The ML lifecycle, SageMaker AI and MLOps | Where models come from and how they're served: open models,  | `aws-certified-ai-practitioner-exam-prep/019-3fa869e8-251d-4cf1-9a70-5b26c6c9cffd.json` | "" |
| 20 | The ML lifecycle, SageMaker AI and MLOps | MLOps basics: experiments, repeatable pipelines, monitoring  | `aws-certified-ai-practitioner-exam-prep/020-1d85a04d-a3b0-4ef7-8789-41e496e5dcca.json` | "" |
| 21 | The ML lifecycle, SageMaker AI and MLOps | Measuring a model: accuracy, precision, recall, F1 and busin | `aws-certified-ai-practitioner-exam-prep/021-1b695d25-796f-4556-945f-991fa30835cd.json` | "" |
| 22 | Generative AI concepts | How an LLM writes answers: next-token prediction | `github-copilot-gh-300-exam-prep/009-e8fbfecc-1676-422d-a076-34c3587cdbbf.json` | "" |
| 23 | Generative AI concepts | Tokens and context windows | `github-copilot-gh-300-exam-prep/017-73a494b0-fb8a-4c5b-9b60-63cdbc57037c.json` | "" |
| 24 | Generative AI concepts | Embeddings and vector search | `aws-certified-ai-practitioner-exam-prep/024-1e731cdf-5744-41d7-aa5b-70278ea589f2.json` | "" |
| 25 | Generative AI concepts | Transformers, diffusion and multimodal models: the foundatio | `aws-certified-ai-practitioner-exam-prep/025-e79441f8-c474-43d4-b35d-198b07cbb240.json` | "" |
| 26 | Generative AI concepts | The foundation model lifecycle: data, pre-training, fine-tun | `aws-certified-ai-practitioner-exam-prep/026-3c606e9f-7cf8-44d3-a465-9b683a37f65c.json` | "" |
| 27 | Generative AI concepts | Token pricing and context engineering: what you pay for and  | `aws-certified-ai-practitioner-exam-prep/027-e1fd2242-f0d5-40d9-bc84-85bcc88ff2a5.json` | "" |
| 28 | Generative AI on AWS: capabilities, limi | What generative AI does well, and where it fails | `aws-certified-ai-practitioner-exam-prep/028-3cc5c5c0-d81f-4a34-a92b-27b9f45f4561.json` | "" |
| 29 | Generative AI on AWS: capabilities, limi | Hallucinations and how to catch them | `github-copilot-gh-300-exam-prep/010-ba0a6e82-e520-42c0-82e6-15d1a678fe10.json` | "" |
| 30 | Generative AI on AWS: capabilities, limi | Amazon Bedrock: foundation models as a managed service | `aws-certified-ai-practitioner-exam-prep/030-ade8297d-d93e-492c-a131-81f796270fbd.json` | "" |
| 31 | Generative AI on AWS: capabilities, limi | The AWS generative AI stack: SageMaker JumpStart, Amazon Qui | `aws-certified-ai-practitioner-exam-prep/031-5192f1e1-4f99-4354-8424-37fe1391d727.json` | "" |
| 32 | Generative AI on AWS: capabilities, limi | Bedrock costs: on-demand, batch, provisioned throughput, cro | `aws-certified-ai-practitioner-exam-prep/032-2df27b15-bfa6-41a1-a3d6-cd6c27f04850.json` | "" |
| 33 | Generative AI on AWS: capabilities, limi | Measuring business value: ROI, efficiency, conversion and cu | `aws-certified-ai-practitioner-exam-prep/033-7608c035-0e54-46b9-843b-57e6807bce3d.json` | "" |
| 34 | Building with foundation models: paramet | Choosing a model: quality, speed and cost | `aws-certified-ai-practitioner-exam-prep/034-d67ebf3d-1c58-4a69-9a58-cb52878e00e2.json` | "" |
| 35 | Building with foundation models: paramet | Inference parameters: temperature, top-p, top-k, maximum len | `aws-certified-ai-practitioner-exam-prep/035-ac833215-3d49-40d9-8203-6a9abbf866e9.json` | "" |
| 36 | Building with foundation models: paramet | RAG: answering from your own documents | `aws-certified-ai-practitioner-exam-prep/036-80424132-0953-4517-bcb7-09003d14ee0d.json` | "" |
| 37 | Building with foundation models: paramet | Amazon Bedrock Knowledge Bases and vector stores on AWS | `aws-certified-ai-practitioner-exam-prep/037-f231684f-1cee-4969-8af5-6d98c55027eb.json` | "" |
| 38 | Building with foundation models: paramet | Prompting vs RAG vs fine-tuning | `aws-certified-ai-practitioner-exam-prep/038-725cf022-26bf-4944-a7d7-c50fba08e320.json` | "" |
| 39 | AI agents on AWS | Agents and tool calling | `github-copilot-gh-300-exam-prep/028-9229949a-367e-47cf-8e12-db53f890480e.json` | "" |
| 40 | AI agents on AWS | MCP in one picture | `github-copilot-gh-300-exam-prep/029-a3433a94-becb-4ed1-a25e-a46e44ae2b60.json` | "" |
| 41 | AI agents on AWS | Multi-agent systems: orchestration, communication, memory an | `aws-certified-ai-practitioner-exam-prep/041-f931cbbe-80e6-4ec8-a542-10c60ca74643.json` | "" |
| 42 | AI agents on AWS | Agents on AWS: Bedrock Agents, AgentCore and Strands Agents | `aws-certified-ai-practitioner-exam-prep/042-7ee383f0-d87e-4b80-ad35-fedd95941dda.json` | "" |
| 43 | AI agents on AWS | Business uses of AI agents, and when a simple workflow is be | `aws-certified-ai-practitioner-exam-prep/043-fee286e3-7047-479d-83d7-e62bdb8999f4.json` | "" |
| 44 | Prompt engineering | Prompt basics: the four-part prompt | `github-copilot-gh-300-exam-prep/038-6e131453-3dad-4a9a-aed5-7b25236e8c91.json` | "" |
| 45 | Prompt engineering | Prompt constructs: instructions, context, examples, output f | `aws-certified-ai-practitioner-exam-prep/045-e3618f34-7aa8-4465-a3c8-7a5e7484542f.json` | "" |
| 46 | Prompt engineering | Zero-shot, one-shot, few-shot and chain-of-thought prompting | `aws-certified-ai-practitioner-exam-prep/046-9ca521c4-f4ae-422e-b4c4-97d5f97fedca.json` | "" |
| 47 | Prompt engineering | Prompt injection explained | `github-copilot-gh-300-exam-prep/013-a232b1a3-9757-4673-ac85-0b985c709f27.json` | "" |
| 48 | Prompt engineering | Beyond injection: jailbreaking, hijacking, poisoning and pro | `aws-certified-ai-practitioner-exam-prep/048-8bf924be-6ca2-408f-9db4-79688802b483.json` | "" |
| 49 | Prompt engineering | Amazon Bedrock Prompt Management: templates, variables and v | `aws-certified-ai-practitioner-exam-prep/049-3ada9281-4ee3-4d88-a0ea-ab8342f92dde.json` | "" |
| 50 | Training, fine-tuning and evaluating fou | How foundation models are trained: pre-training, fine-tuning | `aws-certified-ai-practitioner-exam-prep/050-0d890c36-e3ef-4402-a4ff-28a365f87593.json` | "" |
| 51 | Training, fine-tuning and evaluating fou | Fine-tuning methods and data: instruction tuning, domain ada | `aws-certified-ai-practitioner-exam-prep/051-03bdefd6-a9ae-436c-8d8e-a59c8cc5956e.json` | "" |
| 52 | Training, fine-tuning and evaluating fou | Evaluating foundation models: human review, benchmarks and B | `aws-certified-ai-practitioner-exam-prep/052-5be964c8-62de-4335-88ad-8fac2d2cead9.json` | "" |
| 53 | Training, fine-tuning and evaluating fou | FM metrics: ROUGE, BLEU, BERTScore and LLM-as-a-judge | `aws-certified-ai-practitioner-exam-prep/053-61a91962-3ca1-43de-9726-6115f5ce1b75.json` | "" |
| 54 | Training, fine-tuning and evaluating fou | Evaluating RAG apps, agents and workflows against business g | `aws-certified-ai-practitioner-exam-prep/054-c29dc5b9-59f3-41bc-9985-fdd181517b7c.json` | "" |
| 55 | Responsible AI | Responsible AI principles and governance | `github-copilot-gh-300-exam-prep/011-a421b14e-5db9-4106-b6db-0d2d734ef366.json` | "" |
| 56 | Responsible AI | Datasets for responsible AI: inclusive, diverse, balanced an | `aws-certified-ai-practitioner-exam-prep/056-a631c7a1-9dab-487e-bf89-1582c2ac7a37.json` | "" |
| 57 | Responsible AI | Bias and variance in practice: subgroup analysis, human audi | `aws-certified-ai-practitioner-exam-prep/057-ee3b6fe6-59db-48d0-9360-44cd4a499090.json` | "" |
| 58 | Responsible AI | Amazon Bedrock Guardrails: content filters, denied topics, P | `aws-certified-ai-practitioner-exam-prep/058-a40bbd3f-4b26-42fb-a352-5e3f0ad70f9c.json` | "" |
| 59 | Responsible AI | Legal risks of generative AI and choosing a model responsibl | `aws-certified-ai-practitioner-exam-prep/059-178e6bd4-ce4f-4a8f-afbf-a6ed581781e2.json` | "" |
| 60 | Responsible AI | Privacy, bias and copyright: what not to share | `github-copilot-gh-300-exam-prep/012-fb67c932-20c7-486c-85c1-28ecf981ac19.json` | "" |
| 61 | Responsible AI | Transparent and explainable AI: model cards, AI Service Card | `aws-certified-ai-practitioner-exam-prep/061-02f83fe8-a4f8-4a0f-983e-fbeaf4e3f3c0.json` | "" |
| 62 | Security, compliance and governance for  | Securing AI on AWS: shared responsibility, IAM and least pri | `aws-certified-ai-practitioner-exam-prep/062-eeb6dd18-3136-4e5e-9dca-3d3247f60852.json` | "" |
| 63 | Security, compliance and governance for  | Protecting data for AI: encryption, PrivateLink, Macie, Secr | `aws-certified-ai-practitioner-exam-prep/063-dc214585-6be8-466b-8328-b3a961435084.json` | "" |
| 64 | Security, compliance and governance for  | Threats to AI applications: injection, data leakage, toxicit | `aws-certified-ai-practitioner-exam-prep/064-d84346ff-bcde-46f1-a58f-584df5a7dee0.json` | "" |
| 65 | Security, compliance and governance for  | Checking AI's work before you use it | `github-copilot-gh-300-exam-prep/016-2b66f5e9-208c-4cf1-92ef-3e99cb9af2a7.json` | "" |
| 66 | Security, compliance and governance for  | Grounding and hallucination detection: RAG, contextual groun | `aws-certified-ai-practitioner-exam-prep/066-0a94c845-8240-4223-a1ad-ba5ae87270a1.json` | "" |
| 67 | Security, compliance and governance for  | Governance and compliance services: Config, Inspector, Artif | `aws-certified-ai-practitioner-exam-prep/067-6138bfbb-fdf4-4dc6-aae6-c4d73ce16266.json` | "" |
| 68 | Security, compliance and governance for  | Data governance and governance protocols: residency, retenti | `aws-certified-ai-practitioner-exam-prep/068-c6872bee-b5c8-4ef3-bf84-f2ca84a32a3c.json` | "" |
| 69 | Exam strategy and final review | Answering scenario questions: keywords and elimination | `github-actions-gh-200-exam-prep/066-d6af9f45-980a-4dcd-81ad-26d2b8cf10f9.json` | "" |
| 70 | Exam strategy and final review | Picking the right AWS AI service: the AIF-C01 service-matchi | `aws-certified-ai-practitioner-exam-prep/070-05218c82-bc1c-4aad-8e66-d0eaa34c8e39.json` | "" |
| 71 | Exam strategy and final review | Final review: AI, ML and generative AI fundamentals (Domains | `aws-certified-ai-practitioner-exam-prep/071-f35a075c-575f-44a7-936b-cff5ca6c42d6.json` | "" |
| 72 | Exam strategy and final review | Final review: foundation model applications, responsible AI  | `aws-certified-ai-practitioner-exam-prep/072-ea70b880-cd5b-41ca-8f7e-39976a02dbe6.json` | "" |
| 73 | Exam strategy and final review | Using mock tests well: review, gap list and retake | `github-actions-gh-200-exam-prep/070-45f9eec6-15cb-4b5c-811c-5abb135f35c0.json` | "" |
| 74 | Exam strategy and final review | Exam day: online proctoring checklist and time management | `github-actions-gh-200-exam-prep/071-ed5e04f5-0d0a-4a1f-868f-c00ee13e42c7.json` | "" |
| 75 | Exam strategy and final review | After you pass: badge, LinkedIn, resume and renewals | `github-actions-gh-200-exam-prep/072-a84a4e5b-18db-4b04-bacf-b97e7b924c3a.json` | "" |


## Videos

- **New lessons (57):** daily run 51130645055 (limit 100, 100/100 success) rendered 54. Run 51152380767 rendered the
  last 3.
- **wm-content Video report (run 51154509210):** `aws-certified-ai-practitioner-exam-prep`, COMING_SOON. 75 lessons,
  75 keyed, **75 with English video**, 0 Hindi (none planned), 16 labs. Every lesson has video: **yes**.
- **Reused lessons (12):** not re-rendered with `only` runs. As the P10-43 session asked, the normal runs re-render
  them (renderer #80 cutoff), and renderer #84 moves GH-200, GH-300 and DevSecOps right after this course in
  `jobs/order.txt`.
Every one of the 18 reused jobs now has a Blob video published after the `state/rerender.json` cutoff
  (17:28:02Z), rendered from a job with `course_title: ""` by a renderer that ignores `course_title` (#80):
  - **16 republished:**
    - 15 in run 51165427526 (100/100 success), every one `result: published`.
    - `gh-300 038` (`core-ai.06`) in run 51185511515, `result: published`.
  - **gh-300 013** (`core-ai-risk.02`, already `""`) had been republished at 17:36 by run 51122362596.
  - **gh-300 029** (`core-ai.10`) is in run 51165427526's `state/published.json` entry.
  - **Operating note:** a daily run queued while another is running checks out `main` before the running one commits
    `state/published.json`, so it picks the same jobs again. Run 51170044885 did this and was cancelled after about
    2 minutes. Don't pre-queue daily runs.
  - **Stills:** the stills above come from the same job files and the same renderer code, rendered locally. The
    published MP4s are behind login.

## Independent reviews and fixes

**Course content.** Two agents reviewed it, one for sections 1–7 and one for 8–13; neither wrote the content. Every
finding was fixed in #18:
- **Nova Canvas and Reel:** end of life (30 Sep 2026) noted in `.15`, `aws-ai.05` and quiz 05. Legacy-model caveats
  added in `.02` and lab 01-1.
- **DeepRacer:** in the past tense.
- **SageMaker AI domains:** deletion order fixed in `aws-ai.03`, `.12`, `aws-ai.05` and lab 04-1.
- **Shared responsibility:** compliance wording fixed in `aws-ai.04`. `core-ai.07` and `.08` made vendor-neutral.
- **Quizzes:**
  - Six duplicate questions replaced: across quizzes 02/03, 03/06 and 04/06, and 13-Q5 and 13-Q7.
  - Wording fixed in 02-Q8, 06-Q4 and 05-Q7; 09-Q10 strengthened.
- **Labs:**
  - **IAM:** there is no `bedrock:Converse` action, so lab 12-1 names `bedrock:InvokeModel`.
  - **Clean-up:** lab 12-2 now deletes everything the chain created.
  - **Consistent names:** labs 08-1 and 11-1 use the same resource names, the sample phone number is fixed, and
    lab 10-1 has a reference answer.
- **Lessons `.43` and `.44`:** `.43` gained a SageMaker AI tip and `.44` gained objectives 5.1/5.2.

**Mock tests.** Two agents reviewed the 130 questions for accuracy, one per exam:
- **No wrong keys,** no inaccurate explanations and no outdated facts.
- **17 near-duplicates replaced:** 3 in exam 1 and 14 in exam 2, within an exam or across the two. The replacements
  cover objectives no other question tests: Personalize, Lex, Feature Store, transfer learning, tokens, self-attention,
  agent evaluation, cost per interaction, Lake Formation, open-weight licensing, deep learning, custom-model costs,
  anomaly detection and Trusted Advisor.
- **Collisions avoided:** two of the reviewers' exam-1 replacements would have repeated an exam-2 question, so
  different ones were written.
- **Other fixes:** 1 distractor and 1 reference.
- **Checks:** every reference URL loads (HTTP 200), and `mock_import.validate` reports 0 errors.
- **Domain split per exam:** 13/16/18/9/9.

**Importer change (#234).** One agent reviewed it and found no bugs. Its one note, that re-imports restore a link an
admin removed, is now in `docs/mock-tests.md`. Database tests passed locally against a migrated Postgres 16
(4 passed), and CI is green.

## Mock tests live

- **`import_mock_tests` (run 51139752804):**
  - `FILL` added the official URL, duration, questions, fee and delivery to the certification (all were empty).
  - Created a new pack: AIF-C01 › Practice Exam 1 and Practice Exam 2, 65 questions each.
- **API:** `GET /api/mock-tests/for-course/7dc2c0d1-…` returns the AIF-C01 pack (2 exams, 130 questions, pass 70 %),
  so the course is linked to the certification.

## Live check (Playwright, Chromium, logged out)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/aws-certified-ai-practitioner-exam-prep` | Coming soon, the "Practice for AIF-C01" card shows, scrollWidth 1440 = clientWidth, 0 console errors | card shows, 390 = 390, 0 errors |
| `/mock-tests/aws-certified-ai-practitioner` | AIF-C01 pack page, 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| `/certifications/aws-certified-ai-practitioner` | course and practice tests listed, 1440 = 1440, 0 errors | 390 = 390, 0 errors |

![Course, desktop](screenshots/cb3-course-desktop.png)
![Course, iPhone 13](screenshots/cb3-course-iphone13.png)
![Mock-test card, iPhone 13](screenshots/cb3-course-card-iphone13.png)
![Pack page, desktop](screenshots/cb3-pack-desktop.png)
![Pack page, iPhone 13](screenshots/cb3-pack-iphone13.png)
![Certification, desktop](screenshots/cb3-cert-desktop.png)
![Certification, iPhone 13](screenshots/cb3-cert-iphone13.png)

## Open notes

- **YouTube titles:** the renderer's YouTube title field of the 12 reused jobs still names GH-200/GH-300. It has no
  effect, because YouTube upload is off.
- **Reviewer notes left open:**
  - It isn't confirmed whether agent calls appear in Bedrock invocation logs.
  - The fields of the grounding test panel may differ from what the lab describes.
  - Lab 11-1's CLI fallback sets only the prompt-attack filter.

## Published (22 Dec)

- **Decision:** the owner chose ₹149.
- **Publish:** `set_course_price_and_publish aws-certified-ai-practitioner-exam-prep 149 publish`.
  - Dry run 51189502709: price 0.00 → 149 INR, COMING_SOON → PUBLISHED, launch announcement.
  - `--apply` run 51189715465: "saved; 1 launch announcement(s) sent".
- **Live check after the 5-minute public cache:** the course page shows ₹149 and "Log in to enroll", with no "Coming
  soon", on desktop 1440×900 and iPhone 13. scrollWidth equals clientWidth and there are 0 console errors.

![Published, desktop](screenshots/cb3-published-desktop.png)
![Published, iPhone 13](screenshots/cb3-published-iphone13.png)
