# Lab: Gate production behind an approval and attest the build

**Goal**

You create a `production` environment with yourself as the required reviewer and approve a deploy job from the run page. Then you add `actions/attest-build-provenance` to a build job, so the release workflow produces a package with signed provenance.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 15 minutes.
- **Cost:** nothing on a free GitHub account, as long as your practice repository is **public**.
  - Standard GitHub-hosted runners are free for public repositories.
  - Environments with required reviewers and artifact attestations are available for public repositories on the Free plan. Private repositories need a paid plan for these features. Check the current GitHub documentation if your repository is private.

**Before you start**

Continue in your practice repository from **Lab: Trigger a script injection, then fix it**. You need `.github/workflows/release.yml` with the job-level `contents: write` block from **Lab: A read-only token with write access for one job**.

## Part 1: Gate production behind an approval

1. Go to **Settings > Environments** and click **New environment**.
    - **Name:** `production`
    - Click **Configure environment**.

2. Under **Deployment protection rules**:
    - Tick **Required reviewers**. In the search box, type your username and select yourself.
    - Leave **Prevent self-review** unticked. If you tick it, you cannot approve your own run, and you are the only reviewer.
    - Leave **Wait timer** off.
    - Click **Save protection rules**.

3. Under **Deployment branches and tags**:
    - Choose **Selected branches and tags**.
    - Click **Add deployment branch or tag rule**.
    - **Ref type:** Branch. **Name pattern:** `main`.
    - Click **Add rule**.

    Now only runs from `main` can deploy to `production`.

4. Edit `.github/workflows/release.yml`. Replace the whole file with this version, then commit it:

    ```yaml
    name: Release

    on:
      workflow_dispatch:

    permissions:
      contents: read

    jobs:
      deploy:
        runs-on: ubuntu-latest
        environment: production
        steps:
          - name: Pretend to deploy
            run: echo "Deploying commit $GITHUB_SHA to production"

      release:
        needs: deploy
        runs-on: ubuntu-latest
        permissions:
          contents: write
        steps:
          - name: Create a draft release
            env:
              GH_TOKEN: ${{ github.token }}
            run: |
              gh release create "lab-v$GITHUB_RUN_NUMBER" \
                --repo "$GITHUB_REPOSITORY" \
                --target "$GITHUB_SHA" \
                --draft \
                --title "Lab release $GITHUB_RUN_NUMBER" \
                --notes "Draft release created by the Lock down a workflow lab."
    ```

5. Run **Release** from **Actions > Release > Run workflow** and open the run page.
    1. The `deploy` job does not start. The run page shows that `production` is waiting for review, and a **Review deployments** button appears.
    2. Click **Review deployments**. Tick **production** and type a comment such as `Approved in lab`. Click **Approve and deploy**.
    3. The `deploy` job runs, then `release` runs. The run page now records your approval of the `production` deployment.

    If you click **Reject** instead, the deploy job does not run, and neither does the `release` job that depends on it.

## Part 2: Attest the build

6. Edit `.github/workflows/release.yml`. Replace the whole file with this final version, then commit it:

    ```yaml
    name: Release

    on:
      workflow_dispatch:

    permissions:
      contents: read

    jobs:
      build:
        runs-on: ubuntu-latest
        permissions:
          contents: read
          id-token: write
          attestations: write
        steps:
          - name: Check out the code
            uses: actions/checkout@v5

          - name: Package the source
            run: |
              mkdir -p dist
              git archive --format=tar.gz -o dist/app.tar.gz HEAD

          - name: Attest build provenance
            uses: actions/attest-build-provenance@v2
            with:
              subject-path: dist/app.tar.gz

          - name: Upload the package
            uses: actions/upload-artifact@v4
            with:
              name: app-package
              path: dist/app.tar.gz
              retention-days: 7

      deploy:
        needs: build
        runs-on: ubuntu-latest
        environment: production
        steps:
          - name: Pretend to deploy
            run: echo "Deploying commit $GITHUB_SHA to production"

      release:
        needs: deploy
        runs-on: ubuntu-latest
        permissions:
          contents: write
        steps:
          - name: Create a draft release
            env:
              GH_TOKEN: ${{ github.token }}
            run: |
              gh release create "lab-v$GITHUB_RUN_NUMBER" \
                --repo "$GITHUB_REPOSITORY" \
                --target "$GITHUB_SHA" \
                --draft \
                --title "Lab release $GITHUB_RUN_NUMBER" \
                --notes "Draft release created by the Lock down a workflow lab."
    ```

    The `build` job needs two extra permissions:
    - `id-token: write` lets the job request a short-lived OIDC identity token, which is used to sign the attestation.
    - `attestations: write` lets the job store the attestation.

7. Run **Release** again. Approve `production` when asked, as in Step 5.
    - In the `build` job, the **Attest build provenance** step reports that an attestation was created for `app.tar.gz` and links to it.
    - The run summary page lists `app-package` under **Artifacts**.
    - Wait until all three jobs have green checks.

**Check your work**

- A **Release** run page records your approval of the `production` deployment before the `deploy` job ran.
- The latest **Release** run has three green jobs, its **Attest build provenance** step reports an attestation for `app.tar.gz`, and `app-package` is listed under **Artifacts**.

**Clean up**

Keep the `production` environment, `release.yml` and the latest run's `app-package` artifact: the next lab downloads it and verifies its attestation. The artifact expires after 7 days, so do the next lab within that time or run **Release** again first.
