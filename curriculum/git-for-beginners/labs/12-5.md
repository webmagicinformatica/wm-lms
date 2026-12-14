# Capstone lab, part 5: Release v2.0.0 and tick the checklist

**Goal**

You will tag and release v2.0.0, confirm that the live GitHub Pages site and the tag both match the merged `main`, and tick every item of the capstone checklist with evidence.

**Where and cost**

- **Environment:** your `my-site` Codespace and the GitHub web UI.
- **Time:** about 15 minutes.
- **Cost:** free. Stop and delete your Codespaces at the end.

**Before you start**

Continue in your `my-site` Codespace from **Capstone lab, part 4: Merge the footer and resolve the planned conflict**. Have your evidence note and the checklist issue number.

## Tag and release v2.0.0

1. In the Codespace, update `main` and check the history:

   ```bash
   git switch main
   git pull
   git log --oneline --graph -5
   ```

   You see a straight line of commits. The newest three are your squash merges, each ending with its PR number.
2. Create and push an annotated tag:

   ```bash
   git tag -a v2.0.0 -m "Version 2.0.0: Projects page, FAQ page and footer version"
   git push origin v2.0.0
   ```

   The output ends with `* [new tag]  v2.0.0 -> v2.0.0`.
3. On github.com, on the repository's **Code** tab, select **Releases** in the right sidebar, then **Draft a new release**.
4. Fill in the release:
   - **Choose a tag:** select `v2.0.0`.
   - **Release title:** `v2.0.0`
   - Select **Generate release notes**. GitHub lists the three merged pull requests.
   - Leave **Set as a pre-release** unticked, and keep **Set as the latest release** ticked.
5. Select **Publish release**.

**CLI fallback:** `gh release create v2.0.0 --title "v2.0.0" --generate-notes` prints the release URL.

## Confirm the live site matches main

1. Select the **Actions** tab. Find the newest **pages build and deployment** run and wait for its green tick. Its commit should be your last squash merge.
2. Open `https://<your-username>.github.io/my-site/`. Refresh with the cache cleared if you see the old page (Ctrl+Shift+R, or Cmd+Shift+R on macOS).
3. Check three things: the footer shows **Version 2.0.0**, the **Projects** link opens the Projects page, and the **FAQ** link opens the FAQ page.
4. In the Codespace, confirm that the tag points at the tip of `main`:

   ```bash
   git fetch origin --tags
   git rev-parse origin/main
   git rev-parse 'v2.0.0^{commit}'
   ```

   Both commands print the same hash.

## Tick the checklist with evidence

1. Open the `Capstone v2.0.0 checklist` issue.
2. Add a comment with your evidence, grouped by item number:
   - **PR links:** one for each feature.
   - **Run links:** the passing site check on each PR.
   - **Interactive rebase:** the before and after `git log` output in a code block.
   - **Reviews:** for each PR, a note saying "reviewed by @classmate-username" or "merged with PR-only bypass, check passed first".
   - **Release:** the release URL and the output of the `rev-parse` commands.
   - **Pages:** a screenshot of the live footer. Drag the image into the comment box.
3. Select **Comment**.
4. Tick each checkbox in the issue description. Task list boxes can be ticked directly on the page.
5. Close the issue with **Close issue**.

**Check your work**

You are done with the capstone when all of these are true:

- All 12 checklist items are ticked, and each has evidence in the issue: a PR link, a run link, a log or a screenshot.
- The release page shows **v2.0.0** with generated notes listing the three pull requests.
- `git rev-parse origin/main` and `git rev-parse 'v2.0.0^{commit}'` print the same hash.
- The live Pages site shows Version 2.0.0, with working Projects and FAQ links, built from that same commit.

**Clean up**

1. Go to github.com/codespaces. For your `my-site` Codespace, open the **...** menu and select **Stop codespace**, then open the menu again and select **Delete**. Do the same for any other Codespaces you no longer need.
2. Keep the `my-site` repository, its ruleset, the release and the Pages site. Together they make a portfolio project you can link from your CV or profile README.
3. Optional: if you added a classmate as a collaborator only for the capstone, remove them under **Settings > Collaborators**, and remove their username from `CODEOWNERS` through a pull request.
