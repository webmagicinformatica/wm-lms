# Lab: Create and resolve a merge conflict

**Goal**

You make two branches that start from the same commit and change the same line in different ways. Git cannot choose between the two versions, so the second merge stops with a conflict. You read the conflict markers, resolve them in the editor and finish with a merge commit that has two parents.

**Where and cost**

- **Environment:** the editor and terminal of your `gh900-portfolio` codespace.
- **Time:** about 10 minutes.
- **Cost:** uses a few minutes of your free monthly Codespaces allowance. Stop the codespace when you take a break.

**Before you start**

Continue in your `gh900-portfolio` codespace from **Lab: Create a branch and merge it into main**. Make sure the prompt shows `(main)`.

## Make two competing changes

1. Create the first branch and reword line 3 of `about.md`:

   ```bash
   git switch -c intro-practice
   sed -i 's/for the GH-900 exam\./for the GH-900 exam, with daily practice./' about.md
   cat about.md
   git commit -am "Reword intro: daily practice"
   ```

   `cat` shows line 3 ending in `with daily practice.` The `-a` in `git commit -am` stages and commits changes to files that Git already tracks, in one step.

2. Go back to `main` and create the second branch from the same starting point:

   ```bash
   git switch main
   git switch -c intro-labs
   sed -i 's/for the GH-900 exam\./for the GH-900 exam, one lab at a time./' about.md
   cat about.md
   git commit -am "Reword intro: one lab at a time"
   ```

   UI alternative for steps 1 and 2: after each `git switch -c` command, open `about.md` in the editor, change line 3 by hand, save, and then run the `git commit -am` command.

## Merge both branches

3. Merge both branches into `main`:

   ```bash
   git switch main
   git merge intro-practice
   git merge intro-labs
   ```

   - The first merge is a fast-forward, like the one in the previous lab.
   - The second merge stops. Git prints `CONFLICT (content): Merge conflict in about.md` and then `Automatic merge failed; fix conflicts and then commit the result.`

4. Run `git status`. It says **You have unmerged paths** and lists `about.md` as **both modified**.

## Resolve the conflict

5. Open `about.md` in the editor. The conflict looks like this:

   ```text
   <<<<<<< HEAD
   I am learning Git and GitHub for the GH-900 exam, with daily practice.
   =======
   I am learning Git and GitHub for the GH-900 exam, one lab at a time.
   >>>>>>> intro-labs
   ```

   Between `<<<<<<< HEAD` and `=======` is the version from your current branch, `main`. Between `=======` and `>>>>>>> intro-labs` is the incoming version from the branch you are merging.

6. Above the conflict there are small links: **Accept Current Change**, **Accept Incoming Change**, **Accept Both Changes** and **Compare Changes**. Click **Accept Both Changes**, then edit the two lines into one line:

   `I am learning Git and GitHub for the GH-900 exam, with daily practice, one lab at a time.`

   Make sure no `<<<<<<<`, `=======` or `>>>>>>>` lines remain, then save the file.

   **CLI fallback:** replace the whole file with the resolved version.

   ```bash
   cat > about.md <<'EOF'
   # About me

   I am learning Git and GitHub for the GH-900 exam, with daily practice, one lab at a time.

   Goal: pass GH-900 and use GitHub every day at work.
   EOF
   ```

7. Check that no conflict markers are left. This should print nothing; if it prints lines, go back to step 6.

   ```bash
   grep -nE '^(<<<<<<<|=======|>>>>>>>)' about.md
   ```

8. Mark the conflict as resolved and finish the merge:

   ```bash
   git add about.md
   git commit --no-edit
   ```

   `--no-edit` keeps Git's default message. Git prints something like `[main 9c4e7b2] Merge branch 'intro-labs'`. This is a merge commit with two parents, one from each side of the merge.

9. Look at the graph again with `git log --oneline --graph --all`. Near the top, two lines of the graph join at `Merge branch 'intro-labs'`, because the two intro branches split and then came back together.

**Check your work**

```bash
git log --oneline --merges
```

This prints exactly one line, `Merge branch 'intro-labs'`. `git status` says `nothing to commit, working tree clean`.

**Clean up**

Keep the codespace and all four branches (`main`, `feature/skills`, `intro-practice`, `intro-labs`): the next lab pushes them to GitHub. Until then they exist only in the codespace, so do not delete it. If you take a break, stop it with **Ctrl+Shift+P** (**Cmd+Shift+P** on a Mac) > `Codespaces: Stop Current Codespace`.
