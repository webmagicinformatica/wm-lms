# Lab: Verify the attestation and protect the workflow files

**Goal**

In a Codespace, you download the attested package and verify it with `gh attestation verify`, then see verification fail for a changed file. Finally you guard the workflow files with a CODEOWNERS entry and keep their actions current with a Dependabot entry for `github-actions`.

**Where and cost**

- **Where:** a Codespace for the verification, then the GitHub web UI.
- **Time:** about 15 minutes.
- **Cost:** free on a public repository. The Codespace uses your account's free monthly Codespaces quota. Use the smallest machine type and stop the Codespace when you finish.

**Before you start**

Continue in your practice repository from **Lab: Gate production behind an approval and attest the build**. The latest successful **Release** run must still have its `app-package` artifact.

## Part 1: Verify the attestation in a Codespace

1. Open a Codespace:
    1. Go to the **Code** tab and click the green **Code** button.
    2. Open the **Codespaces** tab and click **Create codespace on main**.
    3. When the editor loads in your browser, open a terminal with **Terminal > New Terminal** if one is not already open.

2. Confirm the repository name and save it in a variable:

    ```bash
    echo "$GITHUB_REPOSITORY"
    REPO="$GITHUB_REPOSITORY"
    ```

    The first command prints your fork's name, for example `octo-user/octo-app`. If it prints an empty line, set the variable yourself with `REPO=octo-user/octo-app`, using your own names.

3. Find the latest successful Release run and download its artifact:

    ```bash
    RUN_ID=$(gh run list --repo "$REPO" --workflow release.yml --status success --limit 1 --json databaseId --jq '.[0].databaseId')
    echo "$RUN_ID"
    gh run download "$RUN_ID" --repo "$REPO" --name app-package --dir artifact
    ls -l artifact
    ```

    You should see a run ID made of digits, and then `app.tar.gz` listed inside the `artifact` folder.

4. Verify the attestation:

    ```bash
    gh attestation verify artifact/app.tar.gz --repo "$REPO"
    ```

    The command first loads the file's SHA-256 digest, then loads the matching attestation from GitHub. It then reports that verification succeeded. It also lists the workflow that produced the file, `.github/workflows/release.yml` on `refs/heads/main` in your repository.

5. Optional: see verification fail for a changed file.

    ```bash
    cp artifact/app.tar.gz tampered.tar.gz
    echo "extra" >> tampered.tar.gz
    gh attestation verify tampered.tar.gz --repo "$REPO"
    ```

    This time the command fails because no attestation matches the new digest. Changing even one byte breaks the link to the build.

**If `gh` returns a 403 or 404 error in Steps 3 to 5:** the Codespace's built-in token may not have the access the command needs. Sign in with your own account instead:

```bash
unset GITHUB_TOKEN
gh auth login
```

When prompted, choose **GitHub.com**, **HTTPS**, and **Login with a web browser**, then run the step again.

Another way to get the file is through the browser:
-16. On the run page, download `app-package`. It downloads as a zip file.
-15. Drag the zip into the Codespace **Explorer**.
-14. Run `unzip app-package.zip -d artifact`.

## Part 2: Protect the workflow files

6. Create `.github/CODEOWNERS` with this content. Replace `octo-user` with your GitHub username, then commit:

    ```text
    # Changes to workflow files and to this file need review from the repository owner
    /.github/workflows/ @octo-user
    /.github/CODEOWNERS @octo-user
    ```

    Protecting the CODEOWNERS file itself stops someone from quietly removing the rule. To check the file, open any file under `.github/workflows/` on GitHub. A code owner icon appears in the file header, and hovering over it shows your username. If the CODEOWNERS file has a syntax problem, GitHub shows an error when you view it.

    In a team repository, you would also turn on **Require review from Code Owners** in a branch ruleset (**Settings > Rules > Rulesets**). Don't turn it on here. You cannot approve your own pull request, so you would block yourself.

7. Create `.github/dependabot.yml` with this content, then commit:

    ```yaml
    version: 2
    updates:
      - package-ecosystem: "github-actions"
        directory: "/"
        schedule:
          interval: "weekly"
    ```

    Dependabot now checks the actions used in your workflows, such as `actions/checkout`. It opens pull requests when a newer version is available, and it also updates actions that are pinned to a full commit SHA.

8. Go to **Insights > Dependency graph** and open the **Dependabot** tab. After a few minutes, it lists the `github-actions` entry from `.github/dependabot.yml`. On some forks, Dependabot version updates stay off until you turn them on. If no entry appears, check the Dependabot documentation for forked repositories.

**Check your work**

Across this section's four labs, all three of these are true:

| What | Where to look | What proves it |
|---|---|---|
| Injection fixed | Latest **Issue greeter** run, **Print the issue title** step | The output is `New issue: Lab issue"; whoami; echo "` as plain text, with no `runner` line |
| Approval gate | Latest **Release** run page | The `production` deployment was approved by you before the `deploy` job ran |
| Provenance | Codespace terminal, Step 4 | `gh attestation verify` reports that verification succeeded for `app.tar.gz` |

You should also see:
- **Settings > Actions > General** set to read-only, and a successful `release` job that shows **Contents: write** in **Set up job**
- `.github/CODEOWNERS` and `.github/dependabot.yml` on `main`

**Clean up**

1. **Close the lab issue.** If it is still open, open it in the **Issues** tab and click **Close issue**.
2. **Stop the Codespace.** Go to github.com/codespaces, click **...** next to your Codespace and choose **Stop codespace**. If you don't need it again, choose **Delete** instead to free its storage.
3. **Delete the draft releases.** Go to **Code > Releases**. For each draft named "Lab release" followed by a run number, open it and delete it, then confirm. Draft releases created no tags, so there is nothing else to remove.
4. **Optional:** delete the `app-package` artifacts from the run pages. They expire after 7 days anyway, because the workflow set `retention-days: 7`.
5. **Keep the protections.** You can leave these in place for later labs: the read-only token default, the `production` environment, CODEOWNERS and the Dependabot file. If Dependabot opens pull requests that update action versions, review and merge them, or close them.
