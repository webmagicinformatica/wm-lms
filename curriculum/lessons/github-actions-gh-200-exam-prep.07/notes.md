# Mock exam walk-through: 20 questions explained

You have studied all five domains. Now a question gives you four options, and two of them look right. How do you decide which one to pick? This walk-through gives you a routine for every question. It then applies that routine to 20 exam-style questions spread across the GH-200 domains. Each answer names the deciding keyword and says why the most tempting wrong option fails.

## A routine for every question

1. **Read the scenario and the ask** before you look at the options.
2. **Find the deciding keyword.** This is the word or phrase that rules out every option but one, such as *only*, *temporarily* or *without stored keys*.
3. **Strike each distractor with a reason.** A distractor is a plausible wrong option. It usually solves a nearby problem, not the one in front of you.
4. **If two options still look right, reread the ask.** One of them usually answers a slightly different question.
5. **Log every miss or guess** in a gap list.

## How the 20 questions are weighted

The set follows the domain weights in the exam guide, so the heaviest domains get the most practice.

| Domain | Exam guide weight | Questions here |
|---|---|---|
| D1 Author and manage workflows | 20-25% | 5 |
| D2 Consume and troubleshoot workflows | 15-20% | 4 |
| D3 Author and maintain actions | 15-20% | 3 |
| D4 Manage GitHub Actions for the enterprise | 20-25% | 5 |
| D5 Secure and optimize automation | 10-15% | 3 |

Weights change from time to time. Check the official GH-200 page on Microsoft Learn before you plan your final week. The real exam's length and format are on that page too. This set is practice, not a copy of the exam.

## The 20 questions

Cover the last three columns, answer each scenario, then check your answers.

### D1: Author and manage workflows

| # | Scenario | Keyword | Answer | Why the tempting option fails |
|---|---|---|---|---|
| 1 | Pushes that change only files in `docs/` must not start CI | only docs | `paths-ignore: ['docs/**']` on `push` | `branches-ignore` filters branch names. An `if:` on a step still starts the run and uses minutes. `push` has no activity types |
| 2 | A manual run needs a drop-down of three regions | drop-down | `workflow_dispatch` input with `type: choice` and `options` | `type: string` accepts any text |
| 3 | Two quick pushes to one branch; only the newest run should continue | newest | `concurrency` group per ref with `cancel-in-progress: true` | `fail-fast` stops other matrix jobs, not older runs |
| 4 | Count the jobs in the matrix below | new value | 4 jobs | 5 forgets the exclude |
| 5 | A failing step has `continue-on-error: true`; give its `outcome` and `conclusion` | continue-on-error | outcome `failure`, conclusion `success` | `conclusion` is the result after `continue-on-error` applies |

### D2: Consume and troubleshoot workflows

| # | Scenario | Keyword | Answer | Why the tempting option fails |
|---|---|---|---|---|
| 6 | You want more step detail without editing the workflow | without editing | Re-run with debug logging, or set `ACTIONS_STEP_DEBUG` to `true` | `ACTIONS_RUNNER_DEBUG` adds runner diagnostic logs, not step detail |
| 7 | One of six matrix jobs fails on a flaky network call | only that job | Re-run failed jobs | Re-running all jobs repeats five passing jobs and spends minutes |
| 8 | Pause a nightly workflow for two weeks and keep its history | pause | Disable it in the UI or with `gh workflow disable` | Deleting the file removes it, so you must restore it to resume |
| 9 | Thirty repositories run the same CI; fixes must reach all of them from one place | one place | A reusable workflow called with `workflow_call` | A starter workflow is copied, so later fixes don't reach the copies |

### D3: Author and maintain actions

| # | Scenario | Keyword | Answer | Why the tempting option fails |
|---|---|---|---|---|
| 10 | An action must run on Linux, Windows and macOS runners | all three | JavaScript action | Docker container actions run on Linux runners only |
| 11 | A composite action fails because a `run` step has no `shell` | composite | Add `shell:` to every `run` step | The caller's `defaults.run.shell` does not apply inside the action |
| 12 | Users on `@v1` should get a bug fix with no change | no change | Release `v1.0.1` and move the `v1` tag to it | Asking users to switch to `@v1.0.1` means editing every workflow |

