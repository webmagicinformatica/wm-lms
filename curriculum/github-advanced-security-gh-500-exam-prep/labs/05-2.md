# Lab: Block a pull request with a CodeQL finding and fix it

**Goal**

You add a ruleset so that a serious CodeQL finding blocks a pull request. You open a pull request with a SQL injection, read the annotation and its data-flow path, then fix it with Copilot Autofix (or by hand) and merge once the check passes.

**Where and cost**

- **Environment:** the GitHub web UI in your browser. An optional fallback uses Git and the GitHub CLI (`gh`) in any terminal.
- **Time:** about 18 minutes. Much of this is waiting for scans to finish.
- **Cost:** nothing, as long as the repository stays **public**. Code scanning, rulesets and GitHub-hosted Actions runners are free for public repositories. Copilot Autofix for CodeQL alerts is offered on public repositories without a Copilot subscription. Its availability changes, so check the current GitHub Docs. A manual fix is given in case you don't see it.

**Before you start**

Continue in your fork from **Lab: Switch CodeQL to advanced setup**. The **CodeQL Advanced** run on `main` must have finished.

Pull requests in a fork open against the **parent** repository by default. Each time you open one, set **base repository** to your own fork. The steps below remind you.

## Add a merge protection ruleset on main

1. Go to **Settings > Rules > Rulesets**.
2. Click **New ruleset > New branch ruleset**.
3. Fill in the form:
   - **Ruleset Name:** `main-code-scanning`
   - **Enforcement status:** **Active**
   - **Bypass list:** leave it empty. Then the rule applies to you as well, even though you are the repository admin.
   - **Target branches:** click **Add target > Include default branch**.
4. Under the branch rules, leave the rules that are already ticked, such as **Restrict deletions** and **Block force pushes**. Then tick **Require code scanning results**.
5. Under that rule, click **Add tool** and choose **CodeQL**. Set:
   - **Security alerts:** `High or higher`
   - **Alerts:** `Errors`
6. Click **Create**. The ruleset now appears in the list as **Active**.

## Open a pull request with a SQL injection

7. Click the **Code** tab, then **Add file > Create new file**.
8. **Name your file:** `api/search.js`. Typing the `/` creates the folder. If your fork keeps the API in a different folder, you can put the file there; CodeQL doesn't care about the path. The sample SARIF file in the next lab points at `api/search.js`, so change its `uri` too if you move the file.
9. Paste this code. It is valid JavaScript but deliberately unsafe: it builds a SQL query by joining text from the request. CodeQL reads the source, so you don't need to install `pg`.

   ```javascript
   const express = require('express');
   const { Pool } = require('pg');

   const router = express.Router();
   const pool = new Pool({ connectionString: process.env.DATABASE_URL });

   // Lab only: this route is deliberately vulnerable to SQL injection.
   router.get('/products/search', async (req, res) => {
     const name = req.query.name;
     const sql = "SELECT id, name, price FROM products WHERE name = '" + name + "'";
     try {
       const result = await pool.query(sql);
       res.json(result.rows);
     } catch (err) {
       res.status(500).json({ error: 'query failed' });
     }
   });

   module.exports = router;
   ```

10. Click **Commit changes...**. Select **Create a new branch for this commit and start a pull request**. **Commit message:** `Add product search route`. **Branch name:** `lab-sql-injection`. Click **Propose changes**.
11. On the **Open a pull request** page, check the bar at the top: **base repository** is `<your-username>/<repo>` (your fork, not the parent), **base** is `main`, **compare** is `lab-sql-injection`.
12. **Title:** `Add product search route`. Click **Create pull request**.
13. Wait for the checks at the bottom of the **Conversation** tab: the two **Analyze** jobs and a code scanning check named **CodeQL**.
14. When the checks finish, the **CodeQL** check fails because it found a new high-severity security alert. The merge box says that merging is blocked by the code scanning rule. Don't merge.
15. Open **Files changed**. Find the annotation on the `pool.query(sql)` line, with a title such as *Database query built from user-controlled sources*. Its severity (**Error**) crosses the **Alerts** threshold, and its security severity (**High**) crosses the **Security alerts** threshold.
16. Click **Show paths** in the annotation (or on the alert page) and read the data flow: the **source** `req.query.name` (untrusted input), the variable `name`, the joined string `sql`, and the **sink** `pool.query(sql)`, where the input runs as SQL.

**Fallback with Git and the GitHub CLI**, run in a local clone of your fork:

```bash
git switch main
git pull
git switch -c lab-sql-injection
mkdir -p api
# Create api/search.js with the code above, then:
git add api/search.js
git commit -m "Add product search route"
git push -u origin lab-sql-injection
gh pr create --repo <your-username>/<repo> --base main --head lab-sql-injection --title "Add product search route" --body "Lab: deliberately vulnerable route"
```

The last command prints the URL of the new pull request. The `--repo` option makes sure it opens in your fork.

## Fix it with Copilot Autofix and merge

17. In the pull request, look on **Conversation** or **Files changed** for a Copilot Autofix suggestion on the alert, usually replacing the joined string with a parameterized query. If none appears, open the alert and click **Generate fix**, and check that Copilot Autofix is turned on in **Settings > Advanced Security**.
18. Review the suggestion before you accept it. Check that user input is now passed as a query parameter (`$1`), not joined into the SQL text; that the route still returns the same data; and that nothing unrelated changed. Autofix can be wrong, so you remain the reviewer.
19. Click **Commit suggestion**, or commit the fix to `lab-sql-injection` from the alert page. **Commit message:** `Use a parameterized query`.
20. **Manual fix**, if Autofix isn't available: on **Files changed**, open the file menu (**...**) and choose **Edit file**. Delete the `const sql = ...` line, replace the query line with this one, and commit to `lab-sql-injection`:

    ```javascript
        const result = await pool.query('SELECT id, name, price FROM products WHERE name = $1', [name]);
    ```

21. The new commit starts the CodeQL workflow again. When it finishes, the alert is marked as fixed in the branch, the **CodeQL** check passes, and the merge box no longer shows the block.
22. Click **Merge pull request > Confirm merge**, then **Delete branch**.

**Check your work**

You are done when the `Add product search route` pull request is merged and its timeline shows a failed **CodeQL** check first, then the fix commit, then a passing **CodeQL** check before the merge.

**Clean up**

1. **Remove the ruleset.** Go to **Settings > Rules > Rulesets**, open `main-code-scanning`, scroll to the bottom and click **Delete ruleset**. Confirm. The next lab does not need it.
2. **Delete the test branch.** Open **Code > Branches**. If `lab-sql-injection` is still listed, click its trash icon.
3. Keep the repository, `.github/workflows/codeql.yml` and the fixed `api/search.js`: the next lab adds a job to the workflow and points third-party results at this file.
