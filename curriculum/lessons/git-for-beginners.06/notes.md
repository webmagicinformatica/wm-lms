# Fix the last commit with --amend, and when not to

You make a commit, run `git log`, and see the message "Add about pgae". Or you run `git status` and find `style.css`, the file you meant to include, still waiting to be staged. You could add a second commit called "Fix typo". That adds noise to your history. Git gives you a cleaner way: `git commit --amend`.

## What it is and why it matters

`git commit --amend` replaces your most recent commit. It does not add a new commit on top. You use it in two everyday situations:

- **Fixing the message** of the last commit. The message might have a typo, or it might not describe the change well.
- **Adding a forgotten file**, or a small forgotten change, to the last commit.

The result is one clean commit, as if you had got it right the first time. This matters because small, well-described commits are much easier to read later with `git log` and `git blame`.

## How it works

Amend does not edit the old commit. It builds a new commit and swaps it in.

1. Git takes the snapshot from your last commit, plus anything you have staged now.
2. It creates a new commit with the **same parent** as the old one. The new commit takes the old one's place in history.
3. It moves your branch pointer to the new commit.

Every commit has a **hash**. This is a long ID that Git calculates from the commit's contents: the snapshot, the message, the author, the time and the parent commit. Change any of those, even one letter of the message, and the hash changes. So an amended commit always has a different hash from the original.

The old commit is no longer on your branch, but it still exists inside Git for a while. You will see how to find commits like that when we look at recovering mistakes with reflog.

## Key options and limits

| Command | What it does |
|---|---|
| `git commit --amend` | Opens your editor with the old message so you can change it, and includes anything staged |
| `git commit --amend -m "New message"` | Replaces the message without opening the editor |
| `git commit --amend --no-edit` | Keeps the old message and adds whatever is staged |

When the editor opens, change the message, then save and close the file to finish.

Two limits to remember:

- Amend only touches the **last** commit. Changing older commits needs interactive rebase, which is a topic of its own.
- Amend includes **everything that is staged**. Run `git status` or `git diff --staged` first. If something is staged that you did not mean to include, unstage it with `git restore --staged <file>` before you amend.

## When not to amend

Amending is safe while the commit exists only on your machine, because nobody else has a copy of it.

Now suppose you push the commit and a teammate pulls it. Their history contains the old commit. If you then amend, your branch no longer matches the shared repository. The remote still has the old commit, and your new commit replaced it instead of building on it. Git rejects your next push. Forcing the push would overwrite the shared history and cause trouble for everyone who pulled.

The rule is short:

- **Not pushed yet:** amend freely.
- **Already pushed to a shared branch:** fix the mistake with a new commit instead.

We come back to this when we look at rewriting history safely, including force pushes.

## Worked example

You committed a new page, misspelled the message and forgot the style sheet. First, look at the last commit:

```bash
git log --oneline -1
```

Git prints one line: the short hash, then the message. For example:

```text
3f9c2e1 Add about pgae
```

Stage the forgotten file and amend with the corrected message in one step:

```bash
git add style.css
git commit --amend -m "Add about page"
git log --oneline -1
```

The amend prints a short summary of the new commit, with the branch name and the new short hash in square brackets. The log line now looks like this (your hashes will differ):

```text
8b41d07 Add about page
```

The message is fixed, the file is included, and the hash is completely different. Treat an amended commit as a new commit that contains the same work plus your fix. If you noted the old hash somewhere, for example in a chat message, it no longer points to anything on your branch.

## Try it

Your Git identity (`user.name` and `user.email`) must already be configured.

1. Create a practice repository in a throwaway folder:

   ```bash
   mkdir ~/amend-practice && cd ~/amend-practice && git init
   ```

   Git reports that it initialised an empty repository.

2. Make a commit with a typo in the message, then note its hash:

   ```bash
   echo "hello" > notes.txt
   git add notes.txt
   git commit -m "Add notse"
   git log --oneline -1
   ```

3. Fix the message and compare the hash:

   ```bash
   git commit --amend -m "Add notes"
   git log --oneline -1
   ```

   The message is corrected and the hash is different.

4. Add a forgotten file to the same commit:

   ```bash
   echo "more" > extra.txt
   git add extra.txt
   git commit --amend --no-edit
   git show --stat HEAD
   ```

   The output lists both `notes.txt` and `extra.txt` in one commit. `git log --oneline` still shows a single commit.

5. Clean up by deleting the practice folder:

   ```bash
   cd ~ && rm -rf ~/amend-practice
   ```

## Common mistakes

- Amending a commit you have already pushed and others have pulled. Make a new commit instead.
- Amending while other changes are staged, so they end up in the commit by accident. Check `git status` first.
- Expecting the hash to stay the same, then sharing or searching for the old hash.
- Trying to fix an older commit with amend. It only changes the last one.

## Key terms

- **Amend**: replace the most recent commit with a corrected one.
- **Commit hash**: the ID Git calculates from a commit's snapshot, message, author, time and parent.
- **Parent commit**: the commit that came directly before this one.
- **Branch pointer**: the reference that names the latest commit on a branch.
- **Shared branch**: a branch that other people have pulled and build on.
