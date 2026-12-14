# Capstone lab, part 3: Add the pull request gates

**Goal**

You add the pull request gates: CodeQL, Semgrep, dependency review, Trivy, Checkov and Conftest, with thresholds a team can live with. You open the capstone pull request, make every gate required with a ruleset, and prove that a gate blocks a merge. This part produces the evidence for checklist items 7 to 10.

**Where and cost**

- **Environment:** the GitHub Codespace, plus the GitHub web UI for CodeQL, the pull request and the ruleset.
- **Time:** about 20 minutes.
- **Cost:** nothing on a free GitHub account if your fork is public. Standard GitHub-hosted runners are free for public repositories, and most GitHub security features are free on public repositories. The Codespace uses your free monthly Codespaces allowance; a 2-core machine is enough. Stop the Codespace when you take a break.

**Before you start**

Continue in your Codespace on the `capstone` branch from **Capstone lab, part 2: Block secrets and harden every workflow**.

## Add the pull request gates

1. Make sure CodeQL is on. Go to **Settings > Advanced Security > Code scanning > CodeQL analysis**. If it shows **Set up**, choose **Default**, then **Enable CodeQL**. If you switched to advanced setup in the static analysis lab, keep your `codeql.yml` (it is already pinned and hardened).
2. If your fork has no `.semgrep/` folder from the static analysis lab, create `.semgrep/no-string-built-sql.yml`:

```yaml
rules:
  - id: no-string-built-sql
    languages: [javascript]
    severity: ERROR
    message: Build SQL with query parameters, not string concatenation.
    pattern-either:
      - pattern: $DB.query("..." + $X, ...)
      - pattern: $DB.query(`...${$X}...`, ...)
```

3. Create `.github/workflows/pr-gates.yml`:

```yaml
name: pr-gates

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

permissions: {}

jobs:
  semgrep:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Install the pinned Semgrep
        run: |
          python3 -m venv "$RUNNER_TEMP/venv"
          "$RUNNER_TEMP/venv/bin/pip" install --quiet -r tools/requirements-semgrep.txt
      - name: Run the repository rules
        run: '"$RUNNER_TEMP/venv/bin/semgrep" scan --config .semgrep/ --metrics off --sarif --output semgrep.sarif --error'
      - uses: github/codeql-action/upload-sarif@v4
        if: always()
        with:
          sarif_file: semgrep.sarif
          category: semgrep

  dependency-review:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: high
          deny-licenses: AGPL-3.0-only, AGPL-3.0-or-later

  trivy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Build the image locally (not pushed)
        run: docker build --tag octo-app:ci .
      - name: Scan the image for code scanning
        run: |
          source tools/pins.env
          docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
            -v "$PWD:/work" -w /work "$TRIVY_IMAGE" \
            image --cache-dir /work/.trivy-cache --format sarif --output trivy.sarif octo-app:ci
      - uses: github/codeql-action/upload-sarif@v4
        with:
          sarif_file: trivy.sarif
          category: trivy-image
      - name: Fail on fixable critical vulnerabilities
        run: |
          source tools/pins.env
          docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
            -v "$PWD:/work" -w /work "$TRIVY_IMAGE" \
            image --cache-dir /work/.trivy-cache --severity CRITICAL --ignore-unfixed --exit-code 1 octo-app:ci

  iac:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Install the pinned Checkov
        run: |
          python3 -m venv "$RUNNER_TEMP/venv"
          "$RUNNER_TEMP/venv/bin/pip" install --quiet -r tools/requirements-checkov.txt
      - name: Checkov on Terraform
        run: '"$RUNNER_TEMP/venv/bin/checkov" -d terraform --framework terraform -o cli -o sarif --output-file-path console,checkov.sarif'
      - uses: github/codeql-action/upload-sarif@v4
        if: always()
        with:
          sarif_file: checkov.sarif
          category: checkov
      - name: Policy tests and Conftest
        run: |
          source tools/pins.env
          docker run --rm -v "$PWD:/project" -w /project "$OPA_IMAGE" test policy/ -v
          docker run --rm -v "$PWD:/project" -w /project "$CONFTEST_IMAGE" test --parser hcl2 --all-namespaces terraform/
          docker run --rm -v "$PWD:/project" -w /project "$CONFTEST_IMAGE" test --all-namespaces k8s/
```

How the thresholds are set:

- Trivy blocks only critical findings that have a fix. The `.trivyignore` in the repository root still applies, because the scan runs from that folder.
- Dependency review blocks high and critical findings. The `deny-licenses` input may be marked deprecated in newer releases of the action, so check its README and switch to `allow-licenses` if needed.
- If an earlier lab left separate Semgrep, Trivy or Checkov workflows, delete them.

4. Check every exception before you commit. Each Checkov inline skip needs a reason, an owner and an expiry date in the comment, for example:

```hcl
  # checkov:skip=CKV_AWS_144:Lab bucket, no cross-region copy needed. Owner: my-org. Expires: end of next quarter.
```

Write a real date in place of "end of next quarter". Add the same three facts to every line in `.trivyignore` and to every waiver file.

5. Pin, commit and push:

```bash
bash tools/pin-actions.sh
git add .
git commit -m "Add pull request security gates"
git push -u origin capstone
```

6. In the web UI, select **Pull requests > New pull request**. Set **base** to `main` and **compare** to `capstone`, then select **Create pull request**. Wait for the checks: `gitleaks`, `zizmor`, `semgrep`, `dependency-review`, `trivy`, `iac` and CodeQL. Fix anything red in the Codespace, commit and push again, until all checks pass. A failing Trivy or Checkov check usually means an earlier lab's fix is missing.
7. Make the gates required. Go to **Settings > Rules > Rulesets > New ruleset > New branch ruleset** and set:
   - **Ruleset Name:** `main-security-gates`
   - **Enforcement status:** `Active`
   - **Target branches > Add target > Include default branch**
   - Tick **Require a pull request before merging**, with required approvals `0`.
   - Tick **Require status checks to pass**. Select **Add checks** and add `gitleaks`, `zizmor`, `semgrep`, `dependency-review`, `trivy` and `iac`. These names appear in the search after the checks have run once.
   - Tick **Require code scanning results** (if your plan shows it). Select **Add tool**, choose `CodeQL`, and keep the default alert thresholds.
   - Keep **Restrict deletions** and **Block force pushes** ticked.
   - Select **Create**.
8. Prove that a gate blocks a merge. In the Codespace, add `src/capstone-unsafe.js`:

```javascript
// Deliberately unsafe: used only to prove the Semgrep gate blocks it.
function findUser(db, id) {
  return db.query("SELECT * FROM users WHERE id = " + id);
}
module.exports = { findUser };
```

Commit and push it. On the pull request, `semgrep` fails with an annotation, and the merge box says that required checks are failing. **Take a screenshot.** Then remove the file:

```bash
git rm src/capstone-unsafe.js
git commit -m "Remove the deliberate unsafe query"
git push
```

**Check your work**

You are done when all of these are true:

- The `capstone` pull request shows `gitleaks`, `zizmor`, `semgrep`, `dependency-review`, `trivy`, `iac` and CodeQL, all passing on the latest commit.
- The `main-security-gates` ruleset is **Active** and lists those checks as required.
- You have a screenshot of the merge blocked by the failing `semgrep` check, and `src/capstone-unsafe.js` has been removed again.

**Clean up**

Keep the `capstone` pull request open: the next parts add to it. Keep the Codespace and the `capstone` branch: the next part continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**); your commits and files are kept, and the tools you installed stay in place.
