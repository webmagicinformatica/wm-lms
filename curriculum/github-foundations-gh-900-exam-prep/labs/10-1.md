# Lab: Fork the guestbook and open a pull request upstream

**Goal**

You contribute to someone else's project. You fork the course practice guestbook repository, add your name on a branch following its contributing guide, and open a pull request from your fork to the upstream repository. Then you use **Sync fork** to bring your fork up to date.

**Where and cost**

- Environment: the GitHub web UI in any modern browser. Optional fallbacks use the GitHub CLI.
- Time: about 15 minutes.
- Cost: nothing. Everything works on a free personal account.

**Before you start**

- Sign in to your free GitHub account. Two-factor authentication should already be on.
- Get the link to the **course practice guestbook repository** from this lab's page on the course site. In these steps it appears as `my-org/gh900-guestbook`. Replace that with the real owner and name.
- Wherever you see `YOUR-USERNAME`, type your own GitHub username.
- GitHub moves buttons from time to time. If a label looks slightly different, look for the closest match.

## Fork the practice guestbook

A fork is your own copy of someone else's repository, on GitHub. You change your fork freely, then send changes back to the original, the **upstream** repository, with a pull request.

1. Open `https://github.com/my-org/gh900-guestbook` (the real link from the course page) and select **Fork**.
2. On **Create a new fork**: **Owner:** your personal account, **Repository name:** the default `gh900-guestbook`, keep **Copy the `main` branch only** selected, and select **Create fork**.
3. GitHub opens `YOUR-USERNAME/gh900-guestbook`. Under its name you see **forked from my-org/gh900-guestbook**. That line is how you tell a fork from an ordinary repository.

CLI fallback: `gh repo fork my-org/gh900-guestbook --clone=false` prints that it created `YOUR-USERNAME/gh900-guestbook`.

## Add your name on a branch

4. In **your fork**, open `CONTRIBUTING.md` and read it all. It tells you which file to edit, the format of your line and the pull request title. Follow it exactly. The steps below assume it asks for one line in `GUESTBOOK.md`; if it says otherwise, do what it says.
5. Open the branch menu (it shows **main**), type `add-YOUR-USERNAME` and select **Create branch add-YOUR-USERNAME from main**. Check the menu now shows `add-YOUR-USERNAME`.
6. Open `GUESTBOOK.md`, select the pencil icon (**Edit this file**) and add your line, for example:

   ```markdown
   - YOUR-USERNAME: preparing for GH-900
   ```

   Add only your username or first name. Don't add contact details.
7. Select **Commit changes...**, enter `Add YOUR-USERNAME to the guestbook`, make sure **Commit directly to the `add-YOUR-USERNAME` branch** is selected, and select **Commit changes**.

## Open the pull request upstream

8. On your fork's **Code** tab, a yellow banner says your branch had recent pushes. Select **Compare & pull request**. If it has gone, use **Pull requests** > **New pull request** > **compare across forks**.
9. Check the bar at the top. The pull request must point at the upstream repository, not your fork:
   - **base repository:** `my-org/gh900-guestbook`, **base:** `main`
   - **head repository:** `YOUR-USERNAME/gh900-guestbook`, **compare:** `add-YOUR-USERNAME`
10. **Title:** the format from `CONTRIBUTING.md`, for example `Add YOUR-USERNAME to the guestbook`. **Description:** fill in the template if one appears, or write one sentence about your change.
11. Leave **Allow edits by maintainers** selected, so maintainers can fix small problems on your branch. Select **Create pull request**.

The pull request appears in the upstream **Pull requests** tab as **Open**. If the repository runs automated checks, a maintainer may need to approve them first, because this is your first contribution. That is normal, and you don't need to wait for the merge. The practice repository is reset from time to time, so your line may disappear later.

## Bring your fork up to date with Sync fork

Other learners' pull requests get merged upstream, so your fork's `main` falls behind.

12. On the **Code** tab of `YOUR-USERNAME/gh900-guestbook`, select **main**. The status line above the files says something like **This branch is N commits behind my-org/gh900-guestbook:main**.
13. Select **Sync fork** > **Update branch**. The status line now says your branch is up to date. If it already said so, open **Sync fork** anyway so you know where it is, and try again another day.

CLI fallback: `gh repo sync YOUR-USERNAME/gh900-guestbook` prints that it synced `main` from `my-org/gh900-guestbook`.

**Check your work**

On the practice repository, **Pull requests** with the filter `is:pr is:open author:@me` lists your pull request, from `YOUR-USERNAME:add-YOUR-USERNAME` into `my-org/gh900-guestbook:main`. If a maintainer already merged it, look in **Closed**.

**Clean up**

Keep the fork for now. Delete it only **after** your pull request is merged or closed: while it is open, deleting the fork stops the pull request receiving updates from your branch. When it shows **Merged** or **Closed**:

1. Go to `YOUR-USERNAME/gh900-guestbook` > **Settings** > **General** > **Danger Zone** > **Delete this repository**.
2. Select **I want to delete this repository** and **I have read and understand these effects**, type `YOUR-USERNAME/gh900-guestbook`, and select **Delete this repository**. GitHub may ask for your password or a two-factor code.

CLI fallback (the `delete_repo` scope is needed once):

```bash
gh auth refresh -h github.com -s delete_repo
gh repo delete YOUR-USERNAME/gh900-guestbook
```

The CLI asks you to type the repository name, then prints that it deleted it.
