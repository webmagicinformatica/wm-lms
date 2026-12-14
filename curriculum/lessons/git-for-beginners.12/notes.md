# Interactive rebase: squash, reword, reorder and fixup

You have finished a contact page, and `git log --oneline` shows eight commits on your branch: `wip contact`, `Fix typo`, `Forgot a file`, `wip`, `Fix typo again` and a few more. A reviewer has to read all of them to understand one change. Interactive rebase lets you turn that branch into a few clear commits before anyone reviews it.

## What it is and why it matters

A reviewer reads your commits as well as your code. Small, clear commits tell the story of a change. Messy ones hide it, and they make tools such as `git bisect` and `git blame` less useful later.

Think of tidying a photo album before you share it. You remove the blurry shots, merge the duplicates and fix the captions. Interactive rebase does the same for commits: it can combine them, rename them, reorder them and remove them.

There is one rule. Interactive rebase replays your commits, so every commit it touches comes out as a **new commit with a new hash**. Tidy only commits that nobody else has built on yet. Updating a branch you have already pushed is covered when we look at merge vs rebase and force-pushing safely.

## How it works

You tell Git how far back to go:

```bash
git rebase -i HEAD~8
```

- `HEAD~8` means "eight commits back from where you are now". Git rewrites the eight commits after that point and keeps the same base.
- Git opens a file called `git-rebase-todo`, the **todo list**, in your configured editor (`core.editor`). If you use VS Code, set `git config --global core.editor "code --wait"` so Git waits until you close the file.
- The list has one line per commit: a command, the short hash and the subject. The **oldest commit is at the top**, which is the reverse of `git log`.
- Lines starting with `#` are comments. Git lists every available command there as a reminder.
- You change the commands, save and close the file. Git then replays the commits from top to bottom, applying each command as it goes.

## The commands in the todo list

| Command | Short form | What it does |
|---|---|---|
| `pick` | `p` | Keep the commit as it is |
| `reword` | `r` | Keep the changes, stop to edit the message |
| `squash` | `s` | Meld into the commit above, then edit the combined message |
| `fixup` | `f` | Meld into the commit above and keep only the earlier message |
| `drop` | `d` | Remove the commit completely |
| `edit` | `e` | Stop at the commit so you can change its content |

To **reorder** commits, move their lines up or down. A few details:

- Every line starts as `pick`, so saving the list unchanged leaves your commits as they were.
- `squash` and `fixup` meld a commit into the line **above** it, so the first line cannot be either of them.
- Deleting a line also drops that commit, but `drop` makes your intention clear. An empty list cancels the rebase.

## Worked example: eight commits into three

You run `git rebase -i HEAD~8` and edit the todo list like this (hashes are illustrative; Git ignores the blank lines):

```text
pick 1a2b3c4 wip contact
squash 2b3c4d5 Add contact page
fixup 3c4d5e6 Fix typo

pick 4d5e6f7 Add form validation
fixup 5e6f7a8 Forgot a file

reword 6f7a8b9 style form
fixup 7a8b9c0 wip
fixup 8b9c0d1 Fix typo again
```

- **Contact page:** `Add contact page` is squashed into `wip contact`, and the typo fix joins them as a fixup. Git opens the editor with both messages; you keep one subject, `Add contact page`.
- **Validation:** the forgotten file joins the validation commit with `fixup`. No editor opens.
- **Styling:** `reword` lets you replace the vague subject with `Style the contact form`, and the two small fixes melt into it.

After you save and close and answer the two editor prompts, the branch looks like this:

```text
$ git log --oneline -3
9c0d1e2 Style the contact form
0d1e2f3 Add form validation
e2f3a4b Add contact page
```

Eight commits became three, each with new hashes.

## Fixing a commit later: --fixup and --autosquash

Sometimes you notice a problem after you have committed more work on top. Say the validation commit missed a check. Stage the fix and tell Git which commit it belongs to:

```bash
git add contact.js
git commit --fixup=0d1e2f3
```

Git creates a commit whose message marks it as a fixup for `Add form validation`. When you are ready to tidy, run:

```bash
git rebase -i --autosquash HEAD~3
```

With `--autosquash`, Git moves each fixup commit directly under its target and sets its command to `fixup` for you. You check the list, save and close. To make this the default, run `git config --global rebase.autoSquash true`.

## When a rebase hits a conflict

Because Git replays commits one at a time, a squash or a reorder can conflict. When that happens, the rebase **stops** at that commit and `git status` shows the conflicted files.

1. Open the files and fix the conflict markers, as you would in a merge.
2. Stage them with `git add`.
3. Run `git rebase --continue`. Git carries on with the rest of the list.

If things go wrong, `git rebase --abort` puts the branch back exactly as it was before you started. Even after a finished rebase, `git reflog` still lists your old commits, so you can return to them with `git reset --hard <hash>`, as covered with reset, revert and recovering mistakes.

## Try it

Use your `my-site` repository in a Codespace, on a practice branch.

1. Create the branch: `git switch -c practice-rebase`
2. Make four small commits:
   ```bash
   for n in 1 2 3 4; do echo "line $n" >> practice.txt; git add practice.txt; git commit -m "wip $n"; done
   ```
3. Run `git log --oneline -4`. You should see `wip 4` at the top and `wip 1` at the bottom.
4. Run `git rebase -i HEAD~4`. Change the first line to `reword` and the other three to `fixup`. Save and close.
5. When the editor opens for the reword, type `Add practice file`, then save and close.
6. Run `git log --oneline -2`. One commit, `Add practice file`, has replaced the four.
7. Try a fixup: `echo "line 5" >> practice.txt`, `git add practice.txt`, `git commit --fixup=HEAD`, then `git rebase -i --autosquash HEAD~2`. Save the list as it is and check `git log --oneline -2` again.
8. Clean up: `git switch main`, then `git branch -D practice-rebase`.

## Common mistakes

- Rewriting commits a teammate has already pulled. Tidy before you share.
- Reading the todo list like `git log`. The oldest commit is at the top.
- Choosing a range that reaches back into commits already on `main`. Count with `git log --oneline` first.
- Running `git rebase --continue` before staging the fixed files with `git add`.
- Panicking mid-rebase. `git rebase --abort` and `git reflog` always give you a way back.

## Key terms

- **Interactive rebase:** `git rebase -i`, which lets you edit a list of commits before Git replays them.
- **Todo list:** the `git-rebase-todo` file with one command per commit, oldest first.
- **Squash:** meld a commit into the one above and combine their messages.
- **Fixup:** meld a commit into the one above and keep only the earlier message.
- **Autosquash:** a rebase option that places fixup commits under their targets automatically.
- **Reflog:** Git's local record of where `HEAD` and branches have pointed, used to recover old commits.
