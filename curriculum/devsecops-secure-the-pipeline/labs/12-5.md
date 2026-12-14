# Capstone lab, part 5: Verify, deploy and tick the checklist

**Goal**

You write the verify-then-deploy script that refuses tags, checks the signature and provenance, and only then deploys as the limited deployer service account. You merge the capstone pull request, watch the release run sign and deploy, prove the same result in your own kind cluster, and tick all 12 checklist items with evidence. This part produces the evidence for items 11 and 12.

**Where and cost**

- **Environment:** the GitHub Codespace with a local kind cluster, plus the GitHub web UI for the release run, the package and the evidence.
- **Time:** about 20 minutes.
- **Cost:** nothing on a free GitHub account if your fork is public. Standard GitHub-hosted runners are free for public repositories, and public GitHub Container Registry (GHCR) packages are free. The Codespace uses your free monthly Codespaces allowance; a 2-core machine is enough. Stop the Codespace when you take a break.

**Before you start**

Continue in your Codespace on the `capstone` branch from **Capstone lab, part 4: Build, sign and attest on merge**. `release.yml` and the `k8s/` files from that part are not committed yet.

## Verify, then deploy to kind

1. Create `deploy/verify-and-deploy.sh`. The deploy job and your Codespace both use this same script:

```bash
# Verify the image, then deploy it. Any failed check stops the script (fail closed).
set -euo pipefail

IMAGE_REF="${1:?usage: verify-and-deploy.sh ghcr.io/OWNER/REPO@sha256:DIGEST}"
REPO="${GITHUB_REPOSITORY:?set GITHUB_REPOSITORY to OWNER/REPO}"
WORKFLOW_IDENTITY="https://github.com/${REPO}/.github/workflows/release.yml@refs/heads/main"
DEPLOYER="system:serviceaccount:app:deployer"

case "$IMAGE_REF" in
  *@sha256:*) ;;
  *) echo "Refusing to deploy a tag. Pass an image digest." >&2; exit 1 ;;
esac

echo "1. Checking the keyless signature"
cosign verify \
  --certificate-identity "$WORKFLOW_IDENTITY" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  "$IMAGE_REF" > /dev/null

echo "2. Checking the build provenance attestation"
gh attestation verify "oci://${IMAGE_REF}" \
  --repo "$REPO" \
  --signer-workflow "${REPO}/.github/workflows/release.yml" > /dev/null

echo "3. Preparing the cluster: Kyverno, namespace, RBAC and policy"
source tools/pins.env
helm repo add kyverno https://kyverno.github.io/kyverno/ > /dev/null 2>&1 || true
helm repo update kyverno > /dev/null
helm upgrade --install kyverno kyverno/kyverno --namespace kyverno --create-namespace \
  --version "$KYVERNO_CHART_VERSION" --wait --timeout 10m
kubectl apply -f k8s/namespace.yaml -f k8s/rbac.yaml
sed "s|SUBJECT_PLACEHOLDER|${WORKFLOW_IDENTITY}|" k8s/policy-verify-image.yaml | kubectl apply -f -
kubectl wait --for=condition=Ready clusterpolicy/verify-sample-app-signature --timeout=180s

echo "4. Deploying the verified image as the deployer service account"
sed "s|IMAGE_PLACEHOLDER|${IMAGE_REF}|" k8s/deployment.yaml | kubectl apply --as="$DEPLOYER" -f -
kubectl -n app rollout status deployment/octo-app --timeout=180s

echo "5. Proving an unsigned image is rejected"
if kubectl apply --dry-run=server -f k8s/unsigned-test-pod.yaml; then
  echo "FAIL: the unsigned image was admitted" >&2
  exit 1
fi
echo "Unsigned image rejected as expected."

echo "6. Proving the deployer cannot reach other namespaces"
kubectl auth can-i create deployments -n app --as="$DEPLOYER"
if kubectl auth can-i create deployments -n kube-system --as="$DEPLOYER"; then
  echo "FAIL: the deployer can deploy outside its namespace" >&2
  exit 1
fi
echo "Deployer is limited to the app namespace."
```

2. Pin, commit and push, then merge:

```bash
bash tools/pin-actions.sh
"$HOME/.venv-zizmor/bin/zizmor" --min-severity high .
git add .
git commit -m "Add release workflow, manifests and verify-then-deploy script"
git push
```

On the pull request, wait for every required check to pass, then select **Merge pull request > Confirm merge**.

3. Open **Actions > release** and watch the run. If you added required reviewers, select **Review deployments**, tick `production`, then **Approve and deploy**.

