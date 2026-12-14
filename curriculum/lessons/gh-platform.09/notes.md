# GitHub Desktop and GitHub Mobile

Imagine you are on a train when a teammate asks you to review a small fix. Later, at your desk, you want to commit some changes, but typing Git commands still feels slow. GitHub has two apps for moments like these: **GitHub Desktop** on your computer and **GitHub Mobile** on your phone. You need to know what each one does well, and what it is not for.

## What they are and why they matter

- **GitHub Desktop** is a free app for Windows and macOS. It gives you a graphical interface (buttons, lists and menus) for everyday Git work on repositories stored on your computer. It creates the same commits and branches that command line Git would.
- **GitHub Mobile** is a free app for iOS and Android. It helps you keep up with work on GitHub when you are away from your desk: notifications, pull requests and issues.

Neither app replaces your code editor. Desktop manages Git. Mobile manages conversations, reviews and sign-in approvals. The code itself is written somewhere else.

## GitHub Desktop: Git with buttons

A typical session in Desktop looks like this:

1. **Clone.** Choose **File > Clone repository**, pick a repository from your account and choose a local folder. Desktop copies the repository to your computer.
2. **Branch.** Open the **Current branch** menu and choose **New branch**, so your work stays off the main branch.
3. **Edit and commit.** Edit files in your usual editor. Desktop notices the changes. You type a short summary and click **Commit to <branch>**.
4. **Push.** Click **Publish branch** to push a new branch to GitHub. After the first push the same button says **Push origin**. **Fetch origin** checks GitHub for new commits.
5. **Pull request.** Desktop offers to create a pull request and opens the GitHub page in your browser, where you finish it.

This makes Desktop a good choice for people new to Git, for designers and writers who change files but rarely use a terminal, and for anyone who likes to see changes before committing.

## Seeing diffs and resolving conflicts

- The **Changes** tab shows a diff for each changed file: removed lines in red, added lines in green.
- You can tick or untick whole files, or even single lines, to choose exactly what goes into a commit.
- The **History** tab lists earlier commits, so you can see what changed and who changed it.
- When a merge hits a conflict, Desktop lists the conflicted files and offers to open each one in your editor. You remove the conflict markers, save, and Desktop marks the file as resolved. Then you complete the merge from the same dialog.

Desktop helps you *find* and *track* conflicts. The actual line-by-line fix still happens in your editor.

## GitHub Mobile: GitHub in your pocket

GitHub Mobile is built for short tasks on the move:

- **Notification triage.** The **Inbox** gathers your notifications. You can mark one as done, save it for later or open it.
- **Pull requests.** You can read the changed files, leave comments, approve or request changes, and merge when the repository's rules allow it.
- **Issues.** You can create issues, comment, assign people and add labels.

## GitHub Mobile as a two-factor method

GitHub Mobile can act as a **two-factor authentication (2FA)** method. 2FA means you prove who you are with something besides your password. When you sign in to GitHub on a computer, the app shows a sign-in request on your phone and you approve it there.

You set it up alongside another 2FA method, such as an authenticator app or a security key, and you keep your recovery codes somewhere safe. Setup details change over time, so check the current GitHub documentation on configuring two-factor authentication.

## What each tool is not for

| | GitHub Desktop | GitHub Mobile |
|---|---|---|
| Writing code | Not a code editor; opens your editor | Not for writing code |
| Running code | Does not run builds or tests | No terminal or compute |
| Scale | Not for changes across many repositories | Not for editing workflows at scale |

For builds and tests you need somewhere with compute: your own machine, a codespace or GitHub Actions. For changing many repositories or many workflow files at once, scripting with the GitHub CLI or the GitHub API fits better.

## Worked example: one change, two apps

1. On your laptop you fix a typo in a README. In Desktop you create a branch, commit the change and click **Publish branch**.
2. Desktop offers to create a pull request. You finish it in the browser and request a review from a teammate.
3. The teammate gets a notification in GitHub Mobile, opens the changed files, reads the diff and approves. You cannot approve your own pull request, which is why a review needs a second person.
4. Someone with write access merges it, from the phone or the browser, and the change lands on main.

## Try it

You need a free GitHub account, a Windows or macOS computer and a phone.

1. Install GitHub Desktop from the official download page linked in the GitHub Desktop documentation (docs.github.com). On first run, sign in to GitHub.com; Desktop opens your browser to finish signing in.
2. On github.com create a public repository named `desktop-practice` with a README.
3. In Desktop choose **File > Clone repository**, select `desktop-practice` and click **Clone**.
4. Open **Current branch > New branch**, name it `fix-readme` and click **Create branch**.
5. Open `README.md` in your editor, add one line and save. Look at the diff in the **Changes** tab.
6. Type the summary `Update README` and click **Commit to fix-readme**.
7. Click **Publish branch**, then **Create Pull Request**. In the browser, click **Create pull request**.
8. Install GitHub Mobile, sign in and open the pull request from the **Home** tab or the repository page. Read the changed files and add a comment. You cannot approve your own pull request, but you can merge it.
9. Merge the pull request from the app.
10. Clean up: on github.com open the merged pull request and click **Delete branch**. In Desktop choose **Repository > Remove** to remove the local copy. On github.com open **Settings > General**, scroll to the danger zone and choose **Delete this repository**.

## Exam tips

- Desktop is a graphical way to do Git on your computer: clone, branch, commit, push, pull and start pull requests without typing commands.
- Mobile is for triage and reviews on the go: notifications, reviewing and merging pull requests, and managing issues.
- GitHub Mobile can be a two-factor authentication method that approves sign-in requests.
- If a scenario needs to run code or tests, neither app is the answer; look for Codespaces, a local terminal or GitHub Actions.
- Do not confuse Desktop with the GitHub CLI: Desktop is buttons, the CLI is commands in a terminal.

## Key terms

- **GitHub Desktop**: a free graphical Git app for Windows and macOS.
- **GitHub Mobile**: GitHub's free app for iOS and Android.
- **Diff**: a view of the lines added and removed in a change.
- **Merge conflict**: when Git cannot combine two changes to the same lines on its own.
- **Two-factor authentication (2FA)**: signing in with a second proof of identity besides your password.
- **Triage**: sorting incoming notifications or issues to decide what needs attention first.
