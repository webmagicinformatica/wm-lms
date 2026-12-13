# Actions policies: allow and deny lists, and required reviewers for actions

A developer finds a useful action, adds one `uses:` line to a workflow and pushes. That third-party code now runs inside your pipeline. It can reach the checked-out code, the job's token and any secrets the job receives, and nobody else looked at it first.

Actions policies are how administrators control this. A policy decides three things:

- which actions and reusable workflows may run at all
- whether actions must be pinned to an exact commit
- when workflows from outside contributors must wait for a person to approve them

## Three levels of policy

You can set Actions policies at three levels. Each level sets the limit for the level below it.

| Level | Where to find it | What it controls |
|---|---|---|
| Enterprise | Enterprise settings: **Policies > Actions** | Every organization in the enterprise |
| Organization | **Settings > Actions > General** | Every repository in the organization |
| Repository | **Settings > Actions > General** | One repository |

The rule is simple. A lower level can choose a stricter setting, never a looser one. If the enterprise allows only selected actions, an organization admin can't switch to "allow all". When a higher level has already decided, the lower level shows the setting as locked.

## The policy choices

At organization level, the choices are:

- **Allow all actions and reusable workflows**, from any public repository.
- **Allow only your own**: actions and reusable workflows stored in repositories that your organization, or your enterprise, owns.
- **Allow your own, plus selected outside ones.** Under this choice you can tick:
  - **Allow actions created by GitHub**: actions in the `actions` and `github` organizations, such as `actions/checkout`.
  - **Allow actions by Marketplace verified creators**: publishers that GitHub has verified. The Marketplace shows them with a badge.
  - **Allow or block specified actions and reusable workflows**: a comma-separated list of patterns.
- **Disable** Actions for all repositories, or for selected ones.

The exact labels include your organization's name, for example "Allow my-org, and select non-my-org, actions and reusable workflows".

## Allow and block patterns

A pattern names an owner, a repository, an optional path and a ref. A `*` is a wildcard.

```text
my-org/*
octo-vendor/lint-action@*
octo-vendor/deploy-action@v1.2.0
my-org/shared-workflows/.github/workflows/ci.yml@main
!octo-vendor/old-action@*
```

- `my-org/*` allows every action and reusable workflow in repositories owned by `my-org`.
- `octo-vendor/lint-action@*` allows any version of one action.
- `octo-vendor/deploy-action@v1.2.0` allows one tag only.
- The fourth line allows one reusable workflow, by its file path and ref.
- A leading `!` blocks a pattern. A blocked action can't run, even if another setting would otherwise allow it. Check the current documentation for which policy choices support blocking.

## Worked example

Say the organization chooses "your own, plus selected". It ticks **Allow actions created by GitHub** and adds one pattern: `my-org/*`. A workflow has these steps:

```yaml
steps:
  # Allowed: created by GitHub
  - uses: actions/checkout@v5

  # Allowed: matches the pattern my-org/*
  - uses: my-org/build-tools/setup@v2

  # Not allowed: no setting or pattern matches
  - uses: octo-vendor/lint-action@v1
```

The run fails before the job starts, and the error names the action that isn't allowed. To fix it, an admin adds a pattern such as `octo-vendor/lint-action@*`. Or the team picks an action that is already allowed.

## Requiring SHA pinning

A tag like `v2` is only a pointer, and its owner can move it. Suppose an attacker takes over the action's repository and moves the tag. Every workflow that uses `@v2` then runs the new code on its next run. A full commit SHA (the 40-character ID of one commit) always refers to the same code.

Administrators can turn on a policy that requires actions to be pinned to a full-length commit SHA. With it on, a workflow that refers to an action by tag or branch fails.

To find the commit behind a tag, ask Git:

```bash
git ls-remote --tags https://github.com/actions/checkout v5
```

You see one or two lines, each a SHA followed by a ref name. If one line ends in `^{}`, that line's SHA is the commit. Otherwise, use the SHA on the single line. Write the SHA after the `@` and keep the version in a comment after it. People can still read which release it is, and Dependabot can update it.

## Approval for fork pull request workflows

Anyone can fork a public repository and open a pull request that changes its workflow files. GitHub can hold those runs until someone with write access approves them. You choose who needs approval. The setting is on the same **Settings > Actions > General** page, in the approval section for fork pull request workflows. You can set it at enterprise, organization or repository level.

| Option | Who needs approval |
|---|---|
| First-time contributors who are new to GitHub | New GitHub accounts making their first contribution |
| First-time contributors (the default) | Anyone with no commit or pull request merged into the repository yet |
| All external contributors | Anyone who isn't an organization member or a repository collaborator, every time |

The pull request shows the run as waiting. A maintainer reviews the changes, especially changes to workflow files, then selects **Approve and run**. Approving runs that code, so read it first.

Private repositories have separate fork settings. They control, for example, whether fork runs are allowed at all and whether those runs receive secrets or a write token.

This approval is not the same as **required reviewers on an environment**. Fork approval decides whether an outsider's workflow runs at all. Environment reviewers approve a job before it uses an environment, such as production.

## Try it

Changing an organization policy affects every repository in it, so use a test organization.

1. In an organization you own (a free organization is fine), create a repository named `policy-test`.
2. Add the file `.github/workflows/policy-test.yml`:

```yaml
name: Policy test
on: workflow_dispatch
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: docker/setup-buildx-action@v3
```

3. Open the organization's **Settings > Actions > General**. Note the current policy so you can restore it.
4. Choose the option that allows your organization's actions plus selected ones. Tick only **Allow actions created by GitHub**, then select **Save**.
5. In `policy-test`, open **Actions > Policy test > Run workflow**. The run fails with an error that names `docker/setup-buildx-action`.
6. Add `docker/setup-buildx-action@*` to the pattern list, save, and run the workflow again. This time the run passes.
7. Clean up: restore the original policy. Then delete the repository (**Settings > General > Delete this repository**).

## Exam tips

- Policies cascade from enterprise to organization to repository. A lower level can only be stricter.
- "Created by GitHub" means the `actions` and `github` organizations. "Verified creators" means the Marketplace badge. Anything else needs a pattern, and the same policy covers reusable workflows.
- Only a full commit SHA is immutable. The SHA-pinning policy makes tag and branch references fail.
- The default fork approval setting is first-time contributors, and the strictest is all external contributors. Don't confuse fork approval with environment required reviewers.

## Key terms

- **Actions policy**: a setting that controls which actions and reusable workflows may run, and how.
- **Pattern**: an `owner/repo@ref` entry, with optional wildcards, that allows an action or workflow. A leading `!` blocks it.
- **Verified creator**: a Marketplace publisher that GitHub has verified.
- **SHA pinning**: referring to an action by a full commit SHA instead of a tag or branch.
- **Fork run approval**: a maintainer's approval before a workflow from a fork pull request runs.
