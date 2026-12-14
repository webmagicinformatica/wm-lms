# Script injection and untrusted input

Someone opens an issue in your repository. The title looks a little strange: a word, a dollar sign and something in brackets. A minute later, a workflow that reacts to new issues has run that person's command on your runner. No password was stolen and no setting was changed. The workflow file itself let it happen.

This is called **script injection**. It is one of the most common security problems in GitHub Actions workflows, and it is easy to fix once you can spot it.

## What it is and why it matters

Many workflows react to events that anyone can create: a new issue, a comment, a pull request. The event data contains text that the author chose freely, such as the issue title, the body, a branch name or a commit message. You should treat all of this as **untrusted input**.

Script injection happens when that text ends up inside a `run:` step and the shell executes part of it as a command. The command then runs with everything the job can reach: the `GITHUB_TOKEN`, any secrets the job uses, and the network. A real attacker would not run something harmless. They might send your token to a server they control.

## How it works

The key detail is the order in which things happen:

1. Before a step starts, the runner evaluates every expression written as `${{ ... }}`.
2. It pastes the result straight into the script text. It does not escape quotes or special characters.
3. The shell then reads the finished script. It cannot tell which parts you wrote and which parts came from the issue title, so it parses all of it.
4. If the title contains a command substitution such as `$(...)`, or a quote that closes your string early, the shell runs it as code.

## A worked example

Here is a small triage workflow. It runs when an issue is opened and prints the title.

```yaml
name: Triage issue
on:
  issues:
    types: [opened]
permissions:
  contents: read
jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - name: Print title (unsafe)
        run: echo "New issue: ${{ github.event.issue.title }}"
```

Now someone opens an issue titled `test $(uname -a)`. The runner builds this script:

```bash
echo "New issue: test $(uname -a)"
```

Inside double quotes, bash still performs command substitution. So the log does not show the text that was typed. It shows details of the runner's operating system, because the shell ran `uname -a`.

### The fix: pass the value through `env:`

Stop putting untrusted values into the script text. Map the value to an environment variable on the step, then use the variable, in double quotes:

```yaml
      - name: Print title (safe)
        env:
          TITLE: ${{ github.event.issue.title }}
        run: echo "New issue: $TITLE"
```

Now the runner places the title in a variable, not in the code. The shell expands `$TITLE` as plain data and does not parse the result again, so the same title prints exactly as typed: `New issue: test $(uname -a)`.

### Why the quotes matter

Without double quotes around `$TITLE`, the shell splits the value into words and may expand wildcards such as `*`. That can break your script even when nothing is malicious. Note that wrapping the original expression in single quotes is **not** a fix: an attacker can put a single quote in the title too.

| Unsafe | Safe |
|---|---|
| Expression with event data inside `run:` | Value mapped through `env:` |
| Text becomes part of the script | Text stays data in a variable |
| Shell may run attacker code | Shell prints it as typed |

## Where else to look

The same rule applies to every free text field in event data. Common examples:

- `github.event.issue.title` and `github.event.issue.body`
- `github.event.pull_request.title` and `github.event.pull_request.body`
- `github.event.comment.body` and `github.event.review.body`
- `github.event.head_commit.message` and commit author names and emails
- `github.head_ref` and `github.event.pull_request.head.ref` (branch names)

The GitHub documentation on security hardening for Actions keeps a fuller list.

It also applies inside your own **composite actions**. An input written as `${{ inputs.name }}` directly in a `run:` step is just as injectable, so map it through `env:` there too.

## Prefer vetted actions

Where you can, prefer a vetted action that receives the value as an input through `with:`, instead of building a shell command yourself. Read the action's source to check that it handles the value safely (an action that pastes its input into a shell has the same problem), and pin it to a full commit SHA. If you use `actions/github-script`, read values from `context.payload` in the script rather than writing `${{ }}` expressions inside it.

## Limit the damage

Defence in depth still matters. Give each job a minimal `permissions:` block, and keep secrets out of jobs that handle untrusted text. The risk is higher with events such as `pull_request_target`, which run with a token that can write and with access to secrets; that is covered when we compare `pull_request` and `pull_request_target`. Code scanning with CodeQL can also analyse workflow files and flag injection patterns; check the current documentation for supported languages and setup.

## Try it

Use a **private** repository so that only you can open issues.

1. Create a new private repository named `injection-demo` with a README.
2. Choose **Add file > Create new file**, name it `.github/workflows/triage.yml`, paste the unsafe workflow above and commit to `main`.
3. Go to **Issues > New issue** and enter the title `test $(uname -a)`. Submit it.
4. Open the **Actions** tab, select the run, then the **Print title (unsafe)** step. The log shows `New issue: test` followed by a line starting with `Linux` and a kernel version. The command ran.
5. Edit the workflow to the safe version with `env:` and commit.
6. Open a second issue with the same title. This time the log shows `New issue: test $(uname -a)`, exactly as typed.
7. Clean up: go to **Settings > General**, scroll to **Danger Zone** and choose **Delete this repository**.

## Exam tips

- If a question shows `${{ github.event.... }}` with issue, comment, PR or branch text directly inside `run:`, the answer is about script injection.
- The recommended fix is an intermediate environment variable set with `env:` and used in double quotes, such as `"$TITLE"`.
- Single quotes around the expression do not fix it, and neither does storing the value in a secret.
- Branch names and commit messages are untrusted input too, not only issue titles and bodies.
- Minimal `permissions:` and vetted, SHA-pinned actions reduce the impact but do not replace the `env:` fix.

## Key terms

- **Script injection**: untrusted text placed in a script so that the shell runs part of it as a command.
- **Untrusted input**: event data an outside person can write, such as titles, bodies, comments, branch names and commit messages.
- **Expression**: a `${{ ... }}` value the runner evaluates and pastes into the workflow before the step runs.
- **Intermediate environment variable**: an `env:` entry that carries an untrusted value into a step as data.
- **Command substitution**: the shell feature `$(...)` that runs a command and inserts its output.
