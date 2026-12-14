# The GH-200 exam guide, domain by domain

You open the official skills list for the GH-200 exam for the first time. It is pages of short bullet points. Some bullets name a single YAML key. Others describe a whole situation, such as sharing runners between teams. Reading it top to bottom does not tell you what to study first.

This lesson walks through the five domains. For each one, you will see what it really asks you to do, which skills are facts to memorise and which need judgement, where the domains overlap, and which docs pages to keep open while you study.

## The five domains and their weights

The study guide groups every skill into five domains. Each domain has a weight range: roughly how much of the exam it covers. The weights below come from the guide used to plan this material (skills measured as of January 2026). GitHub updates the guide often, so check the official GH-200 page on Microsoft Learn before you book.

| Domain | Weight | What it asks you to do |
|---|---|---|
| D1 Author and manage workflows | 20-25% | Write workflows: triggers, jobs, contexts, expressions, matrices, outputs, artifacts, caching |
| D2 Consume and troubleshoot workflows | 15-20% | Read logs, use debug logging, re-run jobs, use templates, read workflows you did not write |
| D3 Author and maintain actions | 15-20% | Build JavaScript, Docker container and composite actions, write their metadata, version and release them |
| D4 Manage GitHub Actions for the enterprise | 20-25% | Run runners and runner groups, set organization policies, share reusable workflows, manage secrets at scale, audit |
| D5 Secure and optimize automation | 10-15% | Limit token permissions, use OIDC, prevent script injection, gate deployments, cut wasted minutes |

D1 and D4 carry the most weight. D5 carries the least, but its topics also appear inside questions from other domains.

## Recall skills and scenario skills

As you read each skill, sort it into one of two kinds.

**Recall skills** have one right fact you can memorise: syntax, defaults and names. Examples:

- artifacts are kept for 90 days by default
- the default job timeout is 360 minutes
- `schedule` cron expressions run in UTC
- an `if:` condition can leave out the `${{ }}` wrapper
- every `run` step in a composite action needs `shell`
- step debug logging is switched on with `ACTIONS_STEP_DEBUG`

**Scenario skills** ask for the best choice in a situation. Examples:

- which trigger fits a requirement
- composite action, reusable workflow or starter workflow for a team
- `pull_request` or `pull_request_target` for fork contributions
- how to design runner groups so each team uses only its own runners
- a fine-grained personal access token or a GitHub App for cross-repository access

They need different study. Recall sticks with flashcards and the docs reference pages. Judgement comes from labs, and from explaining why each wrong option fails.

## Where domains overlap

A question is labelled with one domain, but it can draw on facts from another.

- **Secrets:** D4 asks you to store and scope them, for example an organization secret shared with selected repositories. D5 asks you to keep them safe: least-privilege tokens, OIDC instead of stored cloud keys, and no leaks in logs.
- **Templates:** D2 asks you to use a starter workflow. D4 asks you to publish one in the organization's `.github` repository, in the `workflow-templates/` folder.
- **Runners:** D4 asks you to set them up and control access. D2 asks you to troubleshoot jobs that never start.
- **Caching:** D1 asks how to write a cache step. D5 treats caching as a way to save minutes.
- **Reusable workflows:** D1 covers writing one. D4 covers sharing one across an organization.

## The skills people often under-study

Two areas catch many candidates, because people who use Actions every day rarely touch them.

**Enterprise runner management (D4).** Study:

- runner groups and which repositories can use them
- labels in `runs-on` and how they select a runner
- ephemeral runners that take one job and are removed
- running the runner as a service, proxy settings and automatic updates
- the `_diag` folder of logs on the runner machine
- when offline runners are removed (check the current documentation for the period)

**Action metadata (D3).** Know the fields of an `action.yml` file (`name`, `description`, `inputs`, `outputs`, `runs`, `branding`), the values `runs.using` accepts, how inputs and outputs are declared, and what `branding` is for. These are recall questions and easy points to lose.

## Worked example: one question, two domains

A job uses `runs-on: [self-hosted, lab]`. On the Runners settings page, the runner shows as Idle, yet the job stays in Queued.

1. **D4 check:** is the repository allowed to use the runner group that holds this runner? If not, no runner will take the job.
2. **D4 check:** do the labels in `runs-on` match the runner's labels exactly? A job needs a runner that has every label it lists.
3. **D2 check:** if both look right, read the runner's `_diag` logs to see whether the job was ever offered.

The question sits in one domain, but you need facts from two to answer it.

## Docs pages to bookmark

All pages are on docs.github.com under GitHub Actions. Page titles change from time to time, so search by topic if a bookmark moves.

| Domain | Topics to bookmark |
|---|---|
| D1 | Workflow syntax reference, events that trigger workflows, contexts, expressions |
| D2 | Monitoring and troubleshooting workflows, debug logging, the `gh run` commands |
| D3 | Metadata syntax for actions, workflow commands, publishing actions |
| D4 | Self-hosted runners, runner groups, organization Actions policies, reusable workflows |
| D5 | Security guides for Actions, OIDC, `GITHUB_TOKEN` permissions |

## Try it

1. Open the official GH-200 page on Microsoft Learn and open the study guide.
2. Copy the skills into a spreadsheet with these columns: Domain, Skill, Type, Confidence, Lesson.
3. For each skill, set Type to `Recall` or `Scenario`.
4. Set Confidence from 1 (new to me) to 3 (I could teach it).
5. Mark skills that appear in more than one domain.
6. Sort by Confidence, then by domain weight. The top rows are your first study list. Keep the sheet for your study plan.

## Exam tips

- Expect facts to cross domain lines: a D4 runner question may need D2 troubleshooting knowledge, and a D4 secrets question may need D5 security knowledge.
- Memorise stable defaults: artifact retention of 90 days, a default job timeout of 360 minutes, and cron in UTC.
- In scenario questions, find the requirement that decides (least privilege, cross-platform, one central update) before you read the options.
- Do not skip D3 action metadata and D4 runner operations, even if you write workflows every day.
- Re-check the official skills list before your exam; weights and wording change.

## Key terms

- **Domain:** a group of related skills in the exam guide, with a weight range.
- **Weight:** the approximate share of the exam a domain covers.
- **Recall skill:** a skill with one memorisable answer, such as a default or a key name.
- **Scenario skill:** a skill that asks you to choose the best option for a situation.
- **Runner group:** a set of self-hosted runners with controlled repository access.
- **Action metadata:** the `action.yml` file that defines an action's inputs, outputs and how it runs.
