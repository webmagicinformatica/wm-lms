# Welcome: how this course follows the GH-200 exam guide

You open the GH-200 exam guide and find a long list of skills: triggers, expressions, runners, policies, tokens, custom actions. Each one looks reasonable on its own. The hard part is knowing where to start, how much time each area deserves, and how you will know you are ready.

The GitHub Actions (GH-200) Exam Prep course is built directly on that exam guide. This page shows how its sections map to the exam domains, and how the lessons, labs, quizzes and mock exam work together.

## What GH-200 measures

GH-200 is the GitHub Actions certification exam. Its study guide groups the skills it measures into five **domains**. A domain is one area of the exam, and its **weight** is the share of the exam's questions that come from that area.

| Tag | Domain | Weight |
|---|---|---|
| D1 | Author and manage workflows | 20-25% |
| D2 | Consume and troubleshoot workflows | 15-20% |
| D3 | Author and maintain actions | 15-20% |
| D4 | Manage GitHub Actions for the enterprise | 20-25% |
| D5 | Secure and optimize automation | 10-15% |

Two things stand out:

- **D1 and D4 carry the most weight.** Together they make up between 40 and 50 percent of the exam.
- **D5 is the smallest, but it overlaps.** Security topics such as secrets and token permissions also appear in D1 and D4.

These weights come from the version of the study guide this course was built on. GitHub updates the guide from time to time, so check the official GH-200 page on Microsoft Learn before you plan your study or book the exam. Exam logistics, such as delivery options, scoring and retakes, are covered when we look at how certification exams work.

## How the sections map to the domains

The sections follow the domains in order. Each domain section is named after the domain it covers, so you always know which part of the exam you are studying. Larger domains get more than one section.

| Section | Domain |
|---|---|
| Getting ready for GH-200 | Exam orientation |
| Domain 1: Triggers and workflow settings | D1 |
| Domain 1: Jobs, contexts, expressions and matrix | D1 |
| Domain 1: Passing data, caching and reporting | D1 |
| Domain 2: Consume and troubleshoot workflows | D2 |
| Domain 3: Author and maintain actions | D3 |
| Domain 4: Runners for the enterprise | D4 |
| Domain 4: Reuse and governance across the organization | D4 |
| Domain 5: Secure automation | D5 |
| Domain 5: Optimize and ship | D5 |
| Final review and mock exam | All five |

Every lesson also carries **domain tags** such as D1 or D5. Some lessons carry two tags because the topic belongs to both domains. For example, choosing between `pull_request` and `pull_request_target` is a workflow authoring skill (D1) and a security skill (D5). When you review a weak domain, the tags help you find every lesson that touches it, not only the lessons in that domain's sections.

## How lessons, labs, quizzes and the mock exam fit together

Inside each domain section, the pieces build on each other:

1. **Lessons.** Short narrated videos, each teaching one idea, with written notes like these.
2. **Guided lab.** Most sections have one. You practise on the course sample Node.js API in your own free GitHub account and a free organization. Some labs use a Codespace. No cloud account is needed.
3. **Section quiz.** Every section ends with a 10-question quiz. The questions are mostly scenarios, like the real exam, and each answer comes with an explanation.
4. **Final review.** The last section has two rapid reviews of the traps candidates fall into most, and a mock exam walk-through that explains 20 questions across all five domains, weighted like the real exam.

The labs are designed to fit free GitHub accounts and free Codespaces hours. Free allowances change, so check the current GitHub billing documentation if you are unsure. Setting up your account, organization and Codespace is covered when we set up the practice environment.

## Worked example: following one skill through the course

Take one skill from the exam guide: **runner groups**, which control which repositories can use which self-hosted runners.

1. The exam guide places runner groups under **D4**, Manage GitHub Actions for the enterprise.
2. So you study them in the section **Domain 4: Runners for the enterprise**.
3. The lesson on runner groups, networking and IP allow lists explains the idea.
4. The lab has you create a runner group limited to one repository, then watch a job from another repository stay queued.
5. The section quiz checks the idea with a scenario, and the mock exam tests it again later.

One skill, four chances to get it right: you hear it, you do it, you answer a question on it, and you meet it again under exam conditions.

## Should you take CI/CD with GitHub Actions first?

The two courses share most of their lessons. The difference is the order and the extra exam material.

| CI/CD with GitHub Actions first | Start with GH-200 Exam Prep |
|---|---|
| You have never written a workflow | You already write workflows |
| Builds skills step by step | Organised by exam domain |
| Then skip to quizzes and labs here | Watch the lessons in domain order |

Either way, you need Git basics: cloning, committing, branching and pushing. If you finished CI/CD with GitHub Actions, you can skip the lessons you have already watched and go straight to the quizzes and labs in each section, plus the lessons that are new to this course.

## Try it

1. Search Microsoft Learn for the GH-200 exam page and open its study guide.
2. Find the skills measured list and compare the domain weights with the table above. Note any differences.
3. For each domain, rate yourself from 1 (new to it) to 3 (confident).
4. Mark the sections for your weakest domain with the highest weight. Plan to start there after the setup lessons.
5. Decide whether you need CI/CD with GitHub Actions first, using the comparison table.

Nothing was created, so there is nothing to clean up.

## Common mistakes

- **Studying only the familiar domain.** Many candidates spend most of their time on workflow syntax and under-study D4 enterprise topics.
- **Treating weights as fixed.** The study guide changes; always check the official page before you plan.
- **Skipping the labs.** Scenario questions are much easier when you have seen the behaviour yourself.
- **Using the mock exam too early.** It works best after the domain sections, as a check that finds your gaps.

## Key terms

- **GH-200:** the GitHub Actions certification exam.
- **Domain:** one area of skills measured by the exam.
- **Weight:** the share of the exam's questions that come from a domain.
- **Domain tag:** a label such as D1 on a lesson, showing which domain it supports.
- **Section quiz:** the 10-question quiz at the end of each section.
- **Mock exam walk-through:** a set of exam-style questions across all domains, each explained.
