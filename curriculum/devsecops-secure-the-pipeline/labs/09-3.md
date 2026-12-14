# Lab: Run Conftest on Terraform and manifests, and in CI

**Goal**

You run your tag policy with Conftest against the Terraform files and the label policy against the Kubernetes manifests, and watch it block an untagged resource. Then you add a pull request workflow that runs Checkov, with SARIF upload to code scanning, and Conftest, both pinned.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser.
- **Time:** about 12 minutes.
- **Cost:**
  - Your fork is public, so GitHub Actions minutes and code scanning are free for it.
  - The Codespace uses your personal free monthly Codespaces allowance. Check the current GitHub Codespaces billing documentation for how much that is.
  - You never run `terraform apply`, so you need no cloud account and nothing is deployed.
  - The OPA and Conftest images come from Docker Hub, which limits anonymous pulls. Check the current Docker Hub documentation if a pull is refused.

**Before you start**

Continue in your Codespace on the `iac-policy-lab` branch from **Lab: Write a tagging policy in Rego and unit test it**.

If this is a new terminal, set the image variables and aliases again (the images are already pulled, so this is quick):

```bash
export OPA_IMAGE="$(docker inspect --format '{{index .RepoDigests 0}}' openpolicyagent/opa)"
export CONFTEST_IMAGE="$(docker inspect --format '{{index .RepoDigests 0}}' openpolicyagent/conftest)"
alias opa='docker run --rm -v "$PWD":/work -w /work "$OPA_IMAGE"'
alias conftest='docker run --rm -v "$PWD":/project "$CONFTEST_IMAGE"'
```

## Run conftest test

1. Run the tag policy against the Terraform files:

    ```bash
    conftest test --policy policy --namespace terraform.tags terraform/*.tf
    ```

    The summary should show `0 failures`, because you tagged the bucket and the KMS key. A `FAIL` line names the file, the `terraform.tags` namespace and the message. For example, `aws_instance.web is missing required tags: cost-center, owner` means another taggable resource in your fork needs tags. Add them and run the command again.

2. Prove that the policy blocks an untagged resource. In `aws_s3_bucket.app`, delete the `"cost-center"` line and run the command from step 1 again. You see a `FAIL` line ending in `missing required tags: cost-center`, and the summary shows `1 failure`. Put the line back and confirm the result is `0 failures` again.

3. Run the label policy against the Kubernetes manifests:

    ```bash
    conftest test --policy policy --namespace kubernetes.labels k8s/*.yaml
    ```

    If your manifests use `.yml` or sit in subfolders, change the path to match. Each object without the labels gets a `FAIL` line, for example `Deployment api is missing required labels: cost-center, owner`. Add the labels under each object's top-level `metadata:`:

    ```yaml
    metadata:
      labels:
        owner: platform-team
        cost-center: cc-1234
    ```

    If the object already has a `labels:` map, add the two keys to it. Run the command again until it reports `0 failures`.

## Add the pull request workflow

4. In the Explorer, create `.github/workflows/iac-policy.yml` and paste the following. The two `__..__` placeholders are filled in by the next step.

    ```yaml
    name: IaC policy

    on:
      pull_request:
      push:
        branches: [main]
      workflow_dispatch:

    permissions: {}

    jobs:
      checkov:
        name: Checkov
        runs-on: ubuntu-latest
        permissions:
          contents: read
          security-events: write
        env:
          CHECKOV_VERSION: "__CHECKOV_VERSION__"
        steps:
          - uses: actions/checkout@v5
            with:
              persist-credentials: false

          - name: Install Checkov
            run: pipx install "checkov==${CHECKOV_VERSION}"

          - name: Run Checkov
            run: checkov --config-file .checkov.yaml -o cli -o sarif --output-file-path console,checkov.sarif

          - name: Upload SARIF to code scanning
            if: ${{ !cancelled() && hashFiles('checkov.sarif') != '' }}
            uses: github/codeql-action/upload-sarif@v4
            with:
              sarif_file: checkov.sarif
              category: checkov

          - name: Check exception expiry dates
            run: |
              today="$(date +%F)"
              expired="$(grep -rhoE 'expires=[0-9]{4}-[0-9]{2}-[0-9]{2}' terraform/ | cut -d= -f2 | awk -v t="$today" '$1 < t' || true)"
              if [ -n "$expired" ]; then
                echo "::error::Expired security exceptions: $expired"
                exit 1
              fi
              echo "No expired exceptions."

      conftest:
        name: Conftest
        runs-on: ubuntu-latest
        permissions:
          contents: read
        env:
          CONFTEST_IMAGE: "__CONFTEST_IMAGE__"
        steps:
          - uses: actions/checkout@v5
            with:
              persist-credentials: false

          - name: Policy unit tests
            run: docker run --rm -v "$PWD":/project "$CONFTEST_IMAGE" verify --policy policy

          - name: Terraform files
            run: docker run --rm -v "$PWD":/project "$CONFTEST_IMAGE" test --policy policy --namespace terraform.tags terraform/*.tf

          - name: Kubernetes manifests
            run: docker run --rm -v "$PWD":/project "$CONFTEST_IMAGE" test --policy policy --namespace kubernetes.labels k8s/*.yaml
    ```

    Some points about this workflow:
    - `security-events: write` is the permission the SARIF upload needs. Every job gets only the permissions it uses.
    - The `category` keeps Checkov results separate from your other code scanning tools.
    - `conftest verify` runs the same `_test.rego` files that `opa test` ran.
    - If you ran zizmor in the workflow hardening lab, it will flag the tag-pinned `uses:` lines. Pin them to full commit SHAs with a version comment, the same way you did there.

5. Fill in the pinned Checkov version and the Conftest digest. Run this in the terminal where `CONFTEST_IMAGE` is set.

    ```bash
    sed -i "s|__CHECKOV_VERSION__|$(checkov --version)|; s|__CONFTEST_IMAGE__|${CONFTEST_IMAGE}|" .github/workflows/iac-policy.yml
    grep -nE 'CHECKOV_VERSION:|CONFTEST_IMAGE:' .github/workflows/iac-policy.yml
    ```

    The two lines printed should show a real version number and a `openpolicyagent/conftest@sha256:...` reference. Neither should contain `__`.

## If something goes wrong

| What you see | Likely cause and fix |
|---|---|
| `0 tests` or no failures from `conftest test` when you expect some | The `--namespace` does not match the `package` line. Use `terraform.tags` or `kubernetes.labels` exactly. |
| Conftest reports nothing for manifests | The glob matched no files. Check the folder name and the `.yaml` or `.yml` extension. |
| The workflow does not run | Actions is disabled on the fork. Enable it on the **Actions** tab. |
| The pull request opened against the course repository | Close it and create a new one with **base repository** set to your fork. |
| The SARIF upload fails with a permissions error | The `checkov` job is missing `security-events: write`. |

**Check your work**

You are done when all of these are true:

- `conftest test` on the Terraform files and on the manifests reports `0 failures`.
- You saw a `FAIL ... missing required tags: cost-center` result when the tag was removed in step 2.
- `.github/workflows/iac-policy.yml` shows a real Checkov version and an `openpolicyagent/conftest@sha256:...` reference, with no `__` placeholders.

**Clean up**

Keep the Codespace and the `iac-policy-lab` branch: the next lab continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**); your uncommitted files are kept.
