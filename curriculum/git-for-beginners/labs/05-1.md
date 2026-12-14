# Lab: Add an issue form and plan an issue

**Goal**

You will add a bug-report issue form to `my-site`, create a milestone, and open an issue with an assignee, a label and a milestone. The next labs take this issue all the way to a merged pull request.

**Where and cost**

- **Where:** the GitHub web UI only. You don't need a Codespace or a terminal.
- **Time:** about 12 minutes.
- **Cost:** nothing. Everything here works on a free GitHub account.

**Before you start**

- You need the `my-site` repository you created from the course template. Sign in to github.com and open it.
- **Make `my-site` public.** On a free account, draft pull requests (used in the next lab) work only in public repositories. To check, look at the badge next to the repository name. If it says **Private**, go to **Settings > General**, scroll to **Danger Zone**, click **Change visibility**, choose **Change to public**, and confirm. Don't put anything private in this repository.
- There is no ruleset on `main` yet, so you can commit to `main` directly. Protecting `main` comes later, when we look at rulesets.
- Keep a note open. You will write down the issue number.

## Add a bug-report issue form

1. In `my-site`, open **Settings > General**. Scroll to **Features** and make sure **Issues** is ticked.
2. Under **Issues**, click **Set up templates**. This opens the template builder. It offers ready-made templates such as **Bug report** and **Feature request**. Look at what it offers, but don't commit anything from it yet.
3. The builder creates Markdown templates, which give the reporter a pre-filled text box. An *issue form* is different. It is a YAML file that gives the reporter labelled fields, dropdowns and required inputs. Both kinds live in `.github/ISSUE_TEMPLATE`. You will create the form yourself.
4. Go back to the **Code** tab. Click **Add file > Create new file**.
5. In the name box, type `.github/ISSUE_TEMPLATE/bug_report.yml`. GitHub turns each `/` into a folder as you type.
6. Paste this into the editor:

   ```yaml
   name: Bug report
   description: Report something on the site that looks or works wrong
   title: "[Bug]: "
   labels: ["bug"]
   body:
     - type: markdown
       attributes:
         value: |
           Thanks for taking the time to report a problem with the site.
     - type: input
       id: page
       attributes:
         label: Page
         description: Which page has the problem?
         placeholder: index.html
       validations:
         required: true
     - type: textarea
       id: what-happened
       attributes:
         label: What happened?
         description: What did you see, and what did you expect to see?
       validations:
         required: true
     - type: dropdown
       id: browser
       attributes:
         label: Browser
         options:
           - Chrome
           - Edge
           - Firefox
           - Safari
           - Other
       validations:
         required: false
   ```

7. Click **Commit changes...**. In the dialog, enter the commit message `Add bug report issue form`, choose **Commit directly to the `main` branch**, then click **Commit changes**.
8. Open the **Issues** tab and click **Labels**. Make sure the labels `bug` and `enhancement` exist. Most new repositories get them by default. If one is missing, click **New label**, type the name, and click **Create label**.
9. Back on the **Issues** tab, click **New issue**. You should see **Bug report** listed with its description, plus an option for a blank issue. Click **Bug report** to preview the form: a **Page** field, a **What happened?** box and a **Browser** dropdown. Close it without submitting.

If the form does not appear, the YAML has an error. Open the file on GitHub. The file view usually shows what is wrong. Check the indentation against the block above.

## Open an issue with a label and a milestone

1. On the **Issues** tab, click **Milestones** (next to **Labels**), then **New milestone**. Enter:
   - Title: `v1.1`
   - Description: `Small improvements to the site`
   - Leave the due date empty.

   Click **Create milestone**.
2. Go back to **Issues** and click **New issue**. Choose the blank issue option.
3. Fill in:
   - Title: `Add a footer`
   - Description:

     ```markdown
     Every page needs a short footer.

     - [ ] Add a `<footer>` element to `index.html`
     - [ ] Keep the text to one line
     ```

4. In the side panel, set:
   - **Assignees:** click it and choose yourself.
   - **Labels:** `enhancement`
   - **Milestone:** `v1.1`
5. Click **Create**. Write down the issue number from the page heading, for example `#3`. The next labs call it `<n>`.

**Check your work**

You are done when:

- **Issues > New issue** offers the **Bug report** form with its three fields.
- Issue `#<n>` "Add a footer" is open, assigned to you, with the label `enhancement` and the milestone `v1.1`.

**Clean up**

Nothing to remove. Keep the issue form, the labels, the milestone and the open issue: the next lab builds a pull request for it.
