# Hardening the workflow files: CODEOWNERS, Dependabot for actions and code scanning

A pull request arrives with the title "Fix typo in README". It also changes one line in `.github/workflows/ci.yml`. That line gives the job `contents: write` and sends a secret to an outside address. If nobody is required to review workflow changes, that line can reach your main branch without anyone noticing.

This page shows how to put guards on the workflow folder, so that every change to your pipelines gets the right review.

## Why a workflow change is a security change

A workflow file is not ordinary code. It decides:

- which permissions the `GITHUB_TOKEN` gets for each job
- which secrets a job can read, and which cloud roles it can take on through OIDC
- which checks must pass before code reaches your default branch

So a single changed line can widen permissions, switch to a riskier trigger such as `pull_request_target`, or quietly remove a test.

Think of a building's master key cabinet. Anyone can work in the building, but only named people can change who gets keys. Your `.github/workflows/` folder is that cabinet.

One limit to keep in mind: review controls what gets **merged**, not what **runs**. A pull request from a branch in the same repository runs its own edited workflow, and that run can read repository secrets. Pull requests from forks get a read-only token and no secrets by default. Keep production secrets in environments with required reviewers, so an unmerged workflow cannot reach them.

## Four guards

| Guard | What it protects against | Where you set it |
|---|---|---|
| CODEOWNERS with required review | Unreviewed workflow edits | `CODEOWNERS` file plus a ruleset or branch protection rule |
| Dependabot for `github-actions` | Outdated pinned actions | `.github/dependabot.yml` |
| Code scanning | Risky workflow logic, such as script injection | Repository security settings |
| Secret scanning and push protection | Tokens committed by mistake | Repository security settings |

## CODEOWNERS on the workflow folder

A `CODEOWNERS` file maps path patterns to the people or teams who own them. GitHub looks for it in `.github/`, then the repository root, then `docs/`, and uses the first one it finds.

```text
# .github/CODEOWNERS
* @my-org/developers

/.github/workflows/ @my-org/platform-team
/.github/CODEOWNERS @my-org/platform-team
```

- Each line is a path pattern followed by one or more owners (users or teams).
- The **last matching pattern wins**, so put specific rules after the catch-all `*`.
- Owners must have write access to the repository.
- Own the `CODEOWNERS` file itself, or anyone could remove the workflow rule.

On its own, the file only **requests** reviews. To make approval mandatory, add a rule on your default branch:

- **Ruleset**: Settings > Rules > Rulesets > New ruleset > New branch ruleset. Target the default branch, turn on **Require a pull request before merging**, then **Require review from Code Owners**.
- **Branch protection rule**: the same option is called **Require review from Code Owners**.

## Dependabot for actions

When you pin an action to a full commit SHA, it never changes on its own. That is safe, but easy to forget. Dependabot version updates can watch your workflow files:

```yaml
version: 2
updates:
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
```

- The ecosystem name is `github-actions`.
- `directory: "/"` tells Dependabot to check the workflows in `.github/workflows/`.
- The schedule sets how often it looks.
- When a newer version exists, Dependabot opens a pull request that updates the tag, or the SHA and the version comment next to it.
- Those pull requests edit workflow files, so they go to your code owners for review too.

## Code scanning for workflow files

CodeQL, GitHub's code scanning engine, can analyse workflow files. In its list of languages it appears as GitHub Actions. It flags patterns such as:

- untrusted input, for example an issue title, used directly inside a `run:` step (script injection)
- checking out pull request code in a privileged trigger such as `pull_request_target`
- jobs with no explicit `permissions` block

Alerts appear on the **Security** tab, and as annotations on the exact line in a pull request. You can turn it on with default setup in the repository's code security settings; check that GitHub Actions is among the analysed languages. Code scanning is available on public repositories. For private repositories, check the current documentation for the plan you need.

## Secret scanning and push protection

Secret scanning looks for known token patterns in what you commit and raises an alert. **Push protection** goes further: a push that contains a supported secret is blocked before it reaches GitHub. Depending on your settings, a person can bypass the block by giving a reason, and the bypass is recorded.

If a token does leak, revoke it anyway. Removing it from the history is not enough, because someone may already have copied it. As with code scanning, check the current documentation for availability on private repositories.

## Worked example: a pull request that edits a workflow

1. A developer edits `.github/workflows/ci.yml` and opens a pull request against `main`.
2. The path matches `/.github/workflows/`, so GitHub requests a review from `@my-org/platform-team`.
3. Code scanning runs as a check and adds an alert on the line where an issue title is used inside `run:`.
4. The ruleset requires review from code owners, so the merge button stays blocked until a platform team member approves.

## Try it

Use a public repository you own that already has a workflow.

1. Create `.github/CODEOWNERS` containing `/.github/workflows/ @your-username` (your own GitHub username).
2. Create `.github/dependabot.yml` with the YAML above and commit both files to the default branch.
3. Go to Settings > Rules > Rulesets > New ruleset > New branch ruleset. Ruleset name: `protect-workflows`. Enforcement status: Active. Target branches: Include default branch. Turn on Require a pull request before merging, then Require review from Code Owners. Select Create.
4. Create a branch, edit a comment in a workflow file and open a pull request. The merge box shows that a code owner review is required.
5. Clean up: close the pull request, delete the branch, and delete the `protect-workflows` ruleset if you don't want to keep it.

## Exam tips

- A `CODEOWNERS` file alone only requests reviews. Blocking a merge needs a ruleset or branch protection rule with **Require review from Code Owners**.
- The last matching pattern in `CODEOWNERS` wins, so a workflow rule placed before `*` is overridden.
- The Dependabot ecosystem for workflows is `github-actions`, and it updates SHA-pinned actions as well as tags.
- Code scanning finds risky workflow logic such as script injection; secret scanning and push protection find committed tokens. Don't mix them up.
- Review protects what is merged, not what runs on a pull request branch; protect production secrets with environments.

## Key terms

- **CODEOWNERS**: a file that maps paths to the users or teams who own them.
- **Code owner review**: an approval from a listed owner, required when a rule enables it.
- **Ruleset**: a set of branch or tag rules, such as requiring a pull request and reviews.
- **Dependabot version updates**: automatic pull requests that keep dependencies, including actions, current.
- **Code scanning (CodeQL)**: static analysis that raises alerts for risky code, including workflow files.
- **Secret scanning**: detection of known token patterns in a repository.
- **Push protection**: blocking a push that contains a supported secret.
