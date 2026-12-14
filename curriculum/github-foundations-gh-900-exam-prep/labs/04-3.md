# Lab: Watch, star and publish release v0.1.0

**Goal**

You choose which notifications you get from your repository, bookmark another project with a star and a star list, and publish your first release, `v0.1.0`, with generated notes. You will see the difference between watching and starring, and between a tag and a release.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** nothing. No GitHub Actions workflows run, so no minutes are used.

**Before you start**

Continue in `gh900-portfolio` from **Lab: Add a contributing guide and an issue template**. Replace `your-username` with your GitHub username.

## Choose what you are notified about

1. Open `https://github.com/your-username/gh900-portfolio`. At the top right, open the watch drop-down. You own the repository, so you are already watching it and the button may read **Unwatch**.
2. Select **Custom**. Select **Issues** and **Releases**, clear any others, and select **Apply**. You now get notifications for issues and releases here, and also for anything you take part in or are @mentioned in.

## Star a project and add it to a list

3. Open `https://github.com/octocat/Spoon-Knife`, a public practice repository from GitHub. Select **Star**. The button changes to **Starred**.
4. Select the small arrow next to **Starred**. Under **Lists**, select **Create list**:
   - **Name:** `GH-900 study`
   - **Description:** `Projects I use while preparing for GH-900`

   Select **Create**, then make sure the checkbox next to **GH-900 study** is selected.
5. Open `https://github.com/your-username?tab=stars`. Your new list appears with Spoon-Knife in it.

Watching controls your notifications. Starring is a public bookmark and a sign of appreciation. Starring does not send you notifications.

## Publish release v0.1.0

6. Return to `gh900-portfolio`. In the right-hand column, under **Releases**, select **Create a new release**. If you only see a **Releases** heading, select it and then **Draft a new release**.
7. Open **Choose a tag**, type `v0.1.0` and select **Create new tag: v0.1.0 on publish**. Leave **Target** set to `main`.
8. In **Release title**, type `v0.1.0`.
9. Select **Generate release notes**. Because no pull requests have been merged yet, the notes are short: mostly a **Full Changelog** link to the commits.
10. Leave **Set as a pre-release** cleared and **Set as the latest release** selected. Select **Publish release**.
11. The release page shows the tag `v0.1.0` and two source code archives (zip and tar.gz) that GitHub created. Select the **Tags** tab on the Releases page: the tag exists as well.

A tag is a Git name for one commit. A release is a GitHub page built on a tag, with notes and downloadable files.

Optional CLI fallback:

```bash
gh release create v0.1.0 --repo your-username/gh900-portfolio \
  --target main --title "v0.1.0" --generate-notes
```

The command prints the URL of the new release.

**Check your work**

- The **Releases** page of `gh900-portfolio` lists **v0.1.0**, and the same release appears in the right-hand column of the **Code** tab.
- The watch button shows **Custom**.
- `https://github.com/your-username?tab=stars` shows the **GH-900 study** list containing Spoon-Knife.
- **Insights > Community standards** still shows **README**, **License**, **Contributing** and **Issue templates** as done.

**Clean up**

Nothing to delete. Keep `gh900-portfolio` with its files, template setting and release, because later labs build on it. You can also keep the star, the list and your watch settings.
