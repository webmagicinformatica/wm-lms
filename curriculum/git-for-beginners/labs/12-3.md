# Capstone lab, part 3: Tidy the Projects branch and merge its pull request

**Goal**

You will squash the Projects branch's four messy commits into two clear ones with interactive rebase, saving before and after logs as evidence. Then you will take it through a pull request that closes its issue, passes the required site check, gets a review (or uses the bypass) and is squash-merged.

**Where and cost**

- **Environment:** your `my-site` Codespace and the GitHub web UI.
- **Time:** about 15 minutes.
- **Cost:** free within the free monthly Codespaces usage.

**Before you start**

Continue in your `my-site` Codespace from **Capstone lab, part 2: Build the three feature branches**. Keep a note open for evidence: logs and links.

## Tidy the Projects branch with interactive rebase

1. Switch to the branch and save the "before" log:

   ```bash
   git switch feature/projects-page
   git log --oneline main..HEAD
   ```

   You see four commits: `link projects page from nav`, `fix typo`, `wip` and `add projects page`. Your hashes will be different. Copy this output into your note.
2. Start the rebase onto `main` with `git rebase -i main`. VS Code opens the todo list, oldest commit first.
3. Change the first word on each line so the list looks like this. Keep your own hashes:

   ```text
   reword 1a2b3c4 add projects page
   fixup 5d6e7f8 wip
   fixup 9a0b1c2 fix typo
   reword 3d4e5f6 link projects page from nav
   ```

   Save the file and close its tab.
4. Git opens the first message. Replace it with `Add a Projects page`, then save and close the tab. When the second message opens, replace it with `Link the Projects page from the navigation`, then save and close.
5. Run `git log --oneline main..HEAD` again. You now see two commits with clear messages. Copy this output next to your "before" output.
6. Push the branch with `git push -u origin feature/projects-page`. If you had pushed this branch before the rebase, use `git push --force-with-lease` instead. Force pushes are blocked only on `main`, not on feature branches.

## Open, check, review and merge the pull request

You use these same steps for the other two branches in the next part.

**Open the pull request**

1. On the repository page, select **Pull requests > New pull request**.
2. Set **base:** `main` and **compare:** `feature/projects-page`, then select **Create pull request**.
3. Fill in:
   - **Title:** the issue title, `Add a Projects page`.
   - **Description:** a one-line summary, then `Closes #P` with the real issue number. If your PR template has other headings, fill them in briefly.
4. Select **Create pull request**. In the right sidebar, **Development** now shows the linked issue.

**Wait for the required check**

1. Scroll down to the merge box. The site check shows as running, then passing.
2. Select **Details** next to the check. Copy the run's URL from the address bar into your note: this is your run link evidence.
3. If the check fails, read the failing line in the log. Fix the problem on the branch in your Codespace, commit and push. The check runs again on its own.

**Get the review**

- **With a reviewer:** in the sidebar, select **Reviewers** and add your classmate or second account. They open **Files changed**, select **Review changes > Approve**, then **Submit review**. The merge box shows that the code owner review is done.
- **Alone:** the merge box says that a review is required. Do not use the bypass until the site check has passed.

Note in your evidence which option you used for this pull request.

**Squash and merge**

1. In the merge box, open the arrow next to the merge button and select **Squash and merge**.
2. If you are using the bypass, tick **Merge without waiting for requirements to be met (bypass rules)**.
3. Edit the commit title so it is clear and imperative, for example `Add a Projects page (#21)`. Select **Confirm squash and merge**.
4. Select **Delete branch**.
5. Open the linked issue and confirm it now shows **Closed**. On your project board, the card moves to **Done** if the built-in "Item closed" workflow is on. Otherwise, drag it there yourself.

**Check your work**

You are done when issue `#P` is **Closed** by the merged pull request, `main` on github.com has a new `Add a Projects page (#...)` commit, and your note holds the before and after logs, the PR link and the run link.

**Clean up**

Nothing to remove. Keep the Codespace, the footer and FAQ branches and your evidence note: the next part merges the other two features.
