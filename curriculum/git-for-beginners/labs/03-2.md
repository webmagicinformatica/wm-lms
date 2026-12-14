# Lab: Create a merge conflict and resolve it in VS Code

**Goal**

You will make two branches that change the same heading, merge both into `main`, and resolve the conflict in the VS Code merge editor. You finish with a merge commit that has two parents.

**Where and cost**

- **Where:** your `my-site` Codespace, in the browser.
- **Time:** about 13 minutes.
- **Cost:** free, within the Codespaces free monthly usage. Stop the Codespace when you finish.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Create a feature branch and fast-forward it into main**. Open it from `https://github.com/codespaces`, open a terminal and run `git switch main` and `git status`. You should see `nothing to commit, working tree clean`.

## Two branches that change the same line

1. Create the first branch from `main`:

   ```bash
   git switch -c feature/welcome-heading
   ```
2. Open `index.html`. On the first `<h1>` line, replace the text between `<h1>` (keep any attributes inside it) and `</h1>` with `Welcome to my site`. Save the file.

   *Terminal fallback.* This works when the heading is on a single line, and it removes any attributes from the `<h1>` tag:

   ```bash
   sed -i '0,/<h1[^>]*>.*<\/h1>/s//<h1>Welcome to my site<\/h1>/' index.html
   git diff
   ```

   `git diff` should show one line removed (the old heading) and one line added (the new heading).
3. Commit:

   ```bash
   git commit -am "Change heading to Welcome to my site"
   ```
4. Go back to `main` and create the second branch from the same starting point:

   ```bash
   git switch main
   git switch -c feature/hello-heading
   ```

   When you switch, the editor reloads `index.html` and the heading goes back to its old text. Each branch has its own version of the file.
5. Change the same `<h1>` line, this time to `Hello from my site`, and save.

   *Terminal fallback:*

   ```bash
   sed -i '0,/<h1[^>]*>.*<\/h1>/s//<h1>Hello from my site<\/h1>/' index.html
   ```
6. Commit:

   ```bash
   git commit -am "Change heading to Hello from my site"
   ```
7. Run `git log --oneline --graph --all -5`. The two heading branches split from the same commit. Each has one commit that `main` does not have.

## Merge both and resolve the conflict

1. Merge the first branch:

   ```bash
   git switch main
   git merge feature/welcome-heading
   ```

   This prints `Fast-forward`, because `main` had not moved since the branch was created.
2. Merge the second branch:

   ```bash
   git merge feature/hello-heading
   ```

   This time `main` has moved, so Git needs a three-way merge. Both sides changed the same line, so you see:

   ```text
   Auto-merging index.html
   CONFLICT (content): Merge conflict in index.html
   Automatic merge failed; fix conflicts and then commit the result.
   ```
3. Run `git status`. You see `You have unmerged paths` and, under **Unmerged paths**, `both modified:   index.html`. Git also tells you that `git merge --abort` would cancel the merge and return to where you were. That is your safe way out.
4. Open `index.html`. Around the heading you see the conflict markers:

   ```text
   <<<<<<< HEAD
       <h1>Welcome to my site</h1>
   =======
       <h1>Hello from my site</h1>
   >>>>>>> feature/hello-heading
   ```

   The part above `=======` is the version on `main`, where HEAD points. The part below is the incoming version from `feature/hello-heading`.
5. Click the **Resolve in Merge Editor** button at the bottom right of the editor. The merge editor shows three panes: **Incoming** (the branch you are merging in), **Current** (`main`) and **Result** at the bottom.
6. Suppose the team chose the incoming heading. In the **Incoming** pane, click **Accept Incoming** above the conflicting line. The **Result** pane now shows `<h1>Hello from my site</h1>` with no markers.
7. Click **Complete Merge** at the bottom right of the Result pane.
8. Open the **Source Control** view: `index.html` should now be under **Staged Changes**, not under **Merge Changes**. If it is still under **Merge Changes**, hover over it and click **+**.

   *Terminal fallback (instead of the merge editor):* edit `index.html` by hand so that only the line `<h1>Hello from my site</h1>` remains, delete the three marker lines and the line you don't want, save, and run `git add index.html`.
9. Make sure no conflict markers are left, then finish the merge:

   ```bash
   git grep '<<<<<<<'
   git commit --no-edit
   ```

   `git grep` should print nothing. `git commit --no-edit` keeps Git's default message and prints a line like `[main 9f1c2ab] Merge branch 'feature/hello-heading'`.
10. Read the graph with `git log --oneline --graph -6`. You should see a shape like this; your hashes will be different:

    ```text
    *   9f1c2ab (HEAD -> main) Merge branch 'feature/hello-heading'
    |\
    | * 4d5e6f7 (feature/hello-heading) Change heading to Hello from my site
    * | 1a2b3c4 (feature/welcome-heading) Change heading to Welcome to my site
    |/
    * 7e8f9a0 (feature/contact-page) Add contact email
    * 3b4c5d6 Add contact page
    ```
11. Confirm that the merge commit has two parents:

    ```bash
    git log -1 --format='%P'
    ```

    This prints two full hashes separated by a space. A normal commit has one parent. A merge commit has two.

**Check your work**

You are done when:

- The graph shows one merge commit, `Merge branch 'feature/hello-heading'`, with two lines joining into it.
- `git reflog | grep -i merge` includes `commit (merge): Merge branch 'feature/hello-heading'`.
- `git grep '<<<<<<<'` prints nothing.

**Clean up**

Stop the Codespace from `https://github.com/codespaces` (**...** menu, **Stop codespace**) or with `Codespaces: Stop Current Codespace` from the Command Palette.

Keep the Codespace and all three feature branches: the next lab tidies them up.
