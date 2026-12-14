# git stash: park unfinished work

You are halfway through a contact form on a feature branch. Nothing works yet. Then someone asks you to fix a typo on the home page, and it cannot wait. You don't want to commit broken work, and you don't want to lose it either.

This is the job of `git stash`. It is a temporary place to park unfinished changes, so you can deal with something urgent and then pick up exactly where you stopped.

## What git stash is and why it matters

Think of the stash as a "come back later" tray on your desk. You put your half-finished papers in the tray, clear the desk, do the urgent job, and then take the papers back out.

When you run `git stash`, Git:

- saves your uncommitted changes to tracked files, both staged and unstaged, as a **stash entry**;
- puts your working tree back to match the last commit, so your folder is clean.

With a clean folder you can switch branches, pull, or fix something else without your half-done work getting in the way.

The stash lives only in your local repository. A normal `git push` does not send it to GitHub, so a stash is not a backup.

## The everyday commands

| Command | What it does |
|---|---|
| `git stash push -m "message"` | Park your changes with a label. Plain `git stash` does the same without a label. |
| `git stash list` | Show every entry, newest first. The newest is `stash@{0}`, then `stash@{1}`, and so on. |
| `git stash show -p stash@{1}` | Show the changes inside one entry as a diff. |
| `git stash pop` | Apply the newest entry and remove it from the list. |
| `git stash apply` | Apply the newest entry and keep it in the list. |
| `git stash drop stash@{1}` | Delete one entry you no longer need. |
| `git stash clear` | Delete every entry. Use it with care. |

Always add a message with `-m`. When you have three entries a week later, the message is the only thing that tells you what each one holds.

`apply` is useful when you want the same changes on two branches, or when you are not sure the result will be clean and you want to keep a copy until you have checked.

One detail: `pop` and `apply` bring the changes back into your working tree. If you also want your staging restored as it was, add `--index`, for example `git stash pop --index`.

## Untracked and ignored files

By default, `git stash` skips **untracked** files: new files that Git has never seen in a commit. If your contact form is a brand new file, a plain stash leaves it in your folder, and it follows you to the next branch you switch to.

- `-u` (`--include-untracked`) stashes untracked files too.
- `-a` (`--all`) also stashes ignored files. You rarely want this.

When in doubt, use `git stash push -u -m "..."`.

## Worked example: park, fix, come back

You are on `feature/contact-page` with a changed `index.html` and a new `contact.html`.

```bash
git stash push -u -m "contact form, half done"
git switch main

# edit index.html to fix the typo, then:
git commit -am "Fix typo in home page heading"
git switch feature/contact-page

git stash list
git stash pop
```

The `git stash list` output looks like this:

```text
stash@{0}: On feature/contact-page: contact form, half done
```

Before the pop, your folder shows only the feature branch's last commit, with no sign of the form. After the pop, both files are back and the list is empty.

Note that `pop` applies to whatever branch you are on. Check `git status` or your prompt before you pop.

## When pop hits a conflict

Sometimes the code changes while your work is parked. If the stash and the new commits touch the same lines, `git stash pop` stops with a conflict.

1. Resolve it the same way as a merge conflict: read the conflict markers, choose the right lines, and stage the file with `git add`.
2. Check the list. When pop hits a conflict, Git **keeps the entry**, so nothing is lost.
3. Once you are happy with the result, remove the entry yourself with `git stash drop`.

If the conflict is messy, there is a cleaner route:

```bash
git stash branch contact-retry stash@{0}
```

This creates and checks out a new branch starting from the commit where you made the stash, applies the work there and, if it applies cleanly, drops the entry. Your changes land on the code they were written against, and you can merge later.

## Stash or a work in progress commit

A stash suits a quick switch that lasts minutes. For longer interruptions, a work in progress (WIP) commit on your branch is often the better choice.

| Stash | WIP commit on the branch |
|---|---|
| Minutes, one quick switch | Hours or days |
| Local only | Can be pushed to GitHub as a backup |
| Easy to forget in a long list | Visible on its branch |
| Tied to this machine | Continue on another machine |

```bash
git add -A
git commit -m "WIP: contact form, not ready"
git push -u origin feature/contact-page
```

Later you can tidy the message with `git commit --amend` or combine commits with an interactive rebase before you open a pull request.

## Try it

Use your `my-site` repository in a Codespace or on your own machine.

1. Run `git switch -c practice/stash`.
2. Change a line in `index.html` and create a new file: `echo "draft" > notes.txt`.
3. Run `git stash push -m "test one"`, then `git status`. `index.html` is clean, but `notes.txt` is still listed as untracked.
4. Run `git stash pop` to bring the change back.
5. Run `git stash push -u -m "test two"`, then `git status`. The working tree is now clean.
6. Run `git stash apply`, then `git stash list`. The entry is still there.
7. Run `git stash drop` and check that `git stash list` prints nothing.
8. Clean up: run `git restore index.html`, `rm notes.txt`, `git switch main` and `git branch -d practice/stash`.

## Common mistakes

- **Forgetting `-u`.** A new file stays behind and follows you to the other branch.
- **Treating the stash as a backup.** It is local and is not pushed.
- **Assuming the entry is gone after a conflict.** Pop keeps it; drop it yourself once resolved.
- **Popping on the wrong branch.** Pop applies to the branch you are on now.
- **Stashing for days.** Unlabelled entries pile up and get forgotten. Use a WIP commit instead.

## Key terms

- **Stash**: a local, temporary store for uncommitted changes.
- **Stash entry**: one saved set of changes, named `stash@{n}`, where `0` is the newest.
- **Untracked file**: a file in your folder that Git has never committed or staged.
- **Pop vs apply**: both restore changes; pop also removes the entry if it applies cleanly.
- **WIP commit**: an ordinary commit marked as work in progress, tidied later.