### D4: Manage GitHub Actions for the enterprise

| # | Scenario | Keyword | Answer | Why the tempting option fails |
|---|---|---|---|---|
| 13 | Only the payments team's repositories may use a set of self-hosted runners | may use | Runner group with selected-repository access | A label only targets a runner; it doesn't limit which repositories can use it |
| 14 | A public repository wants a self-hosted runner for fork pull requests | public, forks | Use GitHub-hosted runners for that work | Anyone who opens a pull request could run code on your machine |
| 15 | A job with `runs-on: [self-hosted, lab]` stays Queued | Queued | No online runner the repository can reach has all those labels | Missing permissions cause failures after a job starts, not a queue |
| 16 | Allow only GitHub-created actions plus one named action | only, plus one | Organization Actions policy with GitHub-created actions and the listed action | A ruleset requires checks; it doesn't choose which actions may run |
| 17 | A reusable workflow needs every caller secret without listing them | without listing | `secrets: inherit` in the caller | Reusable workflows don't get the caller's secrets automatically |

### D5: Secure and optimize automation

| # | Scenario | Keyword | Answer | Why the tempting option fails |
|---|---|---|---|---|
| 18 | An issue workflow runs `echo "${{ github.event.issue.title }}"` | title in `run:` | Pass it through `env:` as `TITLE` and use `"$TITLE"` | Quotes don't help: the expression is filled in before the shell runs |
| 19 | Deploy to a cloud with no stored keys | no stored keys | OIDC with `id-token: write` and a federated trust | A key stored as a secret is still a long-lived credential |
| 20 | A release job creates a GitHub Release with `GITHUB_TOKEN` | creates a release | `permissions: contents: write` on that job | `packages: write` is for pushing to GitHub Container Registry |

For question 18, a read-only token limits the damage, but the injection is still there. With `env:`, the shell treats the title as data, not as part of the command.

## Worked example: counting matrix jobs

Question 4 uses this workflow:

```yaml
name: matrix-count
on: push
jobs:
  test:
    runs-on: ${{ matrix.os }}
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: [20, 22]
        exclude:
          - os: windows-latest
            node: 20
        include:
          - os: ubuntu-latest
            node: 24
    steps:
      - run: echo "${{ matrix.os }} node ${{ matrix.node }}"
```

- **Base:** two operating systems times two Node versions makes four combinations.
- **exclude** removes one, Windows with Node 20. That leaves three.
- **include** asks for Node 24, a value that isn't in the matrix. It can't merge into an existing combination, so it adds a new one.

The answer is **4 jobs**. Five forgets the exclude. Three treats the include as a change to an existing job.

## Build your gap list

Each miss or guess becomes one line: the question, the domain, the answer you chose and the exact fact you lacked.

```text
Q4 - D1 - chose 5 - include with a new value adds a new combination
Q15 - D4 - chose permissions - Queued means no reachable runner has all the labels
```

When one domain collects several lines, that's where your next study hours go. Go back to the lesson on that topic, redo its lab step if it has one, and try the question again.

## Try it

1. Copy the 20 scenarios into a text file, without the answers.
2. Answer them in one sitting. Mark every guess with `?`.
3. Check against the tables. For each miss or guess, write the deciding keyword and why your choice failed.
4. Add one gap-list line per miss or guess, tagged by domain.
5. Use the set twice: once cold, to find your gaps, and once after you've re-studied, to check they're closed.
6. Clean up: nothing was created in GitHub. Keep your gap list for your mock test review.

## Exam tips

- Underline qualifiers such as *only*, *all*, *without* and *temporarily*; they usually decide the answer.
- Watch for options that are true facts but answer a different question, such as `fail-fast` in a question about older runs.
- In matrix questions, apply `exclude` first, then check whether each `include` merges or adds a new job.
- In security questions, prefer the option that removes the risk over one that only limits the damage.

## Key terms

- **Deciding keyword**: the word or phrase in a scenario that rules out every option but one.
- **Distractor**: a plausible wrong option, often correct for a nearby problem.
- **Gap list**: a log of missed or guessed questions, with the domain and the fact you lacked.
- **Domain weight**: the share of the exam a domain carries, as stated in the exam guide.
