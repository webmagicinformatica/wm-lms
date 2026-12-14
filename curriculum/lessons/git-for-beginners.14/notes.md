# Cherry-pick: copy a fix to another branch

You shipped version 1.0 of your site last month. Since then, `main` has moved on, and it now holds features that are not ready to ship. Today someone finds a broken contact link in 1.0. The fix is already one small commit on `main`. You want that fix on the `release-1.0` branch, and nothing else from `main`. A merge would bring everything. `git cherry-pick` brings only the commit you choose.

## What cherry-pick does

`git cherry-pick` takes the change introduced by one commit and applies it to the branch you are on, as a new commit.

- It copies the **change**: the difference between that commit and its parent. It does not bring the rest of the source branch.
- The change lands on your **current branch**. Nothing is removed from the branch it came from.
- The result is a **new commit**. It keeps the original message and author, but it gets a new hash, because its parent is different.

Common uses:

- **Backporting** a hotfix: copying a fix from newer code to an older version you still support.
- Rescuing one good commit from a branch you are about to abandon.

## How it works

You can name a commit by its full hash, a short hash, or a branch name (which means the commit at the tip of that branch).

| Command | What it does |
|---|---|
| `git cherry-pick <commit>` | Applies one commit to the current branch |
| `git cherry-pick <c1> <c2>` | Applies several commits, in the order you give |
| `git cherry-pick A..B` | Applies the commits after A, up to and including B |
| `git cherry-pick A^..B` | Applies A through B, including A |
| `git cherry-pick -x <commit>` | Also records the original commit in the message |
| `git cherry-pick --continue` | Finishes a pick after you resolve a conflict |
| `git cherry-pick --abort` | Cancels and puts the branch back as it was |
| `git cherry-pick --skip` | Drops the current commit and moves to the next one in a range |

Note that `A..B` leaves out A itself. When you want A included, write `A^..B`.

## Recording where it came from with -x

With `-x`, Git adds a line to the end of the commit message:

```text
(cherry picked from commit <full hash of the original>)
```

Months later, someone reading the history of `release-1.0` can follow that hash back to the original commit on `main`, and from there to its pull request and discussion. Use `-x` whenever you pick from a shared branch. The Git documentation suggests leaving it out when you pick from your own private branch, because nobody else can see the original commit.

## Worked example: backporting a hotfix

The usual order is:

1. The fix goes into `main` first, through a normal pull request. That way the next release includes it too.
2. You cherry-pick that commit onto the release branch with `-x`.
3. You test the release branch, because the older code may behave differently around the change.
4. You tag and publish a patch release, such as `v1.0.1`.

Say the fix was merged to `main` as commit `4e5f6a7`:

```bash
git switch release-1.0
git pull

git cherry-pick -x 4e5f6a7

git log -1
git push origin release-1.0
```

`git cherry-pick` prints the new commit's short hash and a summary of the files changed. `git log -1` shows the new commit, and its message ends with the "cherry picked from commit" line.

If `release-1.0` is protected by a ruleset, the direct push is rejected. In that case, create a branch from `release-1.0` (for example `fix/contact-link-1.0`), cherry-pick onto it, push it and open a pull request whose base is `release-1.0`. Tagging the patch version is covered when we look at tags and GitHub Releases.

## When a cherry-pick conflicts

The release branch may have different code around the change, so the pick does not apply cleanly. Git stops and marks the conflicted files.

1. Run `git status` to see which files conflict.
2. Open each file and resolve the conflict markers.
3. Stage each resolved file with `git add <file>`.
4. Run `git cherry-pick --continue`. Git opens the message in your editor. Check it, and make sure the "cherry picked from" line is still there.

If it gets messy, `git cherry-pick --abort` returns the branch to exactly where it was before you started.

Many conflicts can mean the fix depends on earlier commits that the release branch does not have. Then you may need to pick those too, or write the fix by hand for that branch.

## Cherry-pick or merge?

| Cherry-pick | Merge |
|---|---|
| Copies only the commits you choose | Brings in a whole branch |
| Copies get new hashes, so the change exists twice | Keeps the existing commits as they are |
| Best for one or two fixes | Best for finished work |

If you find yourself picking many commits, merging is usually the better choice.

## Try it

Use a Codespace or any terminal with Git installed.

1. Create a scratch repository with one commit, and a release branch at that point:

```bash
mkdir ~/cherry-demo && cd ~/cherry-demo
git init -b main
echo "<h1>My site</h1>" > index.html
git add index.html
git commit -m "Add home page"
git branch release-1.0
```

2. Add an unfinished feature and then a fix on `main`:

```bash
echo "<p>New feature</p>" >> index.html
git commit -am "Add new feature"
echo "<footer>Contact</footer>" > footer.html
git add footer.html
git commit -m "Fix missing footer"
git log --oneline
```

You should see three commits, with the fix at the top.

3. Copy only the fix to the release branch. Here `main` names the commit at its tip, which is the fix:

```bash
git switch release-1.0
git cherry-pick -x main
git log -1
cat index.html
```

The last commit's message ends with the "cherry picked from commit" line. `footer.html` exists, and `index.html` still has only the heading, so the feature did not come across.

4. Clean up:

```bash
cd ~ && rm -rf ~/cherry-demo
```

## Common mistakes

- **Forgetting `-x` on a backport.** The copy then has no link to its source, and reviewers cannot trace it.
- **Misreading ranges.** `A..B` leaves out A. Use `A^..B` to include it.
- **Picking many commits instead of merging.** Each copy has a new hash, which makes history harder to follow and can cause conflicts later.
- **Cherry-picking a merge commit.** Git refuses unless you tell it which parent to use with `-m`. Pick the individual commits instead.
- **Pushing without testing.** The older code on the release branch may behave differently around the change.

## Key terms

- **Cherry-pick:** applying the change from an existing commit to the current branch as a new commit.
- **Backport:** copying a fix from newer code to an older, still-supported version.
- **Release branch:** a branch that holds a shipped version, such as `release-1.0`, so it can receive fixes.
- **Patch release:** a small release that only fixes problems, such as `v1.0.1`.
- **`-x`:** the option that adds "(cherry picked from commit ...)" to the new commit's message.
