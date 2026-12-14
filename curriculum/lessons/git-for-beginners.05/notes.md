# Reading history: log, show and blame

The main heading on your site changed last week, and nobody on the team remembers why. Was it a fix, a mistake, or a customer request? You don't need to guess. Every commit stores a snapshot, an author, a date and a message, so the answer is already in your repository. Three commands read it.

## Three questions, three commands

| Question | Command |
|---|---|
| What happened, and in what order? | `git log` |
| What exactly did this one commit change? | `git show <commit>` |
| Which commit last changed each line of this file? | `git blame <file>` |

## Reading and filtering git log

`git log` lists commits newest first, each with its hash, author, date and message. When the list is longer than your screen, Git shows it one page at a time in a *pager*. Use the arrow keys or Space to scroll, and press `q` to get back to your prompt.

The most useful overview is:

```bash
git log --oneline --graph --all
```

- `--oneline` prints one short line per commit: the short hash and the subject line.
- `--graph` draws branches and merges as lines on the left.
- `--all` includes every branch and tag, not just the branch you are on.

You can then narrow the list:

```bash
git log --author="Asha"                      # author name or email contains Asha
git log --since="2 weeks ago" --until="yesterday"
git log --oneline -- index.html              # only commits that touched this file
git log --oneline --follow -- about.html     # keep following the file across renames
git log -S "free delivery" --oneline         # commits that added or removed this text
git log -p -3                                # the last 3 commits with their diffs
```

A few details matter:

- `--author` matches part of the author's name or email, so `"Asha"` is enough.
- The two dashes `--` tell Git that what follows is a path, not a branch name. Use them whenever a file name could be confused with a branch.
- `-S` (often called the *pickaxe*) searches the whole history for commits where that exact text was added or removed. It finds text that no longer exists in any file.
- You can combine filters: `git log --author="Asha" --since="2 weeks ago" -- index.html`.

## Naming commits: hashes and HEAD

Each commit has an ID called a *hash*. In a default repository the full hash is 40 hexadecimal characters, worked out from the commit's contents. You rarely type all of it: a *short hash*, usually the first seven characters or a few more, works as long as no other commit starts the same way. `git log --oneline` prints short hashes for you.

You can also count back from where you are:

| You type | It means |
|---|---|
| `3f2a9c1` | the commit whose hash starts with these characters |
| `HEAD` | your current commit |
| `HEAD~1` or `HEAD^` | its parent, one commit back |
| `HEAD~2` | two commits back, following first parents |
| `HEAD^2` | the second parent of a merge commit |

On a normal commit, `HEAD^` and `HEAD~1` are the same. They only differ on merge commits, which have two parents.

## git show: one commit in detail

```bash
git show HEAD                 # message, author, date and full diff
git show HEAD~1 --stat        # just the list of files changed
git show HEAD~2:index.html    # the whole file as it was in that commit
```

In the diff, lines starting with `-` were removed and lines starting with `+` were added. The commit message, if it was written well, tells you why.

## git blame: who last changed each line

```bash
git blame index.html          # every line with its last commit
git blame -L 5,8 index.html   # only lines 5 to 8
git blame -w index.html       # ignore whitespace-only changes
```

Each output line starts with a short hash, then the author, the date and time, and the line number, followed by the line itself.

Two limits to keep in mind:

- Blame only shows lines that exist in the file now. For deleted text, use `git log -S`.
- Blame names the *last* commit that touched a line. If that commit only reformatted code, look one step further back with `git blame <hash>^ -- index.html`, which shows the blame as it was just before that commit.

## History on GitHub

GitHub shows the same history in the browser:

- The commits link on the repository page lists every commit on the selected branch. Click a commit to see its full diff.
- On a file's page, the **History** button lists only the commits that touched that file.
- Choose **Blame** next to **Code** on a file's page. Each block of lines shows the commit and author that last changed it. An icon next to each block lets you view the blame from before that change.

Button names and positions can move; see the GitHub documentation on viewing a file's history and blame if you can't find them.

## Worked example

The heading on line 5 of `index.html` in `my-site` changed. You want to know who changed it and why.

```bash
git blame -L 5,5 index.html
```

The output shows one line, starting with a short hash such as `3f2a9c1e` (illustrative), then the author and date. Copy the hash:

```bash
git show 3f2a9c1
```

Now you see the commit message, which should explain the reason, and the exact `-` and `+` lines. To see where that commit sits among other changes to the file, run `git log --oneline -- index.html`.

## Try it

1. Open your `my-site` repository in a Codespace, or any repository with a few commits.
2. Run `git log --oneline --graph --all` and find your most recent commit.
3. Run `git log --oneline -- index.html` to list only the commits that touched that file.
4. Pick a word that appears on your page and run `git log -S "<your word>" --oneline`.
5. Run `git blame index.html`, copy one short hash and run `git show <that hash>`.
6. Run `git show HEAD~1 --stat`, then `git show HEAD^ --stat`, and confirm they show the same commit.
7. On github.com, open `index.html` in your repository and choose **Blame**.
8. Clean up: you only read history, so nothing was created. Stop the Codespace at github.com/codespaces.

## Common mistakes

- Leaving out `--` before a path that has the same name as a branch, so Git reads it as a branch.
- Expecting `git blame` to show deleted lines. Blame only knows the file as it is now; use `git log -S`.
- Stopping at the first commit blame shows when it was only a formatting change. Look at the blame before that commit.
- Treating `-S` as a pattern search. It looks for the exact text; use `-G` when you need a regular expression.
- Typing a hash so short that more than one commit starts with it. Git refuses and asks for more characters.

## Key terms

- **Hash**: the unique ID of a commit, worked out from its contents.
- **Short hash**: the first few characters of a hash, enough to identify a commit in your repository.
- **HEAD**: a pointer to your current commit.
- **Parent**: the commit that came directly before another one.
- **Pager**: the scrolling view Git uses for long output; `q` quits it.
- **Pickaxe (`-S`)**: the `git log` option that finds commits adding or removing a piece of text.
- **Blame**: a view that labels each line of a file with the commit that last changed it.
