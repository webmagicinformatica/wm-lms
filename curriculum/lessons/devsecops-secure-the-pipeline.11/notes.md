# Runner hardening: ephemeral runners, egress control and what an attacker sees

A pull request adds a small test helper. Inside it is a new dependency, and that dependency has an install script. When your workflow runs `npm ci`, the script runs too. It runs on your runner, with whatever access the job has. Two questions decide how bad this is: what can the script read, and where can it send it?

Runner hardening is the set of controls that keep both answers small. You limit what a compromised step can reach. You make sure nothing it leaves behind survives the job. And you stop it from sending data to places your build never needs.

## What a compromised step can reach

A **step** is one `run:` command or one action inside a job. All steps in a job run on the same machine, as the same user. So a malicious step can usually reach the following.

| What | Why it is there |
|---|---|
| Environment variables | Secrets you pass with `env:` are plain text inside the step |
| Files | The checked-out code, caches, installed tools and anything earlier steps wrote to disk |
| Runner memory | The runner process holds the secrets for the whole job. On GitHub-hosted runners, steps can use `sudo`, so they can read that memory |
| The token | The job's `GITHUB_TOKEN`, with whatever permissions the job grants, plus any token that checkout saved on disk |

Reading runner memory is the technique the compromised `tj-actions/changed-files` action used to print secrets into build logs.

GitHub **masks** known secret values in logs, which means it replaces them with `***`. Masking helps against accidents. It does not stop a step from encoding a secret or sending it over the network.

## Ephemeral and just-in-time runners

If an attacker can leave something behind, such as a changed tool, a poisoned file or a background process, the next job on that machine inherits it. The fix is to make runners short-lived.

- **GitHub-hosted runners** give each job a fresh virtual machine and throw it away afterwards.
- **Ephemeral self-hosted runners** are registered with the `--ephemeral` flag. The runner takes one job and then removes itself.
- **Just-in-time (JIT) runners** start from a one-job configuration that you request from the GitHub REST API at the moment you need a runner.
- **Actions Runner Controller** (ARC) on Kubernetes can create and remove short-lived runners like these for you.

Registering an ephemeral self-hosted runner looks like this, run from the runner's folder with a registration token from **Settings > Actions > Runners > New self-hosted runner**:

```bash
./config.sh --url https://github.com/my-org/octo-app --token "$RUNNER_REG_TOKEN" --ephemeral
```

Short-lived runners do not protect things stored outside the runner, such as the Actions cache or artifacts. Treat those as untrusted input too.

## Egress control on hosted runners

**Egress** means outbound network traffic. Even a fresh runner can leak a secret in the seconds a job runs, so the next control is to decide where the job may connect.

On GitHub-hosted runners, a tool such as **StepSecurity Harden-Runner** (`step-security/harden-runner`) watches every outbound call from the job. It has two main modes:

- `egress-policy: audit` records every endpoint the job contacts and lets all traffic through.
- `egress-policy: block` allows only the endpoints in `allowed-endpoints` and blocks the rest.

Start in audit mode, look at the endpoints your job really uses, then switch to block mode with that list. Harden-Runner must be the first step in the job. StepSecurity offers a free tier for public repositories; check the current pricing page for private repositories. For self-hosted runners, use your own network controls, such as firewall or proxy rules.

With egress blocked, a malicious script can still read a secret, but it has nowhere to send it.

## Separate build and deploy jobs

Think of a kitchen. The delivery driver can drop off boxes at the back door, but cannot walk into the office where the cash is kept.

Your **build job** is the back door. It installs packages and runs tests, so it runs code you did not write. Give it no secrets and a read-only token. It packages its output as an **artifact**, and nothing else crosses over.

Your **deploy job** is the office. It uses a protected **environment**, gets its secrets or its cloud identity only there, and never runs `npm install` or the project's tests. Each job runs on its own runner, so deploy secrets never share a machine with untrusted code.

## `persist-credentials: false`

By default, `actions/checkout` saves the token on the runner's disk so that later Git commands can use it. Any later step in the job can read it there. Set `persist-credentials: false` unless a later step really needs to push.

## Worked example

```yaml
name: build-and-deploy
on:
  push:
    branches: [main]
permissions: {}
jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: step-security/harden-runner@v2
        with:
          egress-policy: block
          allowed-endpoints: >
            github.com:443
            api.github.com:443
            registry.npmjs.org:443
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/upload-artifact@v4
        with:
          name: app
          path: dist/
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: production
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: app
          path: dist/
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.AWS_ROLE_ARN }}
          aws-region: ${{ vars.AWS_REGION }}
      - run: aws s3 sync dist/ "s3://${{ vars.DEPLOY_BUCKET }}"
```

The build job runs untrusted code with no secrets, no saved token and a short egress list. The deploy job never checks out or runs project code; it downloads the artifact and uses OIDC through the `production` environment. In a real job the allow list is longer, so build it from an audit run. Pin each action to a full commit SHA in your own files.

## Try it

1. In a public repository you own, create `.github/workflows/runner-visibility.yml` on a new branch with this content:

```yaml
name: runner-visibility
on: workflow_dispatch
permissions:
  contents: read
jobs:
  look:
    runs-on: ubuntu-latest
    steps:
      - uses: step-security/harden-runner@v2
        with:
          egress-policy: audit
      - uses: actions/checkout@v5
      - name: What can this step see
        run: |
          env | cut -d= -f1 | sort
          ls -la "$GITHUB_WORKSPACE"
      - name: Try to call out
        run: curl -sS --max-time 10 -o /dev/null -w '%{http_code}' https://example.com
```

2. Go to **Actions > runner-visibility > Run workflow**, pick your branch and run it. The first step prints the names (not values) of every environment variable and lists the workspace. The last step prints `200`.
3. Change `egress-policy: audit` to `egress-policy: block` and add `allowed-endpoints` with `github.com:443` and `api.github.com:443`, indented as in the worked example. Run it again.
4. The curl step now fails with an error instead of a status code, and the job shows the blocked call in Harden-Runner's summary.
5. Clean up: delete the branch, or delete the workflow file.

## Common mistakes

- Passing deploy secrets to the same job that runs `npm install` or the tests.
- Treating log masking as protection against theft.
- Reusing a self-hosted runner for many jobs without `--ephemeral` or JIT configuration.
- Switching straight to block mode without an audit run, which breaks the build, or allowing whole wide domains to make the errors go away.
- Leaving checkout's default credential saving on in jobs that never push.

## Key terms

- **Ephemeral runner**: a self-hosted runner that runs one job and then removes itself.
- **Just-in-time runner**: a runner started from a one-job configuration requested from the API.
- **Egress**: outbound network traffic from the runner.
- **Allow list**: the only endpoints a job may contact.
- **Masking**: hiding known secret values in logs; it does not stop exfiltration.
- **`persist-credentials`**: the checkout input that controls whether the token is saved on disk.
