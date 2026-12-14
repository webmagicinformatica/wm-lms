# Lab: Turn on CodeQL and trace a SQL injection alert

**Goal**

Your team merged a search feature last month, and nobody noticed that it builds an SQL query from text that a user typed. In this lab you turn on CodeQL code scanning for your fork of the sample app and follow that SQL injection alert from source to sink.

**Where and cost**

- Environment: the GitHub web UI.
- Time: about 10 minutes, plus a few minutes of waiting for analyses to finish.
- Cost: free. Code scanning is free on public repositories, and GitHub-hosted runner minutes are free for public repositories.

**Before you start**

- You need your public fork of the course sample app, which you created when you took the security baseline. The fork must be public, because code scanning on private repositories needs a paid GitHub Code Security plan.
- Actions must be enabled on the fork. Open the **Actions** tab. If you see a message about workflows in forks, select **I understand my workflows, go ahead and enable them**.
- Throughout this lab and the next three, `<you>/<repo>` means your fork, for example `my-org/octo-app`.

## Enable CodeQL default setup

1. Open your fork and select **Settings**.
2. In the left sidebar, under **Security**, select **Code security**. On some accounts this page is labelled **Advanced Security**.
3. Scroll to the **Code scanning** section. On the **CodeQL analysis** row, select **Set up**, then **Default**.
4. Read the **CodeQL default configuration** dialog:
   - **Languages** should list JavaScript/TypeScript. It may also list GitHub Actions, because CodeQL can analyse workflow files.
   - **Query suites** shows **Default**. Leave it as it is.
5. Select **Enable CodeQL**.
6. Open the **Actions** tab. You'll see a run named **CodeQL** start. Default setup creates this run for you, without a workflow file in your repository.
7. Wait for the run to finish. It takes a few minutes, and a green tick means the analysis was uploaded.

## Follow the SQL injection alert's data-flow path

1. Open the **Security** tab and select **Code scanning** in the left sidebar.
2. In the filter box, type `is:open tool:CodeQL` and press Enter.
3. Open the alert titled **Database query built from user-controlled sources**. This is CodeQL's SQL injection query.
4. Read the right-hand panel:
   - **Severity**: shown as a security severity such as High.
   - **Weaknesses**: CWE-89, which is SQL injection.
   - **Rule help**: what the query looks for and how to fix it.
5. Select **Show paths**. The path view lists each step of the data flow:
   - The first step is the **source**, where untrusted data enters. In an Express API this is something like `req.query` or `req.params`.
   - The middle steps show the value being copied or joined into a string.
   - The last step is the **sink**, the database `query` call that runs the string.
6. Select each step in turn and watch the code view jump to that line. Note the file name and the line of the sink. That line is where a parameterised query would fix the problem.
7. You may also see a **Generate fix** button from Copilot Autofix. You don't need it here. If you try it, treat the suggestion like a colleague's pull request and review it before you accept it.

Leave this alert open. It is a real finding.

**Check your work**

You are done when both of these are true:

- **Actions** shows a green **CodeQL** run created by default setup.
- **Security > Code scanning**, filtered with `is:open tool:CodeQL`, lists **Database query built from user-controlled sources**, and you have noted the file and line of its sink.

**Clean up**

Nothing to clean up. Leave the SQL injection alert open, because it is a real finding. The next lab changes how CodeQL is set up.
