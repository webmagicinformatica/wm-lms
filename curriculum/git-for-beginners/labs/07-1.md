# Lab: Protect main with a ruleset and test a direct push

**Goal**

You will protect the `main` branch of `my-site` with a ruleset, so every change has to arrive through a pull request. You will let yourself bypass the rules for pull requests only, then watch GitHub reject a direct push from a Codespace.

**Where and cost**

- Most of the work is in the GitHub web UI. The last part is a few commands in a Codespace terminal.
- Time: about 12 minutes.
- Cost: nothing on a free GitHub account, as long as `my-site` is **public**. On the Free plan, rulesets are only enforced on public repositories. The Codespace uses your free monthly Codespaces usage, so stop it when you finish. For current plan limits, check the GitHub plans page and the rulesets documentation.

**Before you start**

- Have your `my-site` repository from the earlier labs, on your personal account, with two-factor authentication turned on.
- Check that `my-site` is public. The repository page shows **Public** next to its name. If it shows **Private**, go to **Settings > General**, scroll to **Danger Zone**, select **Change visibility** and make it public. The sample site contains no secrets.
- GitHub sometimes renames menus. If a name below does not match your screen, look for the closest match and check the GitHub documentation.

## Create a ruleset for main

1. Open `my-site` on github.com and select the **Settings** tab.
2. In the left sidebar, under **Code and automation**, select **Rules > Rulesets**.
3. Select **New ruleset > New branch ruleset**.
4. Fill in the top of the page:
   - **Ruleset Name**: `protect-main`
   - **Enforcement status**: `Active`
5. Under **Target branches**, select **Add target > Include default branch**. The list should now show "Default" as a target. Your default branch is `main`.
6. Under **Rules > Branch rules**, set these checkboxes:
   - **Restrict deletions**: checked. It is usually checked by default.
   - **Require linear history**: checked.
   - **Require a pull request before merging**: checked. In the options that appear, set **Required approvals** to `1`. Leave **Require review from Code Owners** unchecked for now. You will turn it on in the next lab, after the CODEOWNERS file exists.
   - **Block force pushes**: checked. It is usually checked by default.
   - Leave every other rule unchecked.
7. Scroll to the bottom and select **Create**.

You should be back on the Rulesets list, with `protect-main` shown as Active.

**Why one approval when you work alone?** GitHub never lets you approve your own pull request. With one required approval and no other reviewer, you could never merge. The bypass list solves this for solo learners. On a real team, a teammate approves instead. If you have a classmate or a second account, you can invite it under **Settings > Collaborators > Add people** and get real reviews.

## Allow yourself to bypass for pull requests only

1. In **Settings > Rules > Rulesets**, select `protect-main`.
2. Find the **Bypass list** section and select **Add bypass**.
3. Tick **Repository admin**, then select **Add selected**. As the repository owner, you hold the admin role, so this covers you.
4. Next to **Repository admin** in the bypass list, open the menu and choose **For pull requests only**. Do not choose **Always allow**. If you see a third choice, such as an exemption option, do not pick it either.
5. Select **Save changes** at the bottom of the page.

"For pull requests only" lets you merge a pull request that has no approval. It still blocks your direct pushes to `main`, as the next part proves.

## Try to push directly to main

1. Go to [github.com/codespaces](https://github.com/codespaces) and open your existing `my-site` Codespace. If you deleted it, go to the repository page and select **Code > Codespaces > Create codespace on main**.
2. In the terminal, bring `main` up to date:

   ```bash
   git switch main
   git pull
   ```

3. Make a small commit straight on `main` and try to push it:

   ```bash
   echo "<!-- direct push test -->" >> index.html
   git commit -am "Try a direct push to main"
   git push
   ```

4. Read the rejection. Git prints several `remote:` lines that include:
   - the error code `GH013`
   - "Repository rule violations found for refs/heads/main"
   - the broken rule, "Changes must be made through a pull request"
   - a final line saying the push to `main` was rejected and "push declined due to repository rule violations"

   Your bypass does not help here, because it applies to pull requests only.

5. Throw away the test commit so your local `main` matches GitHub again:

   ```bash
   git reset --hard origin/main
   git status
   ```

   `git status` should report that your branch is up to date with `origin/main`.

**Check your work**

You are done when:

- **Settings > Rules > Rulesets** shows `protect-main` as Active, with **Repository admin** on the bypass list for pull requests only.
- Your Codespace terminal showed `GH013` and "push declined due to repository rule violations".
- `git status` on `main` says up to date with `origin/main`.

**Clean up**

Stop the Codespace: go to [github.com/codespaces](https://github.com/codespaces), open the **...** menu next to it and select **Stop codespace**. Keep the `protect-main` ruleset: the next labs and the capstone rely on it.
