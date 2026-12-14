# Lab: Block an unsafe query in a pull request and triage alerts

**Goal**

You open a pull request that adds a new unsafe query, and watch both CodeQL and your Semgrep rule flag it while ignoring the older finding on `main`. You fix it with a parameterised query, then dismiss the Semgrep false positive with a recorded reason.

**Where and cost**

- Environment: the GitHub web UI.
- Time: about 12 minutes, plus a few minutes of waiting for analyses to finish.
- Cost: free. Code scanning is free on public repositories, and GitHub-hosted runner minutes are free for public repositories.

**Before you start**

Continue in your fork `<you>/<repo>` from **Lab: Add a custom Semgrep rule that reports to code scanning**.

## Open a pull request with a new unsafe query

1. On the **Code** tab, select **Add file > Create new file**.
2. Name: `src/order-search.js`. Content:

   ```javascript
   const express = require("express");
   const { Pool } = require("pg");

   const router = express.Router();
   const pool = new Pool();

   router.get("/orders/search", async (req, res) => {
     const customer = req.query.customer;
     const result = await pool.query(
       "SELECT id, total_amount FROM orders WHERE customer_name = '" + customer + "'"
     );
     res.json(result.rows);
   });

   module.exports = router;
   ```

   This file is not wired into the app. It exists only so that the scanners have a new flaw to find.
3. Select **Commit changes...** and choose **Create a new branch for this commit and start a pull request**. Branch name: `lab-unsafe-query`. Select **Propose changes**.
4. On the **Open a pull request** page, check the bar at the top. **base repository** must be **`<you>/<repo>`**, not the original course repository, and **base** must be **main**. If it shows the original repository, change it to your fork.
5. Title: `Add order search`. Select **Create pull request**.
6. Wait for the checks to finish. You should see:
   - **Semgrep / Semgrep custom rules** fails. Open **Details** and read the last step's output, which reports one new finding in `src/order-search.js`.
   - The **CodeQL** analysis jobs finish. Code scanning then adds a check that reports the new alert, and with its default settings that check usually fails for a new high-severity alert.
7. Open the **Files changed** tab. The `pool.query(...)` line has annotations: one from CodeQL (**Database query built from user-controlled sources**) and one from Semgrep (`no-string-built-sql`) with your rule's message.
8. Notice what the pull request does not flag: the older finding in `src/order-sort.js`. It already exists on `main`, so the baseline scan leaves it out.

## Fix the code and dismiss the false positive

**Fix the query**

1. In the pull request, open **Files changed**. Select the **…** menu on `src/order-search.js`, then **Edit file**.
2. Replace the `pool.query(...)` call with a parameterised query:

   ```javascript
     const result = await pool.query(
       "SELECT id, total_amount FROM orders WHERE customer_name = $1",
       [customer]
     );
   ```

   The database driver sends the value separately from the SQL text, so the value can never change the query's structure.
3. Select **Commit changes...**, choose **Commit directly to the `lab-unsafe-query` branch**, then select **Commit changes**.
4. Return to the pull request's **Conversation** tab and wait. **Semgrep custom rules** now passes, and the CodeQL results show that no new alerts were introduced.
5. You can merge the pull request with **Merge pull request** or close it. Either is fine, because the fixed file is safe.

**Dismiss the false positive**

1. Go to **Security > Code scanning**, open the **Tool** filter and select the Semgrep entry.
2. Open the `no-string-built-sql` alert in `src/order-sort.js`.
3. Read the code. The column comes from `SORT_COLUMNS`, a fixed allow list, so no user text reaches the query.
4. Select **Dismiss alert** and choose **False positive**.
5. In the comment box, type: `Column name comes from the SORT_COLUMNS allow list; no user input reaches the query.`
6. Select **Dismiss alert**. The alert moves to the closed list with your reason and comment. Anyone who looks at it later can see why it was closed and who closed it.

The other reasons have different meanings. **Used in tests** is for code that exists only in tests or fixtures. **Won't fix** means the risk is real but accepted. Choosing the reason that matches the facts keeps your alert history honest.

**Check your work**

You are done when all of these are true:

- **Security > Code scanning** shows alerts from **CodeQL**, including the SQL injection alert, and from **Semgrep**. Use the Tool filter to check each one.
- The `Add order search` pull request shows a failed **Semgrep custom rules** check on the first commit and a passing check on the fix commit. Open the commit list on the pull request and look at the status icon next to each commit.
- With the filter `is:closed`, one Semgrep alert in `src/order-sort.js` is listed as dismissed as **False positive**, with your comment.
- `.github/workflows/codeql.yml` on `main` contains `queries: security-extended`.

**Clean up**

None. Keep `codeql.yml`, `semgrep.yml` and the `.semgrep/` rule, because later work on gates and the capstone builds on them. If you merged or closed the pull request, you can select **Delete branch** on it to remove `lab-unsafe-query`. This is optional. If you started the optional Codespace, make sure it is stopped.
