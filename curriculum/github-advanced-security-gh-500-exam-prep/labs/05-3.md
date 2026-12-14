# Lab: Upload a third-party SARIF file and dismiss a false positive

**Goal**

You upload results from a second, third-party scanner with `github/codeql-action/upload-sarif`, keeping them in their own category. Then you filter the code scanning alerts by tool and dismiss one third-party alert as a false positive with a comment.

**Where and cost**

- **Environment:** the GitHub web UI in your browser. An optional fallback uses the GitHub CLI (`gh`).
- **Time:** about 15 minutes, including a wait for the workflow runs.
- **Cost:** nothing, as long as the repository stays **public**. Code scanning and GitHub-hosted Actions runners are free for public repositories.

**Before you start**

Continue in your fork from **Lab: Block a pull request with a CodeQL finding and fix it**. You need `.github/workflows/codeql.yml` and `api/search.js` on `main`. As before, set **base repository** to your own fork when you open a pull request.

## Upload a third-party SARIF file

The sample scanner here is a stand-in for any third-party tool that writes SARIF. If your fork already includes the course's sample SARIF file, use its path in step 5 and skip step 3.

1. On the **Code** tab, open the branch dropdown. Type `lab-sarif-upload` and click **Create branch lab-sarif-upload from main**.
2. With `lab-sarif-upload` selected, click **Add file > Create new file**.
3. **Name your file:** `security/sample-scanner.sarif` and paste:

   ```json
   {
     "version": "2.1.0",
     "runs": [
       {
         "tool": {
           "driver": {
             "name": "wmi-sample-scanner",
             "informationUri": "https://example.com/wmi-sample-scanner",
             "rules": [
               {
                 "id": "WMI001",
                 "name": "RouteWithoutInputValidation",
                 "shortDescription": { "text": "Route handler without input validation" },
                 "fullDescription": { "text": "The route reads request parameters without validating them." },
                 "defaultConfiguration": { "level": "warning" },
                 "properties": { "tags": ["security"], "security-severity": "5.0" }
               },
               {
                 "id": "WMI002",
                 "name": "DatabasePoolWithoutTls",
                 "shortDescription": { "text": "Database pool created without TLS settings" },
                 "fullDescription": { "text": "The database pool does not set TLS options explicitly." },
                 "defaultConfiguration": { "level": "note" },
                 "properties": { "tags": ["security"], "security-severity": "3.0" }
               }
             ]
           }
         },
         "results": [
           {
             "ruleId": "WMI001",
             "ruleIndex": 0,
             "level": "warning",
             "message": { "text": "Validate 'name' before using it in a query." },
             "locations": [
               { "physicalLocation": { "artifactLocation": { "uri": "api/search.js" }, "region": { "startLine": 8 } } }
             ]
           },
           {
             "ruleId": "WMI002",
             "ruleIndex": 1,
             "level": "note",
             "message": { "text": "Set TLS options on the database pool." },
             "locations": [
               { "physicalLocation": { "artifactLocation": { "uri": "api/search.js" }, "region": { "startLine": 5 } } }
             ]
           }
         ]
       }
     ]
   }
   ```

   Click **Commit changes...**, select **Commit directly to the `lab-sarif-upload` branch**, and click **Commit changes**.
4. Open `.github/workflows/codeql.yml` on the same branch and click the pencil icon (**Edit this file**).
5. At the end of the file, add a new job. `upload-third-party:` must line up with `analyze:`, with two spaces before it:

   ```yaml
     upload-third-party:
       name: Upload third-party SARIF
       runs-on: ubuntu-latest
       permissions:
         contents: read
         security-events: write
       steps:
         - name: Checkout repository
           uses: actions/checkout@v5

         - name: Upload sample SARIF
           uses: github/codeql-action/upload-sarif@v4
           with:
             sarif_file: security/sample-scanner.sarif
             category: third-party-sample
   ```

   The job checks out the code so that GitHub can link each result to its file and line. `security-events: write` lets the job upload results. The `category` keeps these results separate from CodeQL's `/language:` categories, so neither upload replaces the other.
6. Click **Commit changes...**, select **Commit directly to the `lab-sarif-upload` branch**. **Commit message:** `Upload third-party SARIF`. Click **Commit changes**.
7. Click **Compare & pull request** in the banner, or use **Pull requests > New pull request**. Set **base repository** to your fork and **base** to `main`, then click **Create pull request**.
8. Wait for the checks. The **Upload third-party SARIF** job should pass, and you may also see a check for the sample scanner. CodeQL finds nothing new here, so the pull request can be merged.
9. Click **Merge pull request > Confirm merge**, then **Delete branch**. The merge triggers a push run on `main`, which uploads the SARIF results to the default branch.

## Filter alerts by tool and dismiss a false positive

10. When the run on `main` has finished, open **Security > Code scanning**.
11. Open the **Tool** filter and choose `wmi-sample-scanner`. You should see the two sample alerts, at **Medium** and **Low** security severity.
12. Choose **CodeQL** in the same filter to see CodeQL's alerts from the sample app. Then clear the filter: the list now holds results from both tools.
13. Filter by `wmi-sample-scanner` again and open the alert **Database pool created without TLS settings**.
14. Click **Dismiss alert** and choose **False positive**. **Comment:** `Sample scanner finding; TLS for this lab database is handled outside the code.` Click **Dismiss alert**.
15. Back on the alert list, change the filter from open alerts to closed alerts (`is:closed`). The dismissed alert is listed there. Open it and check that its timeline shows the reason and your comment.

**Fallback with the GitHub CLI**, to list the sample scanner's alerts and dismiss one by number:

```bash
gh api "repos/<your-username>/<repo>/code-scanning/alerts?tool_name=wmi-sample-scanner&state=open" --jq '.[] | "\(.number) \(.rule.id) \(.rule.description)"'
```

This prints one line per open alert: the alert number, the rule id and its description. Use the number of the `WMI002` alert in place of `<number>`:

```bash
gh api -X PATCH "repos/<your-username>/<repo>/code-scanning/alerts/<number>" -f state=dismissed -f dismissed_reason="false positive" -f dismissed_comment="Sample scanner finding; TLS for this lab database is handled outside the code."
```

The response is the updated alert as JSON, with `"state": "dismissed"`.

**Check your work**

You are done when all of these are true:

- **The alert list shows both tools.** **Security > Code scanning** lists alerts from **CodeQL** and from **wmi-sample-scanner**.
- **The dismissal is recorded.** One `wmi-sample-scanner` alert is closed as **False positive**, with your comment.
- **Advanced setup is in place.** **Settings > Advanced Security** shows CodeQL using advanced setup, and `.github/workflows/codeql.yml` is on `main`.

**Clean up**

1. **Check the ruleset is gone.** In **Settings > Rules > Rulesets**, delete `main-code-scanning` if it is still there.
2. **Delete the test branches.** Open **Code > Branches**. If `lab-sql-injection` or `lab-sarif-upload` is still listed, click its trash icon.
3. **Keep the rest.** Keep the repository and `.github/workflows/codeql.yml`; the CodeQL CLI lab adds a config file to this workflow. You can also keep `api/search.js`, which is now fixed, and the sample SARIF upload job. If you'd rather not have the sample scanner's alerts in later labs, delete the `upload-third-party` job and `security/sample-scanner.sarif`.
