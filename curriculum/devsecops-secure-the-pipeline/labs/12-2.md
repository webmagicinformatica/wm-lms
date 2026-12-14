# Capstone lab, part 2: Block secrets and harden every workflow

**Goal**

You block secrets at three points: a gitleaks pre-commit hook on your machine, push protection at the push, and a gitleaks job in CI. Then you harden every workflow with least-privilege permissions, SHA-pinned actions, Dependabot, CODEOWNERS and a zizmor audit. This part produces the evidence for checklist items 1 to 6.

**Where and cost**

- **Environment:** the GitHub Codespace, plus the GitHub web UI for push protection.
- **Time:** about 20 minutes.
- **Cost:** nothing on a free GitHub account if your fork is public. Standard GitHub-hosted runners are free for public repositories. The Codespace uses your free monthly Codespaces allowance; a 2-core machine is enough. Stop the Codespace when you take a break.

**Before you start**

Continue in your Codespace on the `capstone` branch from **Capstone lab, part 1: Read the checklist and pin your tools**. Have the fake key from the secrets lab notes ready. **Never use a real cloud key in this lab.**

## Block secrets locally, at the push and in CI

### Local hook

1. Install pre-commit and create the shared config:

```bash
python3 -m venv "$HOME/.venv-precommit"
"$HOME/.venv-precommit/bin/pip" install --quiet pre-commit
cat > .pre-commit-config.yaml <<'EOF'
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.18.0
    hooks:
      - id: gitleaks
EOF
"$HOME/.venv-precommit/bin/pre-commit" autoupdate --freeze
"$HOME/.venv-precommit/bin/pre-commit" install
cat .pre-commit-config.yaml
```

`v8.18.0` is only a starting value. `autoupdate --freeze` replaces it with the latest release's commit SHA and adds a `# frozen:` comment that names the tag. `install` should print `pre-commit installed at .git/hooks/pre-commit`.

2. Create `fake-secret.txt` containing the fake key from the secrets lab notes. Then stage and commit it:

```bash
git add fake-secret.txt
git commit -m "Test the secret hook"
```

The gitleaks hook reports `Failed` with a finding, and the commit is not created. **Take a screenshot.** This is the evidence for item 1.

3. Remove the test file and commit the config:

```bash
git restore --staged fake-secret.txt
rm fake-secret.txt
git add .pre-commit-config.yaml
git commit -m "Add gitleaks pre-commit hook"
```

### Push protection

4. In the GitHub web UI, open your fork and go to **Settings**. In the sidebar's **Security** group, select **Advanced Security** (some layouts call it **Code security**).
5. Under **Secret Protection**, check that **Secret scanning** is enabled. Set **Push protection** to **Enabled**. **Take a screenshot** of the page. This is the evidence for item 2.
6. Optional re-test, the same as the secrets lab:
   1. Go to **your profile picture > Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
   2. Set **Token name** to `capstone-push-test` and **Expiration** to a custom date of tomorrow. Leave all permissions at none.
   3. Paste the token into a file, commit it with `git commit --no-verify`, and push.
   4. Read the rejection and **do not bypass it**.
   5. Delete the token on the same Fine-grained tokens page. Then undo the commit with `git reset --hard HEAD~1`.

### CI backstop

7. Create `.github/workflows/secrets.yml`:

```yaml
name: secrets

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

permissions: {}

jobs:
  gitleaks:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
          persist-credentials: false
      - name: Scan the Git history for secrets
        run: |
          source tools/pins.env
          docker run --rm --user "$(id -u):$(id -g)" \
            -v "$PWD:/repo" -w /repo \
            "$GITLEAKS_IMAGE" git --redact --verbose .
```

The job runs gitleaks from the digest-pinned image against the full history. It runs as your runner user, so Git accepts the repository's file ownership. If an earlier lab left a separate gitleaks workflow, delete it so the scan runs only once.

## Harden every workflow

1. Open every file in `.github/workflows/`, including the Scorecard, CodeQL and ZAP workflows from earlier labs. For each one:
   - Set top-level `permissions: {}`, and give each job only the scopes it needs.
   - Add `persist-credentials: false` to every `actions/checkout` step.
   - Move any `${{ github.event.* }}` or `${{ github.head_ref }}` value used inside a `run:` block into `env:`, and quote it as `"$NAME"` in the script.
