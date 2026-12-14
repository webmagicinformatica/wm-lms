# Lab: Compare the images and add a Trivy gate

**Goal**

You rebuild the image from the new Dockerfile, check that it runs and has no shell, and compare its size and CVE counts with the original. Then you write a CI job that sends Trivy results to the Security tab and fails on critical vulnerabilities.

**Where and cost**

- **Environment:** a GitHub Codespace on your public fork.
- **Time:** about 12 minutes.
- **Cost:** nothing on a free GitHub account, as long as you stay inside the free monthly Codespaces allowance. The default 2-core machine is enough. Check your remaining allowance under **Settings > Billing and licensing**.

**Before you start**

Continue in your fork's Codespace, on the `harden-image` branch, from **Lab: Lint the Dockerfile and rebuild it on distroless**.

## Rebuild, rescan and compare

1. Build the new image:

    ```bash
    docker build -t octo-app:after .
    ```

2. Check that it runs:

    ```bash
    docker run --rm -d -p 3000:3000 --name octo-app-test octo-app:after
    sleep 2
    docker logs octo-app-test
    curl -i http://localhost:3000/
    docker stop octo-app-test
    ```

    - The logs show the app's start-up message.
    - `curl` prints an HTTP status line. Any status, even `404`, proves the server is listening.

3. Confirm there is no shell in the final image:

    ```bash
    docker run --rm --entrypoint sh octo-app:after
    ```

    This fails with an error saying the `sh` executable is not found. That is expected. When you need to debug an image like this, use a debug container or the distroless `debug` variant in a test environment, as covered in the lesson on smaller attack surfaces.

4. Scan the new image and compare sizes:

    ```bash
    trivy image --scanners vuln --severity HIGH,CRITICAL octo-app:after
    docker image ls octo-app
    ```

    Fill in the "After" column in `THREATS.md`. You should see:

    - a much smaller size;
    - far fewer operating system findings.

    If findings remain in the `Node.js` target, they come from the app's own dependencies, not the base image. Fix those through Dependabot pull requests, as in the dependencies lab.

5. Remove the comparison file so it is not committed:

    ```bash
    rm Dockerfile.before
    ```

## Add the Trivy gate

6. Create the workflow file:

    ```bash
    mkdir -p .github/workflows
    cat > .github/workflows/image-scan.yml <<'EOF'
    name: Image scan

    on:
      pull_request:
      push:
        branches: [main]
      workflow_dispatch:

    permissions: {}

    env:
      TRIVY_VERSION: PIN_ME

    jobs:
      trivy:
        runs-on: ubuntu-latest
        permissions:
          contents: read
          security-events: write
        steps:
          - name: Check out
            uses: actions/checkout@v5
            with:
              persist-credentials: false

          - name: Build image
            run: docker build -t octo-app:ci .

          - name: Install pinned Trivy
            run: |
              curl -sfL "https://raw.githubusercontent.com/aquasecurity/trivy/${TRIVY_VERSION}/contrib/install.sh" \
                | sudo sh -s -- -b /usr/local/bin "${TRIVY_VERSION}"
              trivy --version

          - name: Write SARIF report
            run: trivy image --scanners vuln --format sarif --output trivy.sarif octo-app:ci

          - name: Upload to code scanning
            uses: github/codeql-action/upload-sarif@v4
            with:
              sarif_file: trivy.sarif
              category: trivy-image

          - name: Fail on critical vulnerabilities
            run: trivy image --scanners vuln --severity CRITICAL --exit-code 1 octo-app:ci
    EOF
    ```

    The step order matters:

    1. The SARIF step always succeeds and reports every severity.
    2. The upload step sends the report to code scanning.
    3. Only then does the gate step fail the job on a critical finding.

    Because the gate comes last, findings reach the Security tab even when the build is blocked.

7. Pin the workflow to the Trivy version you installed in the first image lab:

    ```bash
    TRIVY_VERSION="v$(trivy --version | awk '/^Version:/ {print $2; exit}')"
    sed -i "s/PIN_ME/${TRIVY_VERSION}/" .github/workflows/image-scan.yml
    grep -n "TRIVY_VERSION:" .github/workflows/image-scan.yml
    ```

    - The `grep` line shows `TRIVY_VERSION: v0.x.y` with your version.
    - If it still shows `PIN_ME`, the install step in CI will fail. Re-run the commands.
    - In your own pipelines, also pin `actions/checkout` and `codeql-action` to full commit SHAs with a version comment, as covered in the lessons on pinning actions.

**Check your work**

You are done when all of these are true:

- `THREATS.md` shows the "After" image is **smaller** and has **fewer high and critical CVEs** than the "Before" image.
- `docker run --rm --entrypoint sh octo-app:after` fails because there is no shell.
- `.github/workflows/image-scan.yml` exists and its `TRIVY_VERSION:` line shows your pinned version, not `PIN_ME`.

**Clean up**

Keep the Codespace, the `harden-image` branch and the local images: the next lab uses them. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**). Codespaces storage counts against your allowance while a codespace exists, even when it is stopped. Nothing is committed yet; the next lab commits and pushes it.
