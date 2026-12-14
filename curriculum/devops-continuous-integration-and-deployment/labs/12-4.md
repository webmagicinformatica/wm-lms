# Capstone lab, part 4: Run the pull request checks and deploy to production

**Goal**

You open the pull request and watch lint, the test matrix with Postgres and the Terraform plan run, and prove that a newer push cancels the older run. Then you merge, approve Terraform apply and the deploy, and see the app answer on Azure.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 15 minutes.
- **GitHub cost:** none on a free account if your fork stays **public**. Standard GitHub-hosted runners are free for public repositories.
- **Azure cost:** the App Service runs on the **Free (F1)** tier, and the Entra ID app registration is free. The Terraform state storage account is billed by use; a state file is very small.

**Before you start**

Continue in your `my-org/octo-app` fork from **Capstone lab, part 3: Write the end-to-end pipeline**. Keep `CHECKLIST.md` open: each step says which items it proves.

## Step 1: Run the pull request checks

1. Go to **Pull requests > New pull request**. Set **base repository** to your fork (`my-org/octo-app`), base: `main`, compare: `capstone-pipeline`. A fork's compare page starts with the upstream repository as the base, so check this carefully. Select **Create pull request**, enter the title `Add capstone pipeline`, and select **Create pull request** again.
2. In the **Checks** area of the pull request, you should see `lint`, `test (node 22)`, `test (node 24)` and `terraform plan` start in parallel (items 1 and 3).
3. While they are still running, prove the concurrency setting. On the **Code** tab, switch to `capstone-pipeline`, open `README.md`, select the pencil icon, add one line such as `Pipeline added in the capstone lab.`, and commit directly to the branch. On the **Actions** tab, the earlier run for this pull request now shows as **Cancelled**, and a new run starts. Take a screenshot (item 12, first half).
4. When the new run finishes, open a `test` job and expand **Initialize containers**. You should see the Postgres image start and the health check report healthy before the steps begin. Copy the job URL (item 2).
5. Go back to the **Conversation** tab of the pull request. A comment titled **Terraform plan** lists one App Service plan and one Linux web app to add (item 4). Copy the comment's link from its **...** menu.

If `terraform plan` fails, see the troubleshooting list at the end of this part.

## Step 2: Merge, approve and deploy

1. In the pull request, select **Merge pull request**, then **Confirm merge**.
2. Open **Actions > Pipeline** and select the new run on `main`. The graph shows `lint` and the two `test` jobs, then `image` and `package`, then `terraform apply` with the status **Waiting**.
3. Select **Review deployments**, tick **production**, optionally add a comment, and select **Approve and deploy**. Terraform creates the plan and the web app, which can take a few minutes (item 7).
4. When `deploy` reaches **Waiting**, approve it the same way. You approve twice because both jobs use the protected `production` environment.
5. Open the `deploy` job. The **Verify the attestation before deploying** step reports that verification succeeded and names this repository's workflow as the signer. The **Smoke check** step prints the response from `/health`. The first request to a Free-tier app can be slow; the retries cover that. Copy the job URL (items 9 and 10).
6. Back on the run summary, the `deploy` box in the graph shows the app URL. Open it and add `/health` to the address to see the app answer.
7. On the fork's **Code** tab, find **Packages** in the right-hand sidebar and open `octo-app`. The tag is a 40-character commit SHA. Compare it with the merge commit on the **Commits** page, using the copy-SHA button. Take a screenshot (item 5). The PR runs had no `image` job, so nothing was pushed from the pull request. If the package shows as private and you want it public, use **Package settings > Danger Zone > Change visibility**.

## Troubleshooting

- **"No matching federated identity record found"**: the token's subject did not match a credential. Check the organization, repository and environment names in Entra ID against GitHub exactly, including upper and lower case.
- **`AuthorizationFailed` or 403 on the state blob**: a role assignment is missing or has not applied yet. Wait a few minutes, then use **Re-run failed jobs**.
- **Subscription not registered to use namespace Microsoft.Web**: register the provider as described in Step 2 of **Capstone lab, part 1: Fork the app and prepare Terraform state storage**.
- **The web app name is already taken**: change `AZURE_WEBAPP_NAME` and re-run.
- **A quota or SKU error when the plan is created**: read the message, then check the App Service documentation for Free-tier limits in your region.

**Check your work**

- The pull request shows passing `lint`, two `test` jobs and a Terraform plan comment (items 1 to 4), and the run list shows one cancelled pull request run (item 12, first half).
- The run on `main` shows two approvals, a verified attestation and a passing smoke check (items 7, 9 and 10).
- GHCR holds an image tagged with the merge commit's SHA (item 5).

**Clean up**

Keep everything, including the Azure resources: the last part verifies the attestation yourself and cuts a release.
