# Capstone lab, part 4: Build, sign and attest on merge

**Goal**

You write the release workflow that runs on every merge to `main`: it builds and pushes the image by digest, generates an SBOM, signs the image keylessly and attests provenance and the SBOM, then hands the digest to a deploy job in the `production` environment. You also write the Kubernetes manifests and the Kyverno policy that the deploy uses.

**Where and cost**

- **Environment:** the GitHub Codespace, plus the GitHub web UI for the `production` environment.
- **Time:** about 15 minutes.
- **Cost:** nothing on a free GitHub account if your fork is public. Standard GitHub-hosted runners are free for public repositories, and public GitHub Container Registry (GHCR) packages are free. The Codespace uses your free monthly Codespaces allowance; a 2-core machine is enough. Stop the Codespace when you take a break.
- **Optional AWS step:** this step uses a free AWS account and stays within the free tier, as in the keyless AWS access labs. You can skip it and still pass every checklist item.

**Before you start**

Continue in your Codespace on the `capstone` branch from **Capstone lab, part 3: Add the pull request gates**.

## Build, SBOM, sign and attest on merge

1. Create `.github/workflows/release.yml`:

```yaml
name: release

on:
  push:
    branches: [main]

permissions: {}

concurrency:
  group: release
  cancel-in-progress: false

jobs:
  build-sign:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
      id-token: write
      attestations: write
    outputs:
      image: ${{ steps.name.outputs.image }}
      digest: ${{ steps.build.outputs.digest }}
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Work out the lowercase image name
        id: name
        run: echo "image=ghcr.io/${GITHUB_REPOSITORY,,}" >> "$GITHUB_OUTPUT"
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - name: Build and push
        id: build
        uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          tags: ${{ steps.name.outputs.image }}:${{ github.sha }}
      - name: Generate a CycloneDX SBOM
        uses: anchore/sbom-action@v0
        with:
          image: ${{ steps.name.outputs.image }}@${{ steps.build.outputs.digest }}
          format: cyclonedx-json
          output-file: sbom.cdx.json
          artifact-name: sbom.cdx.json
      - uses: sigstore/cosign-installer@v3
      - name: Sign the image by digest (keyless)
        env:
          IMAGE: ${{ steps.name.outputs.image }}
          DIGEST: ${{ steps.build.outputs.digest }}
        run: cosign sign --yes "${IMAGE}@${DIGEST}"
      - name: Attest build provenance
        uses: actions/attest-build-provenance@v2
        with:
          subject-name: ${{ steps.name.outputs.image }}
          subject-digest: ${{ steps.build.outputs.digest }}
          push-to-registry: true
      - name: Attest the SBOM
        uses: actions/attest-sbom@v2
        with:
          subject-name: ${{ steps.name.outputs.image }}
          subject-digest: ${{ steps.build.outputs.digest }}
          sbom-path: sbom.cdx.json
          push-to-registry: true

  deploy:
    needs: build-sign
    runs-on: ubuntu-latest
    environment: production
    permissions:
      contents: read
      attestations: read
      id-token: write
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - uses: sigstore/cosign-installer@v3
      - name: Optional keyless AWS access through OIDC
        if: vars.AWS_ROLE_ARN
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.AWS_ROLE_ARN }}
          aws-region: ${{ vars.AWS_REGION }}
      - name: Optional bucket listing
        if: vars.AWS_ROLE_ARN
        env:
          BUCKET: ${{ vars.AWS_BUCKET }}
        run: aws s3 ls "s3://${BUCKET}"
      - uses: helm/kind-action@v1
        with:
          cluster_name: capstone
      - name: Verify, then deploy (fails closed)
        env:
          IMAGE_REF: ${{ needs.build-sign.outputs.image }}@${{ needs.build-sign.outputs.digest }}
          GH_TOKEN: ${{ github.token }}
        run: bash deploy/verify-and-deploy.sh "$IMAGE_REF"
```

