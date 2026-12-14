# Capstone lab, part 1: Read the checklist and pin your tools

**Goal**

This is the first of five parts of the capstone. Across them you take your fork of the sample app from a set of separate lab exercises to one pipeline that holds together end to end: secrets blocked at three points, hardened workflows, required pull request gates, a signed and attested image on every merge, and a deploy that verifies before it deploys to a kind cluster. You finish by ticking a 12-item pass or fail checklist, with a run link or a screenshot as evidence for each item.

In this part you set up the checklist, open a Codespace and pin the exact tool versions and image digests that CI will use.

**Where and cost**

- **Environment:** a GitHub Codespace, plus the GitHub web UI.
- **Time:** about 15 minutes.
- **Cost:** nothing on a free GitHub account if your fork is public. Standard GitHub-hosted runners are free for public repositories. The Codespace uses your free monthly Codespaces allowance; a 2-core machine is enough. Stop the Codespace when you take a break.

**Before you start**

- You need your public fork of the course sample app, ideally with the earlier labs completed. You will reuse their fixes: the distroless Dockerfile, the fixed Terraform, the Rego policies in `policy/`, the Semgrep rule in `.semgrep/` and the `production` environment.
- Wherever you see `my-org/octo-app`, use your own GitHub username and fork name. For example, if your fork is `asha-k/octo-app`, then `my-org` becomes `asha-k`.
- Have the fake key from the secrets lab notes ready. **Never use a real cloud key in this lab.**
- Security tools change often, especially Trivy, zizmor, Semgrep, Kyverno and cosign. Instead of writing version numbers by hand, this lab uses scripts that record the exact versions and digests current on the day you run them. If a command's output differs from what is described here, check that tool's official documentation.

## Read the checklist

1. Open the capstone repository and find the 12-item pass or fail checklist. If your fork does not have it yet, create `CAPSTONE-CHECKLIST.md` in the root of your fork with the table below. You will fill in the **Evidence** column at the end.

| # | Item | Evidence |
|---|---|---|
| 1 | A pre-commit gitleaks hook blocks a fake secret locally | |
| 2 | Push protection is enabled on the repository | |
| 3 | A CI gitleaks job scans every pull request | |
| 4 | Every workflow has `permissions: {}` at the top and grants per-job permissions | |
| 5 | Every action is pinned to a full commit SHA; Dependabot updates actions; CODEOWNERS covers workflows | |
| 6 | zizmor reports no high-severity findings, and its results are in code scanning | |
| 7 | CodeQL and Semgrep run on pull requests, and a ruleset makes all gates required | |
| 8 | Dependency review fails on high severity and on denied licenses | |
| 9 | Trivy fails the build on fixable critical CVEs and uploads SARIF | |
| 10 | Checkov and Conftest pass on Terraform and manifests; every exception has a reason, owner and expiry | |
| 11 | On merge: image pushed by digest, SBOM artifact, keyless signature, provenance and SBOM attestations | |
| 12 | Deploy fails closed: verify first, `production` environment, no stored cloud keys, Kyverno and Pod Security enforced, deployer RBAC limited | |

2. Read each row and note which part of the capstone lab produces its evidence. The five parts follow the same order.

## Open a Codespace and pin your tools

1. On your fork's main page, select **Code > Codespaces > Create codespace on main**. Wait for the terminal to open.
2. Create a working branch:

```bash
git switch -c capstone
```

3. Check that the tools you need are installed:

```bash
docker version --format '{{.Server.Version}}'
kubectl version --client
helm version --short
gh --version
```

Each command should print a version. If `helm` is missing, install it with the official script:

```bash
curl -fsSL -o /tmp/get_helm.sh https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3
bash /tmp/get_helm.sh
```

4. Install `cosign` and `kind` from their latest GitHub releases, checking each download against the release checksums:

```bash
mkdir -p /tmp/cosign /tmp/kind
gh release download --repo sigstore/cosign --pattern 'cosign-linux-amd64' --pattern 'cosign_checksums.txt' --dir /tmp/cosign
(cd /tmp/cosign && sha256sum --check --ignore-missing cosign_checksums.txt)
sudo install -m 0755 /tmp/cosign/cosign-linux-amd64 /usr/local/bin/cosign
gh release download --repo kubernetes-sigs/kind --pattern 'kind-linux-amd64*' --dir /tmp/kind
(cd /tmp/kind && sha256sum --check kind-linux-amd64.sha256sum)
sudo install -m 0755 /tmp/kind/kind-linux-amd64 /usr/local/bin/kind
cosign version
kind version
```

Each checksum line should end in `OK`, and the last two commands should print versions.

5. Create `tools/pin-tools.sh`. It installs the Python-based scanners in separate virtual environments and records their exact versions. It also records the digests of the container-based tools and the current Kyverno chart version:

```bash
# Records exact tool versions so CI uses the same ones every run.
set -euo pipefail
mkdir -p tools

for tool in checkov semgrep zizmor; do
  python3 -m venv "$HOME/.venv-$tool"
  "$HOME/.venv-$tool/bin/pip" install --quiet "$tool"
  "$HOME/.venv-$tool/bin/pip" freeze | grep -iE "^${tool}==" > "tools/requirements-${tool}.txt"
done

: > tools/pins.env
for pair in \
  GITLEAKS_IMAGE=ghcr.io/gitleaks/gitleaks:latest \
  TRIVY_IMAGE=docker.io/aquasec/trivy:latest \
  CONFTEST_IMAGE=docker.io/openpolicyagent/conftest:latest \
  OPA_IMAGE=docker.io/openpolicyagent/opa:latest; do
  name="${pair%%=*}"
  ref="${pair#*=}"
  docker pull --quiet "$ref" > /dev/null
  echo "${name}=$(docker inspect --format '{{index .RepoDigests 0}}' "$ref")" >> tools/pins.env
done

helm repo add kyverno https://kyverno.github.io/kyverno/ > /dev/null 2>&1 || true
helm repo update kyverno > /dev/null
echo "KYVERNO_CHART_VERSION=$(helm search repo -r '\vkyverno/kyverno\v' -o json | jq -r '.[0].version')" >> tools/pins.env

cat tools/requirements-*.txt tools/pins.env
```

6. Run it:

```bash
bash tools/pin-tools.sh
```

It takes a few minutes. The output lists three `name==version` lines and five `NAME=value` lines. Each image line ends in `@sha256:` followed by a digest. Using a `:latest` tag only to look up a digest is fine, because CI only ever uses the digest.

7. Commit the pins:

```bash
git add tools/
git commit -m "Pin scanner versions and tool image digests"
```

**Check your work**

You are done when all of these are true:

- `CAPSTONE-CHECKLIST.md` lists the 12 items with an empty **Evidence** column.
- `cosign version` and `kind version` print versions, and each checksum line ended in `OK`.
- `tools/` holds three `requirements-*.txt` files and `pins.env` with four `@sha256:` image digests and the Kyverno chart version, committed on the `capstone` branch.

**Clean up**

Keep the Codespace and the `capstone` branch: the next part continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**); your commits and files are kept, and the tools you installed stay in place.
