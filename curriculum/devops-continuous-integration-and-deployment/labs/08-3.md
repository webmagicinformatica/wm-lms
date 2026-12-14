# Lab: Attest the build and verify where it came from

**Goal**

You ship a visible new version through the approval gate and add a build provenance attestation in the same run. Then you verify the deployed file with `gh attestation verify`, and prove that a tampered copy fails. Finally you remove everything you created in Azure.

**Where and cost**

- **Where:** a Codespace for the code change and the `gh` commands, the GitHub web UI for the approval, and the Azure portal for the clean-up.
- **Time:** about 15 minutes.
- **Cost:** designed to cost nothing. The App Service uses the **Free F1** tier, Microsoft Entra ID app registrations are free, GitHub Actions minutes are free for public repositories, and Codespaces use your free monthly hours.

**Before you start**

Continue from **Lab: Deploy with OIDC behind a production approval**. The web app must serve the sample app from a successful, approved **Deploy to Azure** run.

## Step 1: Ship a new version with an attestation

Now you make a visible change and add a build provenance attestation in the same push. That way one run builds, attests and deploys the new version.

1. On your fork, select **Code > Codespaces > Create codespace on main**. If you already have one, open it and run `git pull`.
2. In the code, find the text one route returns, for example the message for `GET /`, and change it to something you will recognise, such as `Hello from version 2`.
3. Open `.github/workflows/deploy.yml` and make two changes to the `build` job. Leave the `deploy` job as it is.

   First, give the `build` job its own `permissions`, directly under `runs-on: ubuntu-latest`:

```yaml
    permissions:
      contents: read
      id-token: write
      attestations: write
```

   Second, add this step between **Package production files** and the `actions/upload-artifact` step:

```yaml
      - name: Attest build provenance
        uses: actions/attest-build-provenance@v2
        with:
          subject-path: app.zip
```

   The attestation is signed with a short-lived OIDC identity, which is why `build` now needs `id-token: write`. `attestations: write` lets it store the attestation on GitHub.

4. In the Codespace terminal, commit and push both changes together:

```bash
git add .
git commit -m "Version 2 with build provenance attestation"
git push
```

`git push` prints a short summary ending with a line that shows `main` moving to your new commit.

5. In the browser, open **Actions > Deploy to Azure** and the newest run.
   - When `build` finishes, open its **Attest build provenance** step. The log shows that an attestation was created and gives a link to it.
   - Select **Review deployments**, tick **production**, and select **Approve and deploy**.
6. When `deploy` finishes, open the environment URL again. You should see your new text.

If you use the web editor instead of a Codespace, each commit starts its own run. Approve only the newest run, and use **Cancel workflow** on the older one.

## Step 2: Verify the attestation

Run these commands in the Codespace terminal:

```bash
REPO="my-user/octo-app"   # change to your fork
RUN_ID=$(gh run list --repo "$REPO" --workflow deploy.yml --limit 1 --json databaseId --jq '.[0].databaseId')
mkdir -p ~/verify && cd ~/verify
gh run download "$RUN_ID" --repo "$REPO" --name app
gh attestation verify app.zip --repo "$REPO"
```

- `gh run download` puts `app.zip` in the `~/verify` folder.
- `gh attestation verify` does three things:
  - It computes the file's SHA-256 digest.
  - It loads the matching attestation from GitHub.
  - It reports that verification succeeded. It also shows the repository and the workflow that built the file.

Now prove that the check means something. Change one byte of a copy and verify it again:

```bash
cp app.zip tampered.zip
echo "extra" >> tampered.zip
gh attestation verify tampered.zip --repo "$REPO"
```

This time the command fails. The digest is different, so no attestation matches it.

If `gh` reports an authentication or permission error in the Codespace, sign in with your own account and run the commands again:

```bash
unset GITHUB_TOKEN
gh auth login
```

You can also download the artifact from the run page, under **Artifacts**. The browser download wraps `app.zip` in another zip, so unzip it once, then run `gh attestation verify` on any machine where `gh` is installed and signed in.

**Check your work**

You are done when all three of these are true:

1. **The app URL serves the new version.** The web app's default domain shows the text you changed in Step 1.
2. **The run shows the approval.** The run page for the latest **Deploy to Azure** run shows that you approved the `production` deployment before the `deploy` job ran.
3. **Verification passes.** `gh attestation verify app.zip --repo "$REPO"` reports that verification succeeded, and the tampered copy fails.

As a final check, open **Settings > Secrets and variables > Actions** in your fork. There is no Azure secret anywhere: the deployment used only OIDC and the three ID variables.

**Clean up**

1. **Delete the resource group.** In the Azure portal, open **Resource groups > `rg-actions-lab` > Delete resource group**, type `rg-actions-lab` to confirm, and select **Delete**.

   This removes the web app, the plan and the role assignment.
2. **Delete the app registration.** Open **Microsoft Entra ID > App registrations > All applications > `gh-actions-lab-deploy`**, select **Delete**, and confirm.

   The registration moves to **Deleted applications**. You can delete it permanently from there.
3. **Disable the deploy workflow** so later pushes don't wait on an app that no longer exists. In your fork, open **Actions > Deploy to Azure**, select the **...** menu and choose **Disable workflow**.

   You can also delete the `production` environment under **Settings > Environments**.
4. **Stop the Codespace.** Open `https://github.com/codespaces`, select **...** next to your Codespace and choose **Stop codespace**. Delete it if you no longer need it.

**CLI fallback for steps 1 and 2 (Cloud Shell):**

```bash
az group delete --name rg-actions-lab --yes
az ad app delete --id "$(az ad app list --display-name gh-actions-lab-deploy --query '[0].appId' -o tsv)"
```

Both commands print nothing when they succeed. The resource group deletion can take a few minutes to finish.

**Optional follow-up:** the same pattern works on AWS. GitHub's OIDC token is trusted by an IAM role, and the workflow deploys a static site to S3. That variant is a separate, optional lab.
