# Lab: Add a CodeQL config file and read the tool status page

**Goal**

You move the choices from the previous labs into a CodeQL configuration file, so every workflow run uses the `security-extended` suite and your custom query and skips test files. You push it, compare the alert count, and use the tool status page and the run log to confirm which configuration produced the alerts.

**Where and cost**

- **Environment:** GitHub Codespaces plus the GitHub web UI.
- **Time:** about 15 minutes, including a wait for the CodeQL workflow.
- **Cost:** uses your free monthly Codespaces allowance while the codespace runs. Code scanning and GitHub-hosted runners are free for public repositories.

**Before you start**

Continue in your Codespace from **Lab: Analyze a CodeQL database and run a custom query**. Start it again from `https://github.com/codespaces` if you stopped it.

## Add a configuration file and reference it in the workflow

1. In the Explorer, create the folder `.github/codeql` and, inside it, the file `codeql-config.yml`:

   ```yaml
   name: "WMI CodeQL config"

   queries:
     - uses: security-extended
     - uses: ./codeql/queries/python/hardcoded-admin-flag.ql

   paths-ignore:
     - "**/tests/**"
     - "**/test_*.py"
     - "**/*.test.js"
   ```

   - The default queries still run. `security-extended` adds more queries on top of them.
   - A local query path must start with `./`.
   - `paths-ignore` works here because Python and JavaScript are interpreted languages. For a compiled language that CodeQL builds, it does not stop those files from being extracted.

2. Open `.github/workflows/codeql.yml` and find the **Initialize CodeQL** step. Add the `config-file` line. Keep the action version your file already uses.

   ```yaml
         - name: Initialize CodeQL
           uses: github/codeql-action/init@v4   # keep the version your file already has
           with:
             languages: ${{ matrix.language }}
             build-mode: ${{ matrix.build-mode }}
             config-file: ./.github/codeql/codeql-config.yml
   ```

3. In the same step, check that there is no active `queries:` input. The generated file has one as a commented line, starting with `#`. An active `queries:` input replaces the config file's `queries` list, unless its value starts with `+`.

## Push and compare the alert count

4. Before you push, record the current count. In a new browser tab, open your repository, go to **Security > Code scanning**, enter `is:open tool:CodeQL` in the search box and note the number of open alerts. The `tool:CodeQL` filter leaves out the third-party SARIF alerts from the earlier lab.
5. In the codespace, select **Source Control** in the Activity Bar.
   1. Stage `.github/codeql/codeql-config.yml` and `.github/workflows/codeql.yml`.
   2. Also stage the query files and the flag file if you created them in the previous labs.
   3. Enter the message `Add CodeQL config with security-extended and custom query`.
   4. Select **Commit**, then **Sync Changes**.

   CLI fallback:

   ```bash
   git add .github/codeql/codeql-config.yml .github/workflows/codeql.yml codeql/queries/python
   git add python-service/feature_flags.py 2>/dev/null || true
   git commit -m "Add CodeQL config with security-extended and custom query"
   git push
   ```

   The push shows your branch `main` updated on GitHub.

6. On GitHub, open **Actions** and select the **CodeQL** workflow. A new run starts because of the push to `main`. Wait until both **Analyze** jobs show a green check.
7. Go to **Security > Code scanning** and enter `is:open tool:CodeQL` again. Compare the count with the number from step 4.
   - The count can go up, because `security-extended` runs more queries.
   - It can also go down, because results in test files are no longer reported. Alerts that existed only in ignored paths may move to closed.
8. Find the alert titled **Hard-coded admin flag**, using the **Rule** filter or the search box, and open it. Check that the rule ID is `wmi/python/hardcoded-admin-flag`, the severity is **Warning**, and the security severity is **High**.

## Read the tool status page

9. On the **Code scanning** page, select **Tool status**.
10. Select **CodeQL** in the list of tools. Read the setup type (advanced), the configurations for each language, the time of the last scan and the number of files scanned for Python.
11. Find the configuration from the run you just pushed. If the page offers a download of the rules used, download it and search for `wmi/python/hardcoded-admin-flag`.
12. To see the config file path in full, open the latest run from the Actions tab and select the **Analyze (python)** job. Expand **Initialize CodeQL**. The log near the start of the step refers to `./.github/codeql/codeql-config.yml`.

## If something goes wrong

| What you see | What to do |
|---|---|
| The workflow fails because the config file is not found | The path must start with `./` and be relative to the repository root. |
| No custom alert after the run | Check that no active `queries:` input overrides the config file. Check the query path in the config file. |
| The `javascript-typescript` job fails on the Python query | Apply the config to Python only: `config-file: ${{ matrix.language == 'python' && './.github/codeql/codeql-config.yml' \|\| '' }}` |
| Results are rejected because default setup is enabled | Go to **Settings > Advanced Security** (or **Code security**). Under **CodeQL analysis**, select **...** and disable default setup. |

**Check your work**

You are done when both of these are true:

- **Security > Code scanning** shows an open alert from your custom query, **Hard-coded admin flag** (`wmi/python/hardcoded-admin-flag`).
- The **Tool status** page lists the CodeQL configuration that used your config file, `.github/codeql/codeql-config.yml`, for the latest run. Where the page does not name the file, the **Initialize CodeQL** log of that run confirms it.

**Clean up**

Stop and delete the codespace. This also removes the local database and the SARIF file, which exist only inside it.

1. Go to `https://github.com/codespaces`.
2. Find the codespace for your fork and select **...** next to it.
3. Select **Delete** and confirm.

CLI fallback, from any terminal where `gh` is signed in:

```bash
gh codespace list
gh codespace delete --codespace <name-from-the-list>
```

Keep the repository, the config file, the workflow change and the custom query. You use them again in the lab on triaging alerts.