2. Create `tools/pin-actions.sh`. It replaces each `uses: owner/repo@ref` with the full commit SHA and keeps the ref as a comment:

```bash
# Pins every action to a full commit SHA, keeping the original ref as a comment.
set -euo pipefail
shopt -s nullglob
for file in .github/workflows/*.yml .github/workflows/*.yaml; do
  { grep -oE 'uses: [A-Za-z0-9_.-]+/[A-Za-z0-9_./-]+@[A-Za-z0-9_.-]+' "$file" || true; } | sort -u |
  while read -r _ action; do
    path="${action%@*}"
    ref="${action##*@}"
    if [[ "$ref" =~ ^[0-9a-f]{40}$ ]]; then
      continue
    fi
    repo="$(echo "$path" | cut -d/ -f1,2)"
    sha="$(gh api "repos/${repo}/commits/${ref}" --jq .sha)"
    sed -i "s|uses: ${path}@${ref}\$|uses: ${path}@${sha} # ${ref}|" "$file"
    echo "${file}: ${path}@${ref} -> ${sha}"
  done
done
```

3. Run it, then check that nothing is left unpinned:

```bash
bash tools/pin-actions.sh
grep -nE 'uses: [^.].*@' .github/workflows/*.y*ml | grep -vE '@[0-9a-f]{40} # '
```

The first command prints one line for each action it pinned. The `grep` prints nothing when every action is pinned. If `gh api` returns an authentication error, run `unset GITHUB_TOKEN` and then `gh auth login`. **Run `pin-actions.sh` again every time you add a workflow in later steps.** Lines that are already pinned are skipped.

4. Create `.github/dependabot.yml` so the pins, packages, base image and scanner versions stay current:

```yaml
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    groups:
      npm-minor-and-patch:
        patterns: ["*"]
        update-types: [minor, patch]
  - package-ecosystem: docker
    directory: /
    schedule:
      interval: weekly
  - package-ecosystem: pip
    directory: /tools
    schedule:
      interval: weekly
```

5. Create `.github/CODEOWNERS`. Use your own username:

```
/.github/workflows/ @my-org
/policy/ @my-org
/k8s/ @my-org
/tools/ @my-org
```

6. Create `.github/workflows/workflow-audit.yml`:

```yaml
name: workflow-audit

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

permissions: {}

jobs:
  zizmor:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Install the pinned zizmor
        run: |
          python3 -m venv "$RUNNER_TEMP/venv"
          "$RUNNER_TEMP/venv/bin/pip" install --quiet -r tools/requirements-zizmor.txt
      - name: Run zizmor for code scanning
        run: '"$RUNNER_TEMP/venv/bin/zizmor" --format sarif . > zizmor.sarif || true'
      - uses: github/codeql-action/upload-sarif@v4
        with:
          sarif_file: zizmor.sarif
          category: zizmor
      - name: Fail on high-severity findings
        run: '"$RUNNER_TEMP/venv/bin/zizmor" --min-severity high .'
```

7. Pin the new file and run zizmor locally:

```bash
bash tools/pin-actions.sh
"$HOME/.venv-zizmor/bin/zizmor" --min-severity high .
```

Fix each high finding the way the workflow hardening lab showed, until zizmor reports no findings at that level. Then commit:

```bash
git add .github/ tools/
git commit -m "Harden workflows: permissions, SHA pins, Dependabot, CODEOWNERS, zizmor"
```

**Check your work**

You are done when all of these are true:

- You have a screenshot of the hook blocking `fake-secret.txt` (item 1) and of push protection set to **Enabled** (item 2).
- `.github/workflows/secrets.yml` and `.github/workflows/workflow-audit.yml` exist, and the `grep` after `pin-actions.sh` prints nothing.
- `zizmor --min-severity high .` reports no findings, and your changes are committed on the `capstone` branch.

**Clean up**

If you did the optional push protection re-test, check that `capstone-push-test` is deleted under **Fine-grained tokens**. Keep the Codespace and the `capstone` branch: the next part continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**); your commits and files are kept, and the tools you installed stay in place.
