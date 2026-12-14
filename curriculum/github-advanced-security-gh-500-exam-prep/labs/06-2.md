# Lab: Analyze a CodeQL database and run a custom query

**Goal**

You analyze the Python database with the `security-extended` query suite, write the results to a SARIF file and read them in a SARIF viewer. Then you run a custom query that finds a hard-coded admin flag from the VS Code CodeQL extension.

**Where and cost**

- **Environment:** GitHub Codespaces.
- **Time:** about 15 minutes. The analysis can take several minutes on a 2-core machine.
- **Cost:** uses your free monthly Codespaces allowance while the codespace runs. The CodeQL CLI is free for public repositories.

**Before you start**

Continue in your Codespace from **Lab: Build a CodeQL database in a Codespace**. If you stopped it, open `https://github.com/codespaces` and select it to start it again. The database `codeql-dbs/python-db` must be there.

## Analyze with security-extended and read the SARIF

1. Run the `security-extended` suite against the database and write the results to a SARIF file. SARIF is the standard JSON format that code scanning reads. The `--download` flag fetches the query pack from the container registry if your CLI does not have it yet.

   ```bash
   mkdir -p results
   codeql database analyze codeql-dbs/python-db \
     codeql/python-queries:codeql-suites/python-security-extended.qls \
     --format=sarif-latest \
     --output=results/python-security-extended.sarif \
     --download
   ```

   The CLI compiles and runs each query, then interprets the results. On a 2-core machine this can take several minutes. It finishes without an error, and the file `results/python-security-extended.sarif` appears in the Explorer.

2. Count the results and see which rules found them:

   ```bash
   jq '.runs[0].results | length' results/python-security-extended.sarif
   jq -r '.runs[0].results[].ruleId' results/python-security-extended.sarif | sort | uniq -c
   ```

   The first command prints one number. The second prints a count next to each rule ID, for example `py/sql-injection`. Write down the total.

3. In the Explorer, open `results/python-security-extended.sarif`.
   - The **SARIF Result** panel opens and lists the results grouped by rule.
   - If the panel does not open, open the Command Palette (**Ctrl+Shift+P**, or **Cmd+Shift+P** on macOS) and run **SARIF: Show Panel**.
   - Select one result. The editor jumps to the line of code it points at.
   - For a path-problem alert, the panel also shows the data-flow steps from the source to the sink.

   You do not upload these local results. The workflow uploads its own results later, so the alerts in the Security tab come from one place.

## Read the custom query and its pack

4. Open `codeql/queries/python/hardcoded-admin-flag.ql` and read it.
   - The comment block at the top is the metadata. `@kind problem` means each result is one location with a message. `@id` is the rule ID that alerts will show. `@security-severity 7.5` puts the alert in the **High** band.
   - `from` declares the variables, `where` sets the conditions, and `select` chooses what to report.

   If your fork does not have the query, create the file with this content:

   ```ql
   /**
    * @name Hard-coded admin flag
    * @description An admin flag assigned the constant True gives admin rights to every user.
    * @kind problem
    * @problem.severity warning
    * @security-severity 7.5
    * @precision high
    * @id wmi/python/hardcoded-admin-flag
    * @tags security
    *       external/cwe/cwe-798
    */

   import python

   from Assign a, Name target, True value
   where
     target = a.getATarget() and
     target.getId().toLowerCase().matches("%admin%") and
     value = a.getValue()
   select a, "The admin flag '" + target.getId() + "' is hard-coded to True."
   ```

5. Make sure a pack file sits next to the query. It declares the library the query imports. If `codeql/queries/python/qlpack.yml` is missing, create it:

   ```yaml
   name: wmi/python-custom-queries
   version: 0.0.1
   dependencies:
     codeql/python-all: "*"
   ```

6. Install the pack's dependencies:

   ```bash
   codeql pack install codeql/queries/python
   ```

   The CLI downloads `codeql/python-all` if needed and writes `codeql-pack.lock.yml` next to `qlpack.yml`. You can commit the lock file. If the query later fails to compile because `python` cannot be resolved, run this command again.

## Run the custom query in the CodeQL extension

7. Select the **CodeQL** icon in the left Activity Bar.
8. In the **Databases** section, select the **Choose Database from Folder** icon (a folder). If you prefer the Command Palette, run **CodeQL: Choose Database from Folder**.
9. Select the folder `/workspaces/<your-repository-name>/codeql-dbs/python-db` and confirm. The database appears in the list with a check mark, which means it is the selected database.
10. Go back to the query file. Right-click anywhere in the editor and choose **CodeQL: Run Query on Selected Database**.
11. The **CodeQL Query Results** tab opens. It shows one row per hard-coded admin flag, with the message from `select`. Select the location in a row to jump to the assignment.

CLI fallback for steps 7 to 11. This prints the same results as a table in the terminal:

```bash
codeql query run --database=codeql-dbs/python-db codeql/queries/python/hardcoded-admin-flag.ql
```

**Check your work**

You are done when both of these are true:

- `results/python-security-extended.sarif` exists, you have its result count, and you opened one result in the SARIF viewer.
- The custom query returned at least one row for a hard-coded admin flag.

**Clean up**

Keep the codespace, the query files, `qlpack.yml`, `codeql-pack.lock.yml` and any flag file you created: the next lab commits them. You can stop the codespace from `https://github.com/codespaces` (**...** > **Stop codespace**), but do not delete it yet.
