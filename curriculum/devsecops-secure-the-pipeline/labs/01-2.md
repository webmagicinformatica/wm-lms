# Lab: Run OpenSSF Scorecard and rank your top risks

**Goal**

You will run OpenSSF Scorecard (an automated set of security checks on a repository) on your fork, record its three lowest checks, and rank the five risks you would fix first, each mapped to the OWASP Top 10 CI/CD Security Risks.

This completes your baseline. Later labs harden the same fork, and you can measure your progress against it.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 13 minutes.
- **Cost:** free. GitHub Actions on public repositories with standard GitHub-hosted runners is free. You need no paid plan and no cloud account.

**Before you start**

Continue in your fork `<your-username>/octo-app` from **Lab: Fork the sample app and inventory its workflows**. `THREATS.md` on `main` should already hold your feature and workflow inventory.

## Run OpenSSF Scorecard

1. Select the **Actions** tab. You will see the message "Workflows aren't being run on this forked repository". You have now read every workflow, so select **I understand my workflows, go ahead and enable them**.
2. Your earlier commits to `main` did not start any workflows, because they were still disabled at that time. Once workflows are enabled, any workflow that has a `push` trigger will run on your later commits. Some of these may fail because the fork has no secrets. That is expected. Only the Scorecard run needs to be green.
3. In the left sidebar, select the Scorecard workflow. Its name contains "Scorecard". The file is in `.github/workflows/`.
4. If a banner says the workflow is disabled, select **Enable workflow**.
5. Select **Run workflow**. Leave **Use workflow from** set to **Branch: main**, then select the green **Run workflow** button.
6. If no Scorecard workflow is listed, or it has no **Run workflow** button, create one:
   1. Select **Code > Add file > Create new file**.
   2. In the name field, type `.github/workflows/scorecard.yml`.
   3. Paste the YAML below.
   4. Commit it to `main` with the message `Add Scorecard workflow`.
   5. Go back to step 3 of this part.

   ```yaml
   name: Scorecard baseline

   on:
     workflow_dispatch:

   permissions: read-all

   jobs:
     scorecard:
       name: Scorecard analysis
       runs-on: ubuntu-latest
       steps:
         - name: Check out code
           uses: actions/checkout@v5
           with:
             persist-credentials: false

         - name: Run Scorecard
           uses: ossf/scorecard-action@v2.4.0
           with:
             results_file: results.json
             results_format: json
             publish_results: false

         - name: Write results to the run summary
           run: |
             {
               echo "## OpenSSF Scorecard"
               echo ""
               echo "Overall score: $(jq -r '.score' results.json)"
               echo ""
               echo "| Check | Score | Reason |"
               echo "|---|---|---|"
               jq -r '.checks | sort_by(.score) | .[] | "| \(.name) | \(.score) | \(.reason) |"' results.json
             } >> "$GITHUB_STEP_SUMMARY"
   ```

   This workflow has only a manual trigger, so it runs only when you select **Run workflow**. It uses version tags so that it runs as written. Check the Scorecard action's releases page for a newer version. A later lab pins actions to full commit SHAs.

7. Wait for the run to finish. It usually takes a minute or two. A green check mark means the analysis ran. Scorecard does not fail the run because of low scores.

## Read the results and record the three lowest checks

1. Select the finished run. On the **Summary** page, scroll down to the job summary. It shows the overall score and a table of checks, with a score from 0 to 10 and a reason for each. The fallback workflow sorts the table from lowest to highest score.
2. A score of `-1` means the check was inconclusive. One common cause is that the default token cannot read some settings, such as branch protection. Do not count inconclusive checks as your lowest three. Note them below the table instead.
3. If the provided workflow uploads its results to code scanning rather than to the summary, open **Security > Code scanning** instead. Each failing Scorecard check appears there as an alert with its score.
4. Edit `THREATS.md` again. In **Scorecard: three lowest checks**, add the three checks with the lowest real scores, with each score and reason.

## Rank your top five risks and commit

1. Read through your inventory and your Scorecard results. For each candidate risk, fill in one row of the threat table:
   - **asset:** what is at risk, for example a deploy secret or the image registry
   - **threat:** what could go wrong
   - **control:** what would stop it
   - **owner:** who is responsible for that control
2. Map each threat to one OWASP Top 10 CI/CD Security Risk:

   | Id | Risk |
   |---|---|
   | CICD-SEC-1 | Insufficient Flow Control Mechanisms |
   | CICD-SEC-2 | Inadequate Identity and Access Management |
   | CICD-SEC-3 | Dependency Chain Abuse |
   | CICD-SEC-4 | Poisoned Pipeline Execution (PPE) |
   | CICD-SEC-5 | Insufficient PBAC (Pipeline-Based Access Controls) |
   | CICD-SEC-6 | Insufficient Credential Hygiene |
   | CICD-SEC-7 | Insecure System Configuration |
   | CICD-SEC-8 | Ungoverned Usage of 3rd Party Services |
   | CICD-SEC-9 | Improper Artifact Integrity Validation |
   | CICD-SEC-10 | Insufficient Logging and Visibility |

3. Give each risk two ratings from 1 (low) to 3 (high):
   - **impact:** how bad it would be
   - **likelihood:** how easy or probable it is

   Multiply the two to get the **score**, then order the rows from highest to lowest score. When two scores are equal, put the one with the higher impact first.

   Here is an example row. Yours depends on what you found:

   | Rank | Asset | Threat | OWASP CI/CD risk | Impact (1-3) | Likelihood (1-3) | Score | Control | Owner |
   |---|---|---|---|---|---|---|---|---|
   | 1 | Repository contents | A workflow has no `permissions:` block, the default is read and write, so any step can push code | CICD-SEC-5 | 3 | 2 | 6 | Set `permissions: {}` at the top and grant per job | Platform team |

4. Keep your top five risks in **Top five risks**, numbered 1 to 5.
5. Select **Commit changes...** with the commit message `Add Scorecard results and top five risks`. Choose **Commit directly to the `main` branch**, then select **Commit changes**.

**Check your work**

You are done when all of these are true:

- **Scorecard:** the **Actions** tab shows a Scorecard run with a green check mark.
- **Risks:** `THREATS.md` contains the three lowest Scorecard checks and five ranked risks. Each risk has an asset, threat, OWASP CI/CD risk, impact, likelihood, control and owner.
- **Committed:** the file history on `main` shows your commits. To check, open `THREATS.md` and select **History**.

**Clean up**

Nothing to clean up. Keep your fork and `THREATS.md`, because the next labs harden this same repository.

If the provided Scorecard workflow runs on a schedule and you do not want it to run, open **Actions**, select the workflow, then select **...** > **Disable workflow**. It costs nothing on a public repository either way.