`id-token: write` lets cosign sign keylessly and lets the attestation actions sign. In the deploy job, it is only needed for the optional AWS step.

2. Set up the `production` environment in the web UI. Go to **Settings > Environments**. Select `production`, or select **New environment**, type `production` and select **Configure environment**. Then:
   - Under **Deployment branches and tags**, choose **Selected branches and tags**, select **Add deployment branch or tag rule**, type `main`, and select **Add rule**.
   - Optionally tick **Required reviewers** and add yourself.
   - Optional AWS step: if you recreated the role from the keyless AWS lab, add **Environment variables** `AWS_ROLE_ARN`, `AWS_REGION` and `AWS_BUCKET` with your values. Its trust policy must allow your repository's `production` environment.
   - Check **Settings > Secrets and variables > Actions**. There must be no cloud access keys stored anywhere. **Take a screenshot.**

## Write the manifests and the image policy

1. In the Codespace, create the manifests under `k8s/`. If the earlier Kubernetes lab used other file names, replace those files with these.

`k8s/namespace.yaml`:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: app
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/warn: restricted
    pod-security.kubernetes.io/audit: restricted
```

`k8s/rbac.yaml`:

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: deployer
  namespace: app
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: deployer
  namespace: app
rules:
  - apiGroups: ["apps"]
    resources: ["deployments"]
    verbs: ["get", "list", "watch", "create", "update", "patch"]
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: deployer
  namespace: app
subjects:
  - kind: ServiceAccount
    name: deployer
    namespace: app
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: deployer
```

`k8s/deployment.yaml`. The script replaces `IMAGE_PLACEHOLDER` with the image digest:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: octo-app
  namespace: app
spec:
  replicas: 1
  selector:
    matchLabels:
      app: octo-app
  template:
    metadata:
      labels:
        app: octo-app
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 65532
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: api
          image: IMAGE_PLACEHOLDER
          securityContext:
            allowPrivilegeEscalation: false
            capabilities:
              drop: ["ALL"]
```

`k8s/unsigned-test-pod.yaml`. This pod meets the restricted profile, so only Kyverno can reject it:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: unsigned-test
  namespace: app
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 65532
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: pause
      image: registry.k8s.io/pause:3.9
      securityContext:
        allowPrivilegeEscalation: false
        capabilities:
          drop: ["ALL"]
```

`k8s/policy-verify-image.yaml`. The script replaces `SUBJECT_PLACEHOLDER` with your release workflow's identity:

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: verify-sample-app-signature
spec:
  background: false
  webhookTimeoutSeconds: 30
  rules:
    - name: require-release-workflow-signature
      match:
        any:
          - resources:
              kinds:
                - Pod
              namespaces:
                - app
      verifyImages:
        - imageReferences:
            - "*"
          failureAction: Enforce
          mutateDigest: true
          verifyDigest: true
          required: true
          attestors:
            - entries:
                - keyless:
                    subject: "SUBJECT_PLACEHOLDER"
                    issuer: "https://token.actions.githubusercontent.com"
```

Newer Kyverno releases also offer newer image validation policy kinds. If the chart version in `tools/pins.env` rejects or warns about `ClusterPolicy` with `verifyImages`, follow the current Kyverno documentation for the equivalent policy.

**Check your work**

You are done when all of these are true:

- `.github/workflows/release.yml` has the `build-sign` and `deploy` jobs, and the deploy job uses `environment: production`.
- The `production` environment allows only the `main` branch, and you have a screenshot showing no cloud access keys stored in **Secrets and variables > Actions**.
- `k8s/` holds `namespace.yaml`, `rbac.yaml`, `deployment.yaml`, `unsigned-test-pod.yaml` and `policy-verify-image.yaml`.

**Clean up**

Do not commit yet. The next part adds the deploy script that `release.yml` calls, and commits all of it together. Keep the Codespace and the `capstone` branch: the next part continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**); your commits and files are kept, and the tools you installed stay in place.
