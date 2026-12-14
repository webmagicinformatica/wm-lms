# Lab: Catch a token with push protection, then revoke it

**Goal**

You will see GitHub **push protection** block a real but harmless token at the push, even after you skip the local hook on purpose. Then you handle it the way you would handle a real leak: revoke the token first, then clean the commit.

**Where and cost**

- **Environment:** the same Codespace, plus the GitHub web UI.
- **Time:** about 16 minutes.
- **Cost:** nothing on a free personal account. Secret Protection and push protection are free on public repositories. Stop the Codespace when you finish so it doesn't keep using hours.

**Before you start**

Continue in your fork's Codespace from **Lab: Block a fake key with a gitleaks pre-commit hook**. The pre-commit hook must be installed.

- GitHub may ask you to confirm your password or two-factor code when you create or delete a token.
- You will create one real fine-grained personal access token. It has no permissions and expires after one day. Never paste the token anywhere except the one file described below.

## Check push protection and create a harmless token

1. In your browser, on your fork, open **Settings**. In the **Security** group of the left sidebar, click **Code security**. On some accounts this page is called **Advanced Security**.
2. Under **Secret Protection**, click **Enable** if it is not already on. Then, under it, set **Push protection** to **Enable**.
3. Optional check: open your personal settings (profile picture > **Settings**), click **Code security**, and confirm that **Push protection for yourself** is enabled. This blocks your pushes to any public repository, even one where the repository setting is off.
4. Now create the test token. Click your profile picture > **Settings** > **Developer settings** (bottom of the sidebar) > **Personal access tokens** > **Fine-grained tokens** > **Generate new token**.
5. Fill in the form:
   - **Token name:** `push-protection-lab`
   - **Description:** `Lab test, no permissions, delete after use`
   - **Resource owner:** your username
   - **Expiration:** **Custom**, then choose tomorrow's date. This gives the token a lifetime of one day.
   - **Repository access:** **Public repositories** (read-only access to public data)
   - **Permissions:** leave every permission at **No access**
6. Click **Generate token**. Copy the token, which starts with `github_pat_`. GitHub shows it only once.
7. Leave this browser tab open. You will delete the token from here later in this lab.

## Skip the hook and push the token

1. In the Codespace, go back to `main` and get the latest changes:

   ```bash
   git switch main
   git pull
   ```

   Then create a notes file that you will keep. In the Explorer, right-click the repository root, choose **New File...**, and name it `SECRETS-LAB.md`. Add this content and save (Ctrl+S, or Cmd+S on macOS):

   ```markdown
   # Secrets lab notes

   - The pre-commit gitleaks hook blocked the fake AWS key: yes
   ```

2. Create a second file named `push-test.md` the same way. On line 1 type `# Push protection test`. On line 2 paste the token, then save.

   Pasting the token in the editor keeps it out of your shell history.

3. Commit both files and skip the local hook on purpose:

   ```bash
   git add SECRETS-LAB.md push-test.md
   git commit --no-verify -m "Add secrets lab notes"
   git push origin main
   ```

   With `--no-verify`, pre-commit does not run. This is exactly how a hurried developer gets past a local hook.

## Read the rejection, and do not bypass

1. Read the push output. Every line starts with `remote:`, and the push fails. Look for:
   - an error saying the push was rejected because of **push protection** and that the push cannot contain secrets;
   - the type of secret found (a GitHub personal access token);
   - its location: the commit SHA and `path: push-test.md:2`;
   - a URL that you can follow to allow the secret.
2. Open that URL in your browser to see the bypass options. You will see the detected secret and reasons such as "It's used in tests", "It's a false positive" and "I'll fix it later". If your repository had delegated bypass turned on, you would see a request form for a reviewer instead.
3. **Do not choose any option.** If you allowed this secret, the token would become public in your repository and a secret scanning alert would open. Close the tab.
4. Add this line to `SECRETS-LAB.md` and save:

   ```markdown
   - Push protection rejected the token at push time and offered bypass reasons: yes
   ```

## Revoke the token, then clean the commit

Revoke first. Removing the token from a commit does not make it safe, because a copy may already exist somewhere else.

1. In the browser, go to **Settings > Developer settings > Personal access tokens > Fine-grained tokens**.
2. Next to `push-protection-lab`, click **Delete** and confirm. The token disappears from the list.
3. Optional proof that the token is dead. Run this in the Codespace:

   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" \
     -H "Authorization: Bearer $(sed -n 2p push-test.md)" \
     https://api.github.com/user
   ```

   The command reads the token from line 2 of the file. Expected output: `401`, which means the credentials were rejected.

4. Remove the token file and amend the unpushed commit:

   ```bash
   git rm push-test.md
   git add SECRETS-LAB.md
   git commit --amend -m "Add secrets lab notes"
   ```

   The hook runs again on the amend and should show `Passed`.

5. Check that the token is gone from the commit:

   ```bash
   git show HEAD | grep github_pat_ || echo "no token in the commit"
   ```

   Expected output: `no token in the commit`.

6. Push again:

   ```bash
   git push origin main
   ```

   This time the push succeeds and ends with a line like `main -> main`. You don't need a force push, because GitHub never accepted the earlier commit.

**Check your work**

You are done when all of these are true:

- You saw the push protection rejection naming `push-test.md`, and you looked at the bypass options without using them.
- `push-protection-lab` no longer appears under **Fine-grained tokens**, and the optional `curl` check returned `401`.
- `main` on GitHub contains `SECRETS-LAB.md` and no `push-test.md`.

**Clean up**

1. Confirm the test token is deleted: **Settings > Developer settings > Personal access tokens > Fine-grained tokens** should not list `push-protection-lab`. If it is still there, delete it now.
2. Stop the Codespace. Go to `https://github.com/codespaces`, open the **...** menu next to your Codespace, and choose **Stop codespace**. If you don't need it again soon, choose **Delete** instead, which also frees its storage. Push any work you want to keep before you delete it.
