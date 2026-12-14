# Lab: Turn on secret scanning, push protection and Dependabot

**Goal**

You will confirm that secret scanning and push protection are on for `my-site`, turn on Dependabot alerts and security updates, and add a `dependabot.yml` so Dependabot opens its first version-update pull request.

**Where and cost**

- **Where:** the GitHub web UI. A Codespace fallback is given for one part.
- **Time:** about 13 minutes, plus a few minutes of waiting for Dependabot.
- **Cost:** nothing on a free account with a public `my-site`. If you use the Codespace fallback, stop the Codespace when you finish.

**Before you start**

- Continue in `my-site` from **Lab: Require code owner review with CODEOWNERS**. The `protect-main` ruleset is Active and you are on its bypass list for pull requests only.
- The security settings page has been called "Code security" and "Code security and analysis" in the past, and is now **Advanced Security**. If a name does not match your screen, look for the closest match.

## Confirm secret scanning and push protection

1. Go to **Settings > Advanced Security** in `my-site`.
2. Find the secret scanning section. Depending on the current layout, it is labelled **Secret scanning** or **Secret Protection**.
   - On public repositories, secret scanning alerts are turned on automatically. If you see an **Enable** button, select it.
   - Next to **Push protection**, select **Enable** if it is not already on.
3. Optionally, check your personal setting as well. Select your profile picture, then **Settings > Code security**, and confirm that push protection for yourself is turned on.

Do not test push protection with a real secret. If you ever paste a real key into a commit, rotate the key first and clean the history afterwards, as the secret scanning lesson explains.

## Turn on Dependabot and add dependabot.yml

1. On the same **Settings > Advanced Security** page, find **Dependency graph**. On public repositories it is turned on automatically. If you see an **Enable** button, select it.
2. Next to **Dependabot alerts**, select **Enable**. Next to **Dependabot security updates**, select **Enable**.

Dependabot needs a dependency to watch. You will add a small `package.json` with a deliberately old version of the code formatter Prettier, together with the version-updates configuration, in one pull request.

3. On the **Code** tab, select **Add file > Create new file**.
   - File name: `package.json`. If the file already exists, open it and edit it instead. Add `"prettier": "2.8.8"` under `devDependencies` and keep the rest of the file.
   - Content:

     ```json
     {
       "name": "my-site",
       "version": "1.0.0",
       "private": true,
       "description": "Course sample website",
       "devDependencies": {
         "prettier": "2.8.8"
       }
     }
     ```

   - Select **Commit changes...**, choose **Create a new branch for this commit and start a pull request**, name the branch `add-dependabot` and select **Propose changes**. Do not create the pull request yet.
4. Go back to the **Code** tab and use the branch menu to switch to `add-dependabot`.
5. Select **Add file > Create new file**:
   - File name: `.github/dependabot.yml`
   - Content:

     ```yaml
     version: 2
     updates:
       - package-ecosystem: "npm"
         directory: "/"
         schedule:
           interval: "weekly"
     ```

   - Select **Commit changes...**, choose **Commit directly to the `add-dependabot` branch** and confirm.
6. Select **Pull requests > New pull request**. Set **base** to `main` and **compare** to `add-dependabot`, then select **Create pull request** twice.
7. Merge it with your bypass: tick the bypass checkbox and use **Squash and merge**.

**Codespace fallback for steps 3 to 6.** It overwrites `package.json`, so use the web steps if the file already exists.

```bash
git switch main
git pull
git switch -c add-dependabot
mkdir -p .github
cat > package.json <<'EOF'
{
  "name": "my-site",
  "version": "1.0.0",
  "private": true,
  "description": "Course sample website",
  "devDependencies": {
    "prettier": "2.8.8"
  }
}
EOF
cat > .github/dependabot.yml <<'EOF'
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
EOF
git add package.json .github/dependabot.yml
git commit -m "Add Dependabot version updates for npm"
git push -u origin add-dependabot
gh pr create --fill
```

The last command prints the address of the new pull request. Merge it with the bypass, as in step 7.

8. Wait a few minutes, then open the **Pull requests** tab. You should see a pull request opened by `dependabot`, titled something like "Bump prettier from 2.8.8 to" a newer version.
9. If nothing appears after about ten minutes, go to **Insights > Dependency graph > Dependabot**, find the npm entry for `package.json`, read the recent update jobs and select **Check for updates**.

The Dependabot pull request is also held back by your ruleset, because it needs a review. Even automated changes go through the same gate.

**Check your work**

You are done with this section's labs when all of these are true:

- **A direct push to `main` is rejected** (`GH013`, from the ruleset lab).
- **A new pull request shows the code owner review requirement** (`test-codeowners`, from the CODEOWNERS lab).
- **Dependabot has opened at least one pull request**, such as "Bump prettier".
- **Settings > Advanced Security** shows Dependabot alerts, Dependabot security updates and push protection as enabled, and `protect-main` is Active.

**Clean up**

- **Keep the `protect-main` ruleset.** The capstone relies on it.
- **Close the `test-codeowners` pull request.** On its page, select **Close pull request**, then **Delete branch**.
- **Close any Dependabot pull requests you do not want.** If weekly pull requests become noise later, remove `.github/dependabot.yml` through a pull request.
- **Delete merged branches.** If `add-codeowners` and `add-dependabot` still exist, use **Delete branch** on their merged pull requests.
- **Stop the Codespace** if you used it: at [github.com/codespaces](https://github.com/codespaces), open the **...** menu and select **Stop codespace**.
