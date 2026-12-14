# Lab: Turn on Copilot Free and open the sample app in a Codespace

**Goal**

You turn on GitHub Copilot for your personal account and fork the course sample app, a small Python FastAPI to-do API. Then you open your fork in a Codespace and check that Copilot is signed in there, so you have a ready editor for the next lab.

**Where and cost**

- **Environment:** the GitHub website and a GitHub Codespace, which runs VS Code in your browser. You don't need to install anything on your computer.
- **Time:** about 10 minutes.
- **Cost:** none if you stay inside the free allowances.
  - Copilot Free has monthly limits on code completions and chat messages. This lab and the next use only a few of each. Check the current limits in the GitHub Copilot plans documentation.
  - Personal accounts get a monthly allowance of free Codespaces usage, covering compute hours and storage. A Codespace uses compute hours while it runs and storage while it exists. Check the current allowance in the GitHub Codespaces billing documentation.
  - Stopping the Codespace when you take a break keeps your usage low.

**Before you start**

- You need a GitHub account and must be signed in at github.com.
- Use a desktop browser such as Chrome, Edge, Firefox or Safari.
- You need the link to the course sample app repository (a small Python FastAPI to-do API). It is listed on the course page on WebMagic Informatica.
- You only need basic Git knowledge: what a commit and a push are.
- If you already have Copilot through a paid plan or through an organization seat, you can use that. Step 3 shows you how to confirm it.

## Turn on Copilot Free

1. At github.com, select your profile picture (top right) and choose **Settings**.
2. In the left sidebar, select **Copilot**. If it expands into sub-items, choose **Features**. You can also go straight to `https://github.com/settings/copilot`.
3. Read the top of the page. It shows one of these:
   - **You have no Copilot plan.** The page offers Copilot Free. Select the button to start using Copilot Free and accept the terms. The page then shows that you are on Copilot Free.
   - **You already have a plan.** For example, Copilot Pro, or a seat from an organization. The page shows that plan. Don't change anything.
4. If the page offers a trial of a paid plan, skip it. A trial may ask for a payment method and can turn into a paid subscription. Verified students and teachers may be able to get Copilot Pro at no cost. Check the Copilot plans documentation if that applies to you.
5. Leave the rest of the settings page as it is. Public code matching and the other options are covered when we look at privacy and safeguards.

## Fork the sample app and open a Codespace

6. Open the sample app repository from the link on the course page.
7. Select **Fork** (top right of the repository page). On the **Create a new fork** page:
   - **Owner:** your personal account
   - **Repository name:** leave the suggested name, for example `todo-api`
   - **Copy the `main` branch only:** leave it ticked
   - Select **Create fork**.
8. GitHub opens your fork, at `your-username/todo-api` or similar. Check that the page heading says "forked from" the original repository.
9. On your fork, select the green **Code** button, open the **Codespaces** tab and select **Create codespace on main**.
10. Wait while the Codespace builds. This takes a minute or two the first time. When it is ready, you see VS Code in the browser, with the files in the **Explorer** on the left and a terminal at the bottom.

**CLI fallback.** If you use the GitHub CLI on your own computer, this does the same as steps 7 to 10:

```bash
gh repo fork OWNER/REPO --clone=false
gh codespace create --repo your-username/todo-api --branch main
```

Replace `OWNER/REPO` with the sample app repository from the course page and `your-username` with your GitHub username. The first command prints the name of your new fork. The second command prints the name of the new Codespace. Open it with `gh codespace code` if you have VS Code locally, or from `https://github.com/codespaces` in the browser.

## Check the Copilot status icon

11. Look at the **status bar** at the bottom of the window. Near the right end there is a small **Copilot icon**.
12. If you don't see the icon:
   - Open the **Extensions** view with `Ctrl+Shift+X` (or `Cmd+Shift+X` on macOS).
   - Search for `GitHub Copilot` and install the extension published by **GitHub**.
   - Then reload the window when asked.
13. Select the Copilot icon. A menu opens and shows whether you are signed in, which plan you are using and your usage for the month.
14. If the menu asks you to sign in, select the sign-in option and approve access with your GitHub account. In a Codespace you are often signed in already, because the Codespace runs as your GitHub user.
15. Confirm that the menu shows you as signed in, with your plan (for example Copilot Free) and no error message.

**Check your work**

You are done when both of these are true:

- `https://github.com/settings/copilot` shows Copilot Free or another Copilot plan for your account.
- Your fork is open in a Codespace, with the sample app's files listed in the **Explorer**.
- The Copilot status menu in the Codespace shows you signed in, with your plan and no error message.

**Clean up**

Nothing to remove. Keep the Codespace and your fork: the next lab uses them.

If you take a break before the next lab, stop the Codespace so it stops using compute hours. Open the Command Palette with `Ctrl+Shift+P` (or `Cmd+Shift+P` on macOS) and run **Codespaces: Stop Current Codespace**, or go to `https://github.com/codespaces`, select **...** next to your Codespace and choose **Stop codespace**. You can reopen it later from the same page.
