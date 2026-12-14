# Lab: Fix the headers ZAP found and tune one rule

**Goal**

You read the ZAP report from your first scan, fix the missing security headers in the app, and tune one rule that does not apply, recording why, who owns it and when to review it. A pull request shows the ZAP check turn green.

**Where and cost**

- **Environment:** GitHub web UI. A Codespace is optional, and only needed for the command-line fallbacks.
- **Time:** about 13 minutes, much of it waiting for workflow runs.
- **Cost:** free. Your repository is public, and standard GitHub-hosted runners are free for public repositories. No step needs a paid plan.

**Before you start**

Continue in your fork from **Lab: Add a ZAP baseline scan to the pipeline**. The sample app uses Express. If your copy uses another Node.js framework, set the same headers in its response hook.

## Read the ZAP report

1. In the failed run, open the job log and expand **Run the ZAP baseline scan**. Find the lines that start with:
    - `FAIL-NEW`: rules you set to `FAIL`, which are the reason the job failed.
    - `WARN-NEW`: reported findings that don't block.
    - `PASS`: rules that found nothing.

    The last line totals each group.
2. Go back to the run's **Summary** page. Your Markdown report appears under the job, and the **Artifacts** section lists **zap-report**. Click **zap-report** to download the zip, extract it and open `report.html` in your browser.
3. In the report, read the **Summary of Alerts** by risk level, then open each alert. For each one, note:
    - the **URL** it was found on
    - the **Evidence** (or the missing header)
    - the **Solution**
    - the plugin id, for example `10021`

    Jot down which findings are about headers and which are low-risk or informational. You will use this list in the next part.

## Fix the headers and tune one rule

4. On the **Code** tab, press `t` (or click **Go to file**) and open the file that contains `const app = express()`. Click the pencil icon (**Edit this file**).
5. Directly below the line `const app = express();`, add the following. Keep it before any `app.use(...)` or route lines, so it applies to every response.

    ```javascript
    app.disable('x-powered-by');

    app.use((req, res, next) => {
      res.set({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'"
      });
      next();
    });
    ```

    This content security policy suits a JSON API. It would break an app that serves HTML pages.

6. Click **Commit changes...** and select **Create a new branch for this commit and start a pull request**.
    - **Branch name:** `fix-security-headers`
    - **Commit message:** `Add security headers`

    Click **Propose changes**. Don't create the pull request yet.

7. Now tune one rule on the same branch. In the branch selector (top left of the **Code** tab), choose `fix-security-headers`, open `.zap/rules.tsv` and click **Edit this file**.
8. With indent mode set to **Tabs**, add these lines at the end. Put your own username and a review date three months from today in the comment.

    ```text
    # Tuned: 10049 Storable and Cacheable Content
    # Reason: the scanned endpoints return public, non-personal test data, so shared caching exposes no user data.
    # Owner: <your GitHub username>. Review by: <date three months from today>. Re-check if authenticated endpoints are added.
    10049	IGNORE	(Storable and Cacheable Content)
    ```

    Only ignore this rule if the reason is true for your app. If any scanned endpoint returns user-specific data, fix its `Cache-Control` header instead. If `10049` is not in your report, tune another `WARN` finding that you judged does not apply, and record it the same way.

    Commit to `fix-security-headers` with the message `Tune ZAP rule 10049 with reason`.

    **Fallback (Codespace terminal, on the branch):**

    ```bash
    git switch fix-security-headers
    cat >> .zap/rules.tsv <<'EOF'
    # Tuned: 10049 Storable and Cacheable Content
    # Reason: the scanned endpoints return public, non-personal test data, so shared caching exposes no user data.
    # Owner: <your GitHub username>. Review by: <date three months from today>. Re-check if authenticated endpoints are added.
    EOF
    printf '%s\t%s\t%s\n' 10049 IGNORE '(Storable and Cacheable Content)' >> .zap/rules.tsv
    git commit -am "Tune ZAP rule 10049 with reason" && git push
    ```

9. Open the **Pull requests** tab. Click **Compare & pull request** for `fix-security-headers` (or **New pull request** with base `main` and compare `fix-security-headers`), then click **Create pull request**.
10. Wait for the **ZAP baseline** check to turn green. If it still fails, read the `FAIL-NEW` lines in its log: usually the header middleware was placed after the routes. When it is green, click **Merge pull request > Confirm merge**.

**Check your work**

You are done when both of these are true:

- **ZAP passes after the header fix.** The **ZAP baseline** check is green on the `fix-security-headers` pull request and on the following run on `main`. The earlier run on `main` failed with `FAIL-NEW` header findings.
- `.zap/rules.tsv` on `main` has your tuned rule with its reason, owner and review date.

**Clean up**

Nothing to clean up. You can select **Delete branch** on the merged `fix-security-headers` pull request. Keep the DAST workflow and the rules file.