4. The first `deploy` run may fail because a new GHCR package can start as private, and kind cannot pull a private image without credentials. Make the package public:
   1. Select **your profile picture > Your profile > Packages > octo-app > Package settings**.
   2. Under **Danger Zone**, select **Change visibility > Public** and confirm.
   3. Return to the run and select **Re-run jobs > Re-run failed jobs**.

5. When the run is green:
   - The `deploy` log shows all six numbered steps.
   - The `kubectl apply --dry-run=server` step shows a Kyverno `denied the request` message that names `verify-sample-app-signature`.
   - The run's **Summary** page lists the `sbom.cdx.json` artifact.

**Copy the run URL.** This is the evidence for items 11 and 12.

6. See the same result in your own cluster. In the Codespace:

```bash
git switch main
git pull
kind create cluster --name capstone
TAG="$(git rev-parse HEAD)"
IMAGE="ghcr.io/${GITHUB_REPOSITORY,,}"
DIGEST="$(docker buildx imagetools inspect "${IMAGE}:${TAG}" --format '{{json .Manifest}}' | jq -r .digest)"
bash deploy/verify-and-deploy.sh "${IMAGE}@${DIGEST}"
```

The output ends with `Unsigned image rejected as expected.` and `Deployer is limited to the app namespace.` If `gh attestation verify` reports an authentication error, run `unset GITHUB_TOKEN`, then `gh auth login`, and run the script again. **Take a screenshot.**

7. Check that verification fails closed for an image your workflow did not sign:

```bash
cosign verify \
  --certificate-identity "https://github.com/${GITHUB_REPOSITORY}/.github/workflows/release.yml@refs/heads/main" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  registry.k8s.io/pause:3.9
```

The command exits with an error about no matching signatures. If you still have the look-alike tag from the supply chain lab, it fails the same way.

## Tick the checklist with evidence

1. In the Codespace, create a branch and an `evidence/` folder. Then upload your screenshots into it using the Explorer panel (right-click the folder and choose **Upload**):

```bash
git switch -c capstone-evidence
mkdir -p evidence
```

2. For run links, open **Actions**, select the workflow, open the run, and copy the URL from the address bar. It looks like `https://github.com/my-org/octo-app/actions/runs/` followed by a number.
3. In `CAPSTONE-CHECKLIST.md`, write `PASS` and a link or a screenshot path in each **Evidence** cell. For example: `PASS: evidence/01-hook-blocked.png`. For items 4 and 5, link to the `workflow-audit` run and to the `.github/` folder on `main`.
4. Commit, push and merge through a pull request. The ruleset still applies to your own changes:

```bash
git add evidence/ CAPSTONE-CHECKLIST.md
git commit -m "Capstone evidence"
git push -u origin capstone-evidence
```

**Check your work**

You are done when **all 12 checklist items are ticked, each with a run link or a screenshot as evidence**. In particular:

- The hook screenshot shows the blocked commit, and the push protection setting shows **Enabled**.
- The pull request shows `gitleaks`, `zizmor`, `semgrep`, `dependency-review`, `trivy`, `iac` and CodeQL as required checks. One screenshot shows a merge blocked by a failing gate.
- The Security tab under **Code scanning** lists results from CodeQL, zizmor, Semgrep, Trivy and Checkov. zizmor has no open high-severity alerts.
- The `release` run shows the image pushed by digest, the SBOM artifact, the cosign signature and both attestations.
- The `deploy` job verified the image before deploying it, ran in `production` with no stored cloud keys, and proved that Kyverno rejects an unsigned image and that the deployer cannot reach `kube-system`.

**Clean up**

1. Delete the local kind cluster:

```bash
kind delete cluster --name capstone
```

The cluster in the deploy job was removed with its runner, so there is nothing to clean up there.

2. Delete any test tokens. Go to **your profile picture > Settings > Developer settings > Personal access tokens > Fine-grained tokens** and delete `capstone-push-test` if it still exists.
3. If you reused the AWS role, delete it:
   - In the IAM console, delete the role under **Roles**.
   - Delete the `token.actions.githubusercontent.com` provider under **Identity providers**.
   - In the S3 console, empty and delete the lab bucket.
   - Remove the `AWS_*` variables from the `production` environment.
4. Stop the Codespace. Go to `https://github.com/codespaces`, select the **...** menu next to your Codespace, and choose **Stop codespace**. Delete it when you no longer need it, so it does not use your storage allowance.

Keep the fork, the ruleset and the public package. They are your finished capstone.
