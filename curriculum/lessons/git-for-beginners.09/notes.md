# Resolving conflicts in VS Code and on GitHub

You merge a branch, and Git stops with `Automatic merge failed; fix conflicts and then commit the result.` One file now holds two versions of the same lines. Nothing is broken and nothing is lost. Git needs you to decide what the file should say.

You can make that decision in three places: the terminal, the VS Code merge editor, or the browser on GitHub. All three work on the same thing, the conflict markers in the file. Once you can read the markers, every tool makes sense.

## Reading conflict markers

When two branches change the same lines, Git writes both versions into the file and fences them with markers. Here, `main` changed a heading to mention the city, and `feature/new-heading` changed the same heading to a slogan:

```html
<<<<<<< HEAD
<h1>Our bakery in Pune</h1>
=======
<h1>Fresh bread every day</h1>
>>>>>>> feature/new-heading
```

- `<<<<<<< HEAD` starts **your side**. HEAD is the branch you are on, the one you are merging into.
- `=======` divides the two sides.
- `>>>>>>> feature/new-heading` ends the **incoming side**, the branch you are merging in.

Your job is to leave the file the way it should be and delete every marker line. A marker left behind is a bug. In an HTML file it shows up on the page.

While a conflict is open, `git status` lists the file under **Unmerged paths** as `both modified`, so you always know what is left.

## Resolving in the terminal

The terminal works for any conflict:

```bash
git merge feature/new-heading
# open index.html, keep the heading you want, delete the markers
git grep -n '<<<<<<<'
git add index.html
git commit --no-edit
```

- `git grep` searches tracked files for a leftover marker. No output means none are left.
- `git add` tells Git the file is resolved.
- `git commit --no-edit` records the merge commit with the message Git prepared, such as `Merge branch 'feature/new-heading'`.

## Backing out with git merge --abort

Before you edit anything, know your exit. `git merge --abort` puts the branch back as it was before the merge started. Use it when the conflict is bigger than you expected, or when you want to talk to a teammate first.

Abort works best when you started the merge with a clean working tree. If you had uncommitted changes, Git may not be able to bring them back exactly, so commit or stash your work before you merge.

## Resolving in VS Code

Open the conflicted file in VS Code. The conflict is coloured, and small links appear above it:

- **Accept Current Change**: keep your side (HEAD).
- **Accept Incoming Change**: keep the branch you are merging in.
- **Accept Both Changes**: keep both lines, one after the other.
- **Compare Changes**: view the two sides as a diff.

VS Code removes the markers for you. Accept Both is often a starting point: you then edit the result by hand so it reads correctly.

For bigger conflicts, choose **Resolve in Merge Editor**. It shows the incoming and current versions side by side, with the result underneath. You accept changes from either side, or both, and edit the result directly. When the result looks right, select **Complete Merge**. That stages the file, and you commit from the Source Control view or with `git commit` in the terminal.

## Resolving on GitHub

When a pull request's branch conflicts with its base branch, GitHub tells you the branch has conflicts that must be resolved. For simple conflicts you can fix it in the browser:

1. Select **Resolve conflicts**. A web editor opens showing the same markers.
2. Edit the file and delete the markers.
3. Select **Mark as resolved** for each file.
4. Select **Commit merge**.

GitHub merges the base branch into your pull request branch, and the conflict warning clears. The web editor only handles simple line conflicts in text files. If the **Resolve conflicts** button is not available, the conflict is too complex for the browser: resolve it locally and push.

## Which tool to use

| | Terminal or VS Code (local) | GitHub web editor |
|---|---|---|
| Conflicts it handles | Any kind | Simple line conflicts in text files |
| Checking your result | Open the page or run tests before you commit | The merge is committed straight from the browser |
| Editor | Three-pane merge editor or any editor | One plain text editor |

The web editor is a quick fix for a one-line clash. For anything larger, the local merge editor is the calmer choice.

## Preventing conflicts

The best conflict is one that never happens.

- **Keep branches small.** Fewer changed lines means fewer collisions.
- **Merge them soon.** A branch merged within a day or two gives `main` less time to drift away from you.
- **Bring the latest main into long branches often**, so you meet conflicts while they are still small.
- **Agree on formatting** as a team, so one person's editor does not rewrite every line another person touches.

## Try it

You need Git with `user.name` and `user.email` set, and VS Code (a Codespace has both).

1. Create a practice repository and a conflict:

```bash
mkdir conflict-demo && cd conflict-demo
git init -b main
echo "<h1>Our bakery</h1>" > index.html
git add index.html
git commit -m "Add heading"
git switch -c feature/new-heading
echo "<h1>Fresh bread every day</h1>" > index.html
git commit -am "Change heading on feature branch"
git switch main
echo "<h1>Our bakery in Pune</h1>" > index.html
git commit -am "Change heading on main"
git merge feature/new-heading
```

The last command reports a content conflict in `index.html` and says the automatic merge failed.

2. Run `git status`. You see `index.html` under Unmerged paths as `both modified`.
3. Run `git merge --abort`, then `git status` again. The working tree is clean.
4. Run `git merge feature/new-heading` again, then `code index.html`.
5. Select **Accept Both Changes**, then edit the result into one heading, for example `<h1>Fresh bread every day in Pune</h1>`. Save.
6. Run `git grep -n '<<<<<<<'`. It prints nothing.
7. Run `git add index.html` and `git commit --no-edit`, then `git log --oneline --graph`. You see the merge commit joining both branches.
8. Clean up: `cd .. && rm -rf conflict-demo`.

## Common mistakes

- **Leaving a marker in the file.** Search with `git grep` before you commit.
- **Mixing up current and incoming.** Current is HEAD, the branch you are on. Incoming is the branch you are merging in.
- **Clicking Accept Both and moving on.** Two headings or two copies of a function is rarely what you want. Read the result.
- **Merging with uncommitted changes.** Then `git merge --abort` may not restore them exactly. Commit or stash first.
- **Forcing a complex conflict through the browser.** If the button is not available, resolve locally.

## Key terms

- **Conflict markers**: the `<<<<<<<`, `=======` and `>>>>>>>` lines Git writes around the two versions.
- **Current change**: your side, from HEAD.
- **Incoming change**: the side from the branch being merged in.
- **Merge editor**: the VS Code view with incoming, current and result panes.
- **`git merge --abort`**: stops a merge and returns to the state before it started.
- **Unmerged paths**: the `git status` list of files that still have conflicts.
