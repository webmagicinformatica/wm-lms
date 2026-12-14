# Catch secrets before the push: gitleaks and pre-commit hooks

You paste an access token into a settings file to test something. It works, you commit, and you push. GitHub push protection may reject the push if it recognises the token format. But the secret already sits in a local commit, and you now have to rewrite that commit. If the format is not recognised, the token reaches the remote, and you have to revoke it.

The earliest place to stop this is your own machine, before the commit exists. This page shows how to do that with the pre-commit framework and gitleaks. It also shows how to run the same scan in CI, so nothing depends on one laptop.

## Why catch secrets locally

- A secret in a commit is part of Git history. Removing it means rewriting history. Once it is pushed, treat it as leaked and revoke it.
- Push protection checks at the push, for many known token formats. It is valuable, but it runs after the commit.
- A **pre-commit hook** runs every time you commit. If it finds a secret, the commit is never created.

Think of a smoke detector in each room as well as the alarm at the front door. The local hook is the detector in your room. Push protection and a scan in your pipeline are the alarms at the door. You want both.

## How a pre-commit hook works

Git has a hooks feature: scripts in the `.git/hooks` folder that run at fixed moments, such as just before a commit. If the pre-commit script exits with an error, Git stops the commit.

The **pre-commit framework** manages those scripts for you. You describe your hooks once in `.pre-commit-config.yaml` at the repository root and commit that file, so the whole team shares one config. Each developer then runs `pre-commit install` once per clone. That writes the hook script into `.git/hooks/pre-commit`.

On `git commit`, pre-commit runs each hook in the config. The gitleaks hook scans only your **staged changes**, so it is fast. If gitleaks finds something that looks like a secret, it exits with an error and Git stops the commit. If nothing is found, the commit goes ahead as normal.

## The shared config

```yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.24.2
    hooks:
      - id: gitleaks
```

- `repo` points at the gitleaks repository, which publishes a pre-commit hook.
- `rev` pins a release tag. Use a real tag, not a branch, so everyone runs the same version. The tag above is an example; check the gitleaks releases page for the current one. `pre-commit autoupdate` moves `rev` forward when you choose to.
- `id: gitleaks` turns on the hook. It runs gitleaks on staged changes with the `--redact` option, which hides the secret value in the output so it does not end up in your terminal history or a log.

The first run takes longer while pre-commit builds the hook. gitleaks also publishes hooks that use Docker or a binary you already installed; see its README.

## Allowlisting what is not a secret

Sometimes gitleaks flags a test fixture or a fake value in documentation. You have three ways to say the finding is fine:

| Scope | How |
|---|---|
| One line | Add a comment containing `gitleaks:allow` on that line |
| One known finding | Copy the finding's fingerprint (gitleaks prints it) into `.gitleaksignore` |
| Paths or patterns | Add an allowlist to a `.gitleaks.toml` config that extends the default rules |

```toml
[extend]
useDefault = true

[allowlist]
description = "Fake values used by tests"
paths = ['''tests/fixtures/''']
```

Newer gitleaks releases also accept a list of allowlists; check the gitleaks documentation for the syntax your version supports. Keep every exception as narrow as you can. These files are committed, so a reviewer sees each one in the pull request.

## The weakness: hooks can be skipped

Local hooks help, but you cannot enforce them:

- Anyone can skip them with `git commit --no-verify` (or `-n`).
- `git clone` does not copy hooks. A fresh clone has no hooks until someone runs `pre-commit install`.
- Commits made in the web editor or by other tools never run your local hooks.

## The same scan in CI as a backstop

So you run gitleaks again in your pipeline. It cannot be skipped from a laptop, it runs for everyone, and you can make it a required check before merge.

```yaml
name: gitleaks
on: [pull_request, push]
permissions:
  contents: read
  pull-requests: read

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          GITLEAKS_ENABLE_COMMENTS: false
```

- `fetch-depth: 0` fetches the full history, so gitleaks can scan the new commits.
- `GITHUB_TOKEN` lets the action read the pull request. Comments are turned off, so read-only permissions are enough.
- For repositories owned by an organization, the action asks for a license key. Check its README for the current terms.
- When we look at hardening the workflow files, you will pin actions like these to full commit SHAs.

| | Local hook | CI scan |
|---|---|---|
| Where | Your machine | The runner |
| When | Before the commit exists | After the push |
| Skippable | Yes, with `--no-verify` | Not from a laptop; can be a required check |
| Setup | Each clone runs `pre-commit install` | Once per repository |

## Worked example: a blocked commit

```text
$ git add .pre-commit-config.yaml app.env
$ git commit -m "Add settings"
Detect hardcoded secrets.................................................Failed
- hook id: gitleaks
- exit code: 1
...
Secret:      REDACTED
RuleID:      github-pat
File:        app.env
```

pre-commit reports that the hook failed. gitleaks names the rule that matched and the file, with the value redacted. Remove the token, store it somewhere safe, and commit again. The hook passes, and nothing secret entered your history.

## Try it

You need Git, Python 3 and a terminal. A Codespace works well.

1. Create a scratch repository: `mkdir gitleaks-demo && cd gitleaks-demo && git init`
2. Install the framework: `pip install pre-commit` (or `pipx install pre-commit` if your system blocks pip installs).
3. Create `.pre-commit-config.yaml` with the config shown above.
4. Run `pre-commit install`. Expect `pre-commit installed at .git/hooks/pre-commit`.
5. Create a file with a random fake token in GitHub's token format:

```bash
echo "token = ghp_$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 36)" > app.env
```

6. Stage both files and commit: `git add .pre-commit-config.yaml app.env && git commit -m "Add settings"`. Expect the hook to fail with a `github-pat` finding. `git log` reports that there are no commits yet.
7. Clean up: `cd .. && rm -rf gitleaks-demo`. The token was random and never valid, so there is nothing to revoke.

## Common mistakes

- Relying on local hooks alone. Without the CI scan, one `--no-verify` gets a secret through.
- Forgetting `pre-commit install` after cloning, so the shared config does nothing.
- Pinning `rev` to a branch, so team members run different gitleaks versions.
- Allowlisting whole folders or broad patterns instead of one line or one finding.
- Treating a blocked push as fixed. If the secret reached a remote, revoke it.

## Key terms

- **Git hook**: a script Git runs at a fixed moment, such as before a commit.
- **pre-commit framework**: a tool that installs and runs hooks from a shared `.pre-commit-config.yaml`.
- **Staged changes**: the changes you added with `git add`, which the next commit will include.
- **Allowlist**: a narrow, reviewed exception that tells a scanner a finding is not a real secret.
- **Backstop**: a second check, here the CI scan, that catches what the first one missed.
