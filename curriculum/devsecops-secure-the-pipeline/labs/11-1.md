# Lab: Add a ZAP baseline scan to the pipeline

**Goal**

You add a passive DAST scan (dynamic application security testing, which tests the running app) to the sample app's pipeline. The ZAP baseline job starts the app on the runner, scans it, and fails the build on the missing security headers your rules file marks as `FAIL`.

**Where and cost**

- **Environment:** GitHub web UI. A Codespace is optional, and only needed for the command-line fallbacks.
- **Time:** about 12 minutes, much of it waiting for the first run.
- **Cost:** free. Your repository is public, and standard GitHub-hosted runners are free for public repositories. No step needs a paid plan.

**Before you start**

- You need your public fork of the sample app with the work from the earlier labs, including the multi-stage `Dockerfile` from the image labs. Actions must be enabled on it.
- The steps assume the default branch is `main`. They also assume the Dockerfile is at the repository root and the app listens on port 3000. If your `EXPOSE` line or the sample app README says something different, change the port wherever you see `3000` below.
- This lab only scans the app running on the workflow's own runner. Never point a DAST scanner at systems you do not own.

## Add the ZAP baseline job

The ZAP baseline scan is passive. It crawls the app and inspects the responses without sending attacks. A rules file tells ZAP which findings fail the build (`FAIL`), which are only reported (`WARN`, `INFO`) and which to skip (`IGNORE`). Any rule not listed defaults to `WARN`.

1. On the **Code** tab, click **Add file > Create new file**. In the name box, type `.zap/rules.tsv`. Typing the `/` creates the folder.
2. In the editor toolbar, set the indent mode from **Spaces** to **Tabs**. The columns in this file must be separated by single tab characters, not spaces. Paste or type this content:

   ```text
   # ZAP baseline rules for the sample app
   # Format: rule id<TAB>IGNORE, INFO, WARN or FAIL<TAB>(name)
   # Missing security headers block the build.
   10020	FAIL	(Missing Anti-clickjacking Header)
   10021	FAIL	(X-Content-Type-Options Header Missing)
   10037	FAIL	(Server Leaks Information via "X-Powered-By" HTTP Response Header Field(s))
   10038	FAIL	(Content Security Policy (CSP) Header Not Set)
   ```

3. Click **Commit changes...**, keep **Commit directly to the `main` branch** selected, set the commit message to `Add ZAP rules file`, and click **Commit changes**.

   **Fallback (Codespace terminal).** Use this if the editor turned your tabs into spaces:

   ```bash
   mkdir -p .zap
   printf '# ZAP baseline rules for the sample app\n# Format: rule id<TAB>IGNORE, INFO, WARN or FAIL<TAB>(name)\n# Missing security headers block the build.\n' > .zap/rules.tsv
   printf '%s\t%s\t%s\n' \
     10020 FAIL '(Missing Anti-clickjacking Header)' \
     10021 FAIL '(X-Content-Type-Options Header Missing)' \
     10037 FAIL '(Server Leaks Information via "X-Powered-By" HTTP Response Header Field(s))' \
     10038 FAIL '(Content Security Policy (CSP) Header Not Set)' >> .zap/rules.tsv
   cat -A .zap/rules.tsv
   git add .zap/rules.tsv && git commit -m "Add ZAP rules file" && git push
   ```

   In the `cat -A` output, each rule line should show `^I` between the columns and `$` at the end. `^I` is a tab.

4. Click **Add file > Create new file** again and name it `.github/workflows/security-dast.yml`. Set the indent mode back to **Spaces**, and paste:

   ```yaml
   name: Security - DAST

   on:
     pull_request:
       branches: [main]
     push:
       branches: [main]
     workflow_dispatch:

   permissions: {}

   jobs:
     zap-baseline:
       name: ZAP baseline
       runs-on: ubuntu-latest
       permissions:
         contents: read
       steps:
         - name: Check out the code
           uses: actions/checkout@v5
           with:
             persist-credentials: false

         - name: Build the app image
           run: docker build -t sample-app:dast .

         - name: Start the app
           run: |
             docker run -d --name sample-app -e PORT=3000 -p 3000:3000 sample-app:dast
             for i in $(seq 1 30); do
               if curl -s -o /dev/null http://localhost:3000/; then
                 echo "App is up"
                 exit 0
               fi
               sleep 2
             done
             echo "App did not start"
             docker logs sample-app
             exit 1

         - name: Run the ZAP baseline scan
           run: |
             mkdir -p zap-out
             cp .zap/rules.tsv zap-out/rules.tsv
             chmod -R a+rwX zap-out
             docker run --rm --network host \
               -v "$PWD/zap-out:/zap/wrk:rw" \
               ghcr.io/zaproxy/zaproxy:stable \
               zap-baseline.py -t http://localhost:3000/ \
                 -c rules.tsv -I \
                 -r report.html -w report.md -J report.json

         - name: Add the report to the job summary
           if: always()
           run: |
             if [ -f zap-out/report.md ]; then
               cat zap-out/report.md >> "$GITHUB_STEP_SUMMARY"
             fi

         - name: Upload the ZAP report
           if: always()
           uses: actions/upload-artifact@v4
           with:
             name: zap-report
             path: |
               zap-out/report.html
               zap-out/report.md
               zap-out/report.json
             if-no-files-found: warn

         - name: Stop the app
           if: always()
           run: docker rm -f sample-app || true
   ```

   What the key parts do:

   - `permissions: {}` at the top level gives the job nothing by default. The job then gets only `contents: read`.
   - `--network host` lets the ZAP container reach the app on `localhost`.
   - `-c rules.tsv` loads your rules file.
   - `-I` stops warnings from failing the job, so only `FAIL` rules block.
   - The `chmod` lets the ZAP container write its reports into the mounted folder.
   - The `if: always()` steps save the report even when the scan fails.

   This job runs ZAP's baseline script straight from the official image, which is what the `zaproxy/action-baseline` action does for you. Using the action instead is fine; check its README for the current version and inputs.

   Your hardening lab pinned actions to full commit SHAs. To keep zizmor clean, copy the pinned `actions/checkout` and `actions/upload-artifact` lines from one of your existing workflows over the tag lines here. For a production gate, pin the ZAP image by digest too, and update it on a schedule.

5. Click **Commit changes...**, commit directly to `main` with the message `Add ZAP baseline job`, and click **Commit changes**.
6. Open the **Actions** tab and click the **Security - DAST** run.

    The first run takes a few minutes, mostly to pull the ZAP image. Expect the **ZAP baseline** job to **fail** on the **Run the ZAP baseline scan** step, because the app does not send the headers your rules mark as `FAIL`. If it passes, your copy already sends those headers; continue anyway and read the report.

    If the step fails at once with a Python `ValueError` about unpacking values, a line in `rules.tsv` has spaces instead of tabs. Fix it with the fallback in step 3.

**Check your work**

You are done when all of these are true:

- `.zap/rules.tsv` on `main` uses tabs between its columns, and `.github/workflows/security-dast.yml` is on `main`.
- The first **Security - DAST** run on `main` finished, and its **ZAP baseline** job failed on the scan step with header findings (or passed, if your copy already sends those headers).

**Clean up**

Nothing to clean up. Keep the DAST workflow and the rules file: the next lab builds on them. If you opened a Codespace for the fallbacks, stop it.
