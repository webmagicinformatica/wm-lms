# Capstone lab, part 5: Verify, release and record your evidence

**Goal**

You verify the build's attestation yourself in a Codespace, cut a `v1.0.0` release with generated notes, collect the last evidence, tick all 12 checklist items, and then remove everything you created in Azure.

**Where and cost**

- **Where:** a Codespace for a few commands, the GitHub web UI and the Azure portal.
- **Time:** about 15 minutes.
- **GitHub cost:** none on a free account if your fork stays **public**. Standard GitHub-hosted runners are free for public repositories.
- **Azure cost:** the App Service runs on the **Free (F1)** tier, and the Entra ID app registration is free. The Terraform state storage account is billed by use; a state file is very small.

**Before you start**

Continue in your `my-org/octo-app` fork from **Capstone lab, part 4: Run the pull request checks and deploy to production**. Keep `CHECKLIST.md` open: each step says which items it proves.

## Step 1: Verify the attestation yourself and cut a release

1. On the fork's **Code** tab, select **Code > Codespaces > Create codespace on main**. Wait for the terminal to open.
2. Download the package from the latest pipeline run and verify it:

```bash
RUN_ID=$(gh run list --workflow pipeline.yml --branch main --status success --limit 1 --json databaseId --jq '.[0].databaseId')
gh run download "$RUN_ID" --name app-package --dir /tmp/capstone
gh attestation verify /tmp/capstone/app.zip --repo my-org/octo-app
```

   The last command prints the file's digest, then reports that verification succeeded and shows the signing workflow. Take a screenshot (item 10). If it reports an authentication or permission error, run `unset GITHUB_TOKEN` and then `gh auth login`, follow the prompts, and run the command again.
3. Create and push a version tag:

```bash
git pull origin main
git tag v1.0.0
git push origin v1.0.0
```

   Git reports the new tag as pushed. The **Release** workflow starts. The **Pipeline** workflow does not, because it only triggers on branches.
4. When the Release run is green, open **Releases** on the **Code** tab. `v1.0.0` lists the merged pull request under generated notes, plus a **Full Changelog** link. Copy the release URL (item 11).
5. In GitHub, go to **Code > Codespaces**, open the **...** menu next to your codespace and select **Stop codespace**.

## Step 2: Record your evidence

1. Go to **Settings > Secrets and variables > Actions**. On the **Secrets** tab, take a screenshot showing no Azure secrets. In the Azure portal, take a screenshot of the app registration's **Federated credentials** tab (item 8).
2. Copy the URL of `.github/workflows/pipeline.yml` on `main` (item 6).
3. On `main`, open `CHECKLIST.md`, select the pencil icon, and change each `- [ ]` to `- [x]`. Paste the run link, comment link or screenshot reference next to each item. Commit directly to `main`.
4. Open **Actions**. No new Pipeline run appears for that commit, because pushes that change only Markdown files are ignored. Take a screenshot of the run list (item 12, second half).

**Check your work**

You are done when all 12 checklist items in `CHECKLIST.md` are ticked, each with a run link or a screenshot as evidence. In particular, confirm that:

- the pull request shows passing `lint`, two `test` jobs and a Terraform plan comment;
- the run on `main` shows two approvals, a passing smoke check and a verified attestation;
- GHCR holds an image tagged with the merge commit's SHA;
- **Releases** shows `v1.0.0` with generated notes.

Then watch "Capstone walk-through: the reference solution" and compare each choice with your own.

**Clean up**

1. **Azure:** open **Resource groups > `rg-octo-capstone`**, select **Delete resource group**, type the name to confirm, and select **Delete**. This removes the web app, the App Service plan and the storage account. CLI fallback: `az group delete --name rg-octo-capstone --yes`.
2. **Entra ID:** go to **Microsoft Entra ID > App registrations > All applications > `octo-capstone-deployer` > Delete**, then confirm. Its federated credentials are removed with it. CLI fallback: `az ad app delete --id <client-id>`, using the client ID you saved.
3. **Self-hosted runner:** this lab does not use one. If a runner from "Lab: Register a self-hosted runner and run a job on it" is still listed under **Settings > Actions > Runners**, open it and select **Remove**.
4. **Codespace:** make sure it is stopped. To free its storage too, choose **Delete** from the same **...** menu.
5. **Optional:** because Azure is gone, the next deploy would fail. To pause the pipeline, open **Actions > Pipeline**, select the **...** menu, and choose **Disable workflow**. You can also delete the image under **Packages > `octo-app` > Package settings > Delete this package**.
