# The GitHub CLI: repos, issues and pull requests from the terminal

You have just pushed a branch, and now you want a pull request. So you leave the terminal, open the browser, find the repository and click through a few pages. On the way, you copy your commit message into a form. The GitHub CLI lets you do that, and most other everyday GitHub tasks, from the same terminal where you run Git.

## What the GitHub CLI is

The GitHub CLI (command line interface) is GitHub's official command line tool. Its command is `gh`, and it is free and open source.

It does not replace Git. The two tools split the work:

| | Git | gh |
|---|---|---|
| Where it works | On your machine | Talks to GitHub's servers |
| What it handles | Commits, branches, merges, pushes | Issues, pull requests, releases |
| Hosts | Any Git host | GitHub only |

So a local merge is a Git job. Merging a pull request is a `gh` job, because the pull request lives on GitHub.

When you run `gh` inside a cloned repository, it reads the Git remote to work out which GitHub repository you mean, so you rarely type an owner or a name. Outside a repository, or to work on a different one, add `-R owner/repo` (for example `-R my-org/octo-app`).

## Getting set up

- In a **Codespace**, `gh` is already installed and is usually already signed in for the repository you opened.
- On your own machine, install it with a package manager, for example `winget install --id GitHub.cli` on Windows or `brew install gh` on macOS. For Linux packages and other options, follow the installation page in the official GitHub CLI documentation.

Then sign in once:

```bash
gh auth login
gh auth status
```

`gh auth login` asks a few questions: which host, HTTPS or SSH, and whether to log in with a browser or a token. It can also set up Git to use your GitHub login when you push over HTTPS. `gh auth status` shows which account you are signed in as.

## Repositories

```bash
gh repo clone my-org/octo-app
gh repo create octo-notes --private --clone
gh repo create octo-app --private --source=. --push
```

- `gh repo clone` takes `owner/name`, so you don't need to copy a URL.
- `gh repo create` makes a new repository on GitHub. With `--clone` you also get a local copy.
- With `--source=.` it publishes a local project you already have, and `--push` pushes its commits.

## Issues

```bash
gh issue list
gh issue list --label bug --state all
gh issue create --title "Fix typo in header" --body "The header says Welcom."
gh issue view 12
```

`gh issue list` shows open issues. Filter with `--label`, `--assignee` or `--state`. `gh issue create` prints the new issue's link, which ends with its number. Leave out `--title` or `--body` and `gh` asks you for them.

## Pull requests

| Command | What it does |
|---|---|
| `gh pr create --fill` | Opens a pull request for the current branch, using your commit messages for the title and body |
| `gh pr status` | Shows the pull request for your current branch and ones waiting for your review |
| `gh pr checkout 42` | Fetches the branch of pull request 42 and switches to it, even when it comes from a fork |
| `gh pr review 42 --approve` | Records a review; or use `--comment` or `--request-changes` with `-b "message"` |
| `gh pr merge 42 --squash --delete-branch` | Merges with the method you choose: `--merge`, `--squash` or `--rebase` |

Points to know:

- Push your branch before `gh pr create`. If you forget, `gh` offers to push it for you.
- With a single commit, `--fill` uses its subject line as the title and its body as the description. With several commits, check the result and edit it.
- Without a number, `gh pr` commands act on the pull request for your current branch.
- You can't approve your own pull request, from the CLI or from the web.
- `gh pr merge` follows the same rules as the merge button. If a ruleset requires reviews or checks, the merge waits for them.
- With `--delete-branch`, `gh` deletes the branch and switches you back to the default branch.

## Releases, browsing, aliases and the API

```bash
gh release create v1.2.0 --generate-notes ./site.zip
gh browse
gh browse 12
gh alias set bugs 'issue list --label bug'
gh api repos/{owner}/{repo} --jq .default_branch
```

- `gh release create` publishes a release. If the tag does not exist yet, it creates it, and it attaches any files you list. `--generate-notes` writes the notes from what was merged since the last release.
- `gh browse` opens the current repository in your browser. Add an issue or pull request number to open that page instead.
- `gh alias set` saves a long command under a short name. After the example above, `gh bugs` lists issues labelled `bug`.
- `gh api` calls any GitHub API endpoint with your login already attached. Inside a repository, `{owner}` and `{repo}` are filled in for you, and `--jq` picks fields from the JSON response. It is useful when no `gh` command exists yet for what you need.

## Worked example: from issue to merge in the terminal

```bash
gh issue create --title "Fix typo in header" --body "The header says Welcom."

git switch -c fix-header-typo
# edit the file and save it
git commit -am "Fix typo in header" -m "Closes #12"
git push -u origin fix-header-typo

gh pr create --fill
gh pr status
gh pr merge --squash --delete-branch
```

1. `gh issue create` prints a link ending in the issue number. Here it is 12; use the number you get.
2. Plain Git does the work: a branch, the fix, and a commit whose body says `Closes #12`.
3. `gh pr create --fill` turns that commit into the pull request title and body, so the body also says `Closes #12`. `gh pr status` shows where it stands.
4. `gh pr merge --squash --delete-branch` merges it, deletes the branch and switches you back to the default branch. Because the pull request body links the issue, issue 12 closes itself.

## Try it

You need a free GitHub account and a terminal where `gh` is signed in.

1. On github.com, select **+ > New repository**. Name: `gh-practice`. Visibility: Private. Tick **Add a README file**, then select **Create repository**.
2. Open it in a Codespace (**Code > Codespaces > Create codespace on main**), or on your own machine run `gh repo clone your-username/gh-practice` (replace `your-username`) and `cd gh-practice`.
3. Run `gh auth status`, then `gh issue create --title "Add a contact line" --body "The README needs a contact line."`. In a new repository this is issue 1.
4. Run `git switch -c add-contact`, then `echo "Contact: team@example.com" >> README.md`.
5. Run `git commit -am "Add contact line" -m "Closes #1"`, then `git push -u origin add-contact`.
6. Run `gh pr create --fill`, then `gh pr status`.
7. Run `gh pr merge --squash --delete-branch`, then `gh issue list --state closed`. Issue 1 should appear as closed.
8. Clean up: if you used a Codespace, stop and delete it at github.com/codespaces. Then delete the repository from **Settings > General > Danger Zone > Delete this repository**.

## Common mistakes

- **Running gh outside a repository.** It can't tell which repository you mean. Change into the clone, or add `-R owner/repo`.
- **Expecting gh to commit.** `gh` does not stage, commit or merge locally; that is still Git's job.
- **Using `--fill` with messy commits.** The title and body come from your commit messages, so write good ones or edit the pull request afterwards.
- **Trying to approve your own pull request.** GitHub doesn't allow it; ask a teammate to review.
- **Typing the same long command every day.** Save it with `gh alias set`.

## Key terms

- **GitHub CLI (`gh`)**: GitHub's official command line tool for working with GitHub from a terminal.
- **`gh auth login`**: signs `gh` in to your account and can set up Git to push over HTTPS.
- **`--fill`**: a `gh pr create` option that takes the title and body from your commits.
- **`gh pr checkout`**: fetches a pull request's branch and switches to it.
- **Alias**: a short name you define for a longer `gh` command.
- **`gh api`**: sends a signed-in request to the GitHub API.
