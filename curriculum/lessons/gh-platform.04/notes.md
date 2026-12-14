# Create and configure a repository on GitHub

You start a new project and open the **New repository** page on GitHub. The form asks about visibility, a README, a `.gitignore` file and a license. Each choice affects who can see your work and what they may do with it. After the repository exists, the **Settings** page holds more choices that shape how a team works. These notes cover all of them, and how to rename, move, archive or delete a repository later.

## What you decide at creation

On github.com, select **+** in the top-right corner, then **New repository**. The form asks for:

- **Owner**: your personal account or an organization you belong to.
- **Repository name**: short, lowercase and hyphenated works well, for example `octo-app`.
- **Description**: one optional sentence.
- **Visibility**: public or private (and internal on some plans).
- **Starter files**: a README, a `.gitignore` template and a license.

The page layout changes from time to time, but these fields stay the same.

## Visibility: public, private or internal

| Visibility | Who can see it | Typical use |
|---|---|---|
| Public | Anyone on the internet | Open source, portfolios, documentation |
| Private | You and the people or teams you give access to | Personal or company work |
| Internal | Everyone in your enterprise, nobody outside | Shared company code (enterprise plans only) |

Only people you give access to can push, even to a public repository. You can change visibility later in the **Danger Zone** at the bottom of **Settings > General**, but the change has side effects. Read GitHub's warning before you confirm.

## Starter files: README, .gitignore and license

- **README**: the front page of the repository, the first thing visitors read.
- **.gitignore template**: a list of files Git should not track for the language you pick, such as build output or dependency folders.
- **License**: a file that tells others what they may legally do with your code.

One exception matters. If you already have commits on your machine and plan to push them, create the repository **empty**. Starter files make a first commit on GitHub, so your first push would be rejected, because the two histories do not share a starting point.

## Choosing a license in one minute

| Choice | In plain words |
|---|---|
| No license | Normal copyright applies. Others have no permission to reuse your code, even in a public repository. |
| MIT | Short and permissive. People can do almost anything, as long as they keep your copyright notice. |
| Apache 2.0 | Also permissive, and adds an explicit patent grant, which larger companies often prefer. |
| GNU GPL | Copyleft. If someone distributes a changed version, they must share it under the same license. |

If you are unsure, choosealicense.com compares licenses in plain words. This is not legal advice: for anything important, ask someone who knows the law.

## Settings to check after creation

Open **Settings > General**:

- **Default branch**: the branch people see first and the base for new pull requests. Most new repositories call it `main`.
- **Features**: turn on only what you will use. **Issues** track work, a **Wiki** holds long documentation, **Discussions** host questions and ideas.
- **Pull Requests**: choose which merge buttons appear: **Allow merge commits**, **Allow squash merging** and **Allow rebase merging**. Many teams allow just one, so history stays consistent.
- **Automatically delete head branches**: removes the head branch (the branch the work was done on) once its pull request is merged, so old branches don't pile up.

## Template repositories

In **Settings > General**, tick **Template repository**. Others then see a **Use this template** button that copies the files into a new repository with a fresh history. Unlike a fork, the new repository has no link back to the original.

## Renaming, transferring, archiving and deleting

- **Rename** (**Settings > General > Repository name**): GitHub redirects the old web address and Git commands to the new name. The redirect breaks if someone later creates a repository with the old name, so update your remote anyway:

```bash
git remote set-url origin https://github.com/your-name/new-name.git
```

- **Transfer**: moves the repository to another account or organization, with its issues, pull requests and stars. You need admin rights, and the new owner must not already have a repository with that name. A person receiving a transfer must accept it before it completes.
- **Archive**: makes the repository read-only. People can still read and clone it, but nobody can push, and issues and pull requests are frozen. You can unarchive it later.
- **Delete**: the last resort. GitHub makes you confirm, including typing the repository's name. Treat it as permanent; check the documentation for what can be restored.

Transfer, archive and delete live in the **Danger Zone** at the bottom of **Settings > General**.

## Worked example: the same setup from the terminal

GitHub's command line tool, `gh`, can do the same work. Replace `your-name` with your GitHub username.

```bash
gh repo create your-name/octo-app --private \
  --add-readme --gitignore Node --license mit

gh repo edit your-name/octo-app \
  --enable-wiki=false --delete-branch-on-merge
```

The first command creates a private repository with a README, the Node `.gitignore` template and the MIT license. The second turns the wiki off and turns on automatic deletion of merged branches. Each flag matches a field on the web form, so either way you get the same result.

## Try it

Everything here works on a free GitHub account.

1. Select **+ > New repository**. Owner: your account. Repository name: `settings-practice`. Visibility: **Private**. Add a README, choose the **Node** `.gitignore` template and the **MIT License**, then select **Create repository**.
2. On the **Code** tab, confirm you see `README.md`, `.gitignore` and `LICENSE`, made in one commit.
3. Open **Settings > General**. Note the default branch. Under **Features**, untick **Wikis**. Under **Pull Requests**, untick **Allow rebase merging** and tick **Automatically delete head branches**.
4. Tick **Template repository**, go back to the **Code** tab and find the **Use this template** button.
5. Rename the repository to `settings-practice-renamed`, then open the old URL and watch it redirect.
6. In the **Danger Zone**, select **Archive this repository**, read the banner on the **Code** tab, then return and select **Unarchive this repository**.
7. Clean up: in the **Danger Zone**, select **Delete this repository** and follow the confirmation steps.

## Common mistakes

- Adding a README to a new repository and then pushing existing local history, which gets rejected.
- Leaving a public repository with no license and assuming others may reuse the code.
- Leaving every merge button enabled, so history mixes merge commits, squashes and rebases.
- Deleting a finished project when archiving would keep it readable and reversible.
- Renaming a repository and never updating local remotes, then losing the redirect later.

## Key terms

- **Visibility**: who can see a repository: public, private or internal.
- **.gitignore**: a file listing paths Git should not track.
- **Permissive license**: lets others reuse code with few conditions (MIT, Apache 2.0).
- **Copyleft license**: requires changed versions that are distributed to keep the same license (GPL).
- **Default branch**: the branch shown first and used as the base for new pull requests.
- **Head branch**: the branch a pull request's changes come from.
- **Template repository**: a repository others can copy into a new one with fresh history.
- **Archive**: a read-only, reversible state for a repository.
