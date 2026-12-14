# Lab: Walk from a commit to a file's stored contents

**Goal**

You will use `git cat-file` to walk from `HEAD` to its commit object, to the tree, and down to the blob that holds the contents of `index.html`, and see how refs point at commits.

**Where and cost**

- **Where:** a GitHub Codespace on your `my-site` repository, plus the GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** free within the free monthly Codespaces usage, as long as you stop the Codespace at the end. The free hours and storage change over time, so check the current GitHub Codespaces documentation.

**Before you start**

- You have the `my-site` repository from earlier labs, with several commits on `main`, and `index.html` in the root of the repository.

## Open your Codespace and check your starting point

1. Go to github.com, open `my-site`, click the green **Code** button, then the **Codespaces** tab. Click your Codespace's name to open it, or click **Create codespace on main**.
2. Wait for VS Code to load. If no terminal is open, use the menu **View > Terminal**.
3. In the terminal, run:

   ```bash
   git switch main
   git pull
   git status
   ```

   You should see `On branch main`, `Your branch is up to date with 'origin/main'` and `nothing to commit, working tree clean`.
   - If `git status` lists changes, commit them or run `git stash push -m "before internals lab"`.
   - If it says your branch is ahead of `origin/main`, run `git push` first. A later lab in this section needs `main` to match GitHub.
4. Count your commits with `git log --oneline | wc -l`. You need at least 3. If you have fewer, make small commits until you do.

## Walk from HEAD to a file's contents

1. Ask Git what kind of object `HEAD` points to:

   ```bash
   git cat-file -t HEAD
   ```

   The output is one word: `commit`.
2. Print the commit object:

   ```bash
   git cat-file -p HEAD
   ```

   You should see a `tree` line with a 40-character hash, one or more `parent` lines, then `author`, `committer`, a blank line and the commit message. A commit stores a pointer to one tree, plus metadata. It does not store a list of changes.
3. Copy the hash on the `tree` line, then print that tree. Replace `<tree-hash>` with the hash you copied:

   ```bash
   git cat-file -p <tree-hash>
   ```

   Each line shows a mode, a type (`blob` or `tree`), a hash and a name. Find the line that ends in `index.html`. It looks like `100644 blob <hash>    index.html`. A tree is a folder listing. Subfolders such as `images` appear as `tree` lines.

   The shortcut `git cat-file -p HEAD^{tree}` prints the same tree without copying the hash.
4. Copy the hash on the `index.html` line and inspect that blob. Replace `<blob-hash>`:

   ```bash
   git cat-file -t <blob-hash>
   git cat-file -p <blob-hash> | head -n 10
   ```

   The first command prints `blob`. The second prints the first ten lines of your HTML. A blob holds only the file's contents. The name lives in the tree.
5. Confirm the hash another way with `git rev-parse HEAD:index.html`. The hash printed should match `<blob-hash>` exactly.
6. Look at the refs that start the walk:

   ```bash
   cat .git/HEAD
   git rev-parse main
   ```

   The first command prints `ref: refs/heads/main`, so HEAD points to a branch name. The second prints the commit hash that `main` holds. That hash could live in a small file at `.git/refs/heads/main`. In a fresh clone, it often lives in `.git/packed-refs` instead. Run `cat .git/packed-refs` to see it there.
7. **UI check:** in the browser tab for your repository on github.com, look at the latest commit line above the file list. The short hash shown there is the start of the hash from `git rev-parse main`.

**Check your work**

You are done when `git cat-file -t $(git rev-parse HEAD:index.html)` prints `blob`, and `git cat-file -p HEAD^{tree}` lists `index.html` with that same hash.

**Clean up**

Nothing was changed. Stop the Codespace at github.com/codespaces (**...** menu, **Stop codespace**) if you are taking a break. Keep the Codespace: the next lab continues in it.
