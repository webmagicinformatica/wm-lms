# Find the commit that broke it with git bisect

Your site's page title was correct at the last release. Today it is wrong, and 64 commits have landed since then. You could read every diff one by one. Or you could let Git find the guilty commit in about six checks. That is what `git bisect` does.

## What git bisect is and why it matters

`git bisect` helps you find the **first bad commit**: the commit that introduced a bug. You give it two facts:

- a **good** commit, where things worked (often a release tag)
- a **bad** commit, where things are broken (often your current commit)

Git then searches the history between them for you. You only have to answer one question at each step: is this commit good or bad?

This matters because bugs are often noticed long after they are introduced. Knowing the exact commit tells you who changed what, when and why. You can read its message, look at its diff, and often fix the problem in minutes. You can also revert that one commit, as you saw when we looked at revert and reset.

## How it works: always test the middle

Think of guessing a number between 1 and 100. If you always guess the middle and are told "higher" or "lower", you never need more than seven guesses. Each answer throws away half of what is left.

Bisect does the same with commits:

1. Git checks out the commit in the middle of the good and bad range.
2. You test it in your normal way: open the page, run the build or run a command.
3. You mark it `good` or `bad`.
4. Git discards the half that cannot contain the bug and checks out the middle of what remains.
5. When one commit is left, Git prints its hash with the words **is the first bad commit**, and shows its message and changed files.

With 64 commits, the range goes 64, 32, 16, 8, 4, 2, 1: six checks. Double the history and you add only one more check.

While bisecting, you are in **detached HEAD**. That means HEAD points at a commit, not at a branch. Do not start new work here. When you finish, `git bisect reset` takes you back to the branch you started on.

## The commands

| Command | What it does |
|---|---|
| `git bisect start` | Starts a bisect session |
| `git bisect bad` | Marks the current commit (or a named one) as bad |
| `git bisect good <commit>` | Marks a commit as good |
| `git bisect start <bad> <good>` | Starts and marks both in one command |
| `git bisect skip` | Skips a commit you cannot test, for example one that does not build |
| `git bisect run <command>` | Runs a command on each step and uses its exit code as the answer |
| `git bisect log` | Shows the answers given so far |
| `git bisect reset` | Ends the session and returns you to your original branch |

## Automating it with git bisect run

Testing by hand gets slow. If a command can tell good from bad, `git bisect run` does every step for you. Git reads the command's **exit code**:

| Exit code | Meaning |
|---|---|
| 0 | good |
| 1 to 127, except 125 | bad |
| 125 | skip this commit |
| anything else | stop the bisect session |

Keep the test script **outside the repository**, for example in `/tmp`. When Git checks out old commits, tracked files change. A script outside the repository stays the same for every step.

## Worked example: a broken page title

In `my-site`, the page title was correct at tag `v1.0.0` and is wrong now. Save this one-line test script as `/tmp/check.sh`:

```bash
grep -q "<title>My Site</title>" index.html
```

`grep -q` prints nothing. It exits with 0 when it finds the text (good) and 1 when it does not (bad). That is exactly what bisect needs.

Now run the search:

```bash
git bisect start HEAD v1.0.0
git bisect run sh /tmp/check.sh
git bisect reset
```

The first command marks `HEAD` as bad and `v1.0.0` as good. The second runs the script on each middle commit. Git prints a line for each step and finishes with the hash of the first bad commit and its message. The third returns you to your branch.

The manual version uses the same idea:

```bash
git bisect start
git bisect bad
git bisect good v1.0.0
# test the page, then type one of these, and repeat
git bisect good
git bisect bad
# when Git names the first bad commit
git bisect reset
```

## Why small commits make bisect useful

Bisect finds a **commit**, not a line of code. How helpful that is depends on the commit:

- A small commit that changes three lines, with a clear message, points straight at the cause.
- A 500-line commit called "fixes" leaves you searching by hand again.
- Commits that do not build must be skipped, and the answer becomes less precise.

Small, focused commits that each build and run make bisect fast and exact.

## Try it

You need a terminal with Git, such as a Codespace.

1. Create a throwaway repository with 20 commits, where commit 13 adds a bug:

```bash
mkdir bisect-demo && cd bisect-demo
git init -q
for i in $(seq 1 20); do echo "line $i" >> app.txt; if [ "$i" -eq 13 ]; then echo "BUG" >> app.txt; fi; git add app.txt; git commit -q -m "Add line $i"; done
git log --oneline | head -n 3
```

You should see "Add line 20" at the top.

2. Start a manual session. `HEAD~19` is the first commit, which has no bug:

```bash
git bisect start
git bisect bad
git bisect good HEAD~19
```

Git checks out a middle commit and says roughly how many steps are left.

3. Run `grep BUG app.txt`. If it prints `BUG`, type `git bisect bad`. If it prints nothing, type `git bisect good`. Repeat until Git reports that "Add line 13" is the first bad commit.

4. Run `git bisect reset`, then repeat the search with a command:

```bash
git bisect start HEAD HEAD~19
git bisect run sh -c 'if grep -q BUG app.txt; then exit 1; fi'
git bisect reset
```

Git runs all the steps itself and names the same commit.

5. Clean up:

```bash
cd ..
rm -rf bisect-demo
```

## Common mistakes

- Forgetting `git bisect reset`, then starting new work in detached HEAD.
- Marking a commit wrongly. One wrong answer sends the search into the wrong half. Check `git bisect log` if the result looks odd.
- Keeping the test script inside the repository, where checking out old commits can change or remove it.
- Writing a script whose exit codes are reversed, so good commits are reported as bad.
- Choosing a "good" commit that already had the bug. Test it first.

## Key terms

- **Bisect**: a binary search through history to find the commit that introduced a change.
- **Good commit**: a commit where the behaviour you are testing is correct.
- **Bad commit**: a commit where the behaviour is broken.
- **First bad commit**: the earliest bad commit in the range; the one bisect reports.
- **Exit code**: the number a command returns when it finishes; 0 usually means success.
- **Detached HEAD**: HEAD points directly at a commit instead of a branch.
