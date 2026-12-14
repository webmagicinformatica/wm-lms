# Lab: Keep the base image patched and merge the gate

**Goal**

You add Docker to Dependabot so the digest-pinned base images stay current, then push the hardened image, the Trivy gate and your notes in one pull request. You merge it once the gate passes and find the Trivy results in the Security tab.

**Where and cost**

- **Environment:** a GitHub Codespace on your public fork, plus the GitHub web UI for the pull request and the Security tab.
- **Time:** about 10 minutes.
- **Cost:** nothing on a free GitHub account, as long as you stay inside the free monthly Codespaces allowance. The default 2-core machine is enough. Check your remaining allowance under **Settings > Billing and licensing**. Actions minutes on standard GitHub-hosted runners and code scanning (SARIF upload) are free for public repositories.

**Before you start**

Continue in your fork's Codespace, on the `harden-image` branch, from **Lab: Compare the images and add a Trivy gate**. Actions must be enabled on your fork. If the **Actions** tab shows a banner about workflows in forks, select **I understand my workflows, go ahead and enable them**.

## Add Dependabot for Docker and push

1. Add Docker to Dependabot. Open `.github/dependabot.yml` in the editor.
    - If it exists, keep your existing entries and add the `docker` block under `updates:`.
    - If it does not exist, create it with this content and remove any entry you do not use.

    ```yaml
    version: 2
    updates:
      - package-ecosystem: "npm"
        directory: "/"
        schedule:
          interval: "weekly"
        groups:
          npm-weekly:
            patterns:
              - "*"

      - package-ecosystem: "github-actions"
        directory: "/"
        schedule:
          interval: "weekly"

      - package-ecosystem: "docker"
        directory: "/"
        schedule:
          interval: "weekly"
    ```

    With the base images pinned by digest, Dependabot opens pull requests that update the pinned digest, and the tag where a newer version tag exists. Check the Dependabot documentation for the current behaviour with digest pins.

2. Commit and push the branch:

    ```bash
    git add Dockerfile THREATS.md .github/workflows/image-scan.yml .github/dependabot.yml
    git commit -m "Harden image: multi-stage distroless, Trivy gate, Dependabot docker"
    git push -u origin harden-image
    ```

## Open the pull request and check the results

3. On github.com, open your fork. Select **Compare & pull request** on the yellow banner. If there is no banner, go to **Pull requests > New pull request** and choose `harden-image` as the compare branch. Make sure the base repository is **your fork**, not the upstream repository. Select **Create pull request**.

4. At the bottom of the pull request, wait for the **Image scan / trivy** check to finish.
    - **If it passes:** select **Merge pull request**, then **Confirm merge**.
    - **If it fails on the last step:** open the job log and read the critical finding.
      - If it is in the base image, a newer digest usually fixes it. Repeat the digest lookup and the Dockerfile rewrite from **Lab: Lint the Dockerfile and rebuild it on distroless**.
      - If it is in an npm package, update that dependency.
      - Do not remove the gate to get a green check.

5. Merging starts a new run on `main`. Open the **Actions** tab, select the **Image scan** workflow, and wait for the run on `main` to show a green tick.

6. Open the **Security** tab and select **Code scanning** in the left sidebar. In the filter box, type `tool:Trivy` and press Enter. You should see Trivy results for the image, if any vulnerabilities were found at any severity. They appear beside any CodeQL, Semgrep or zizmor alerts from earlier labs.

    An empty list after filtering can simply mean Trivy found nothing. To confirm that the upload happened, open the latest **Image scan** run and check that the **Upload to code scanning** step succeeded. The **Tools** list on the code scanning page should also show Trivy.

**Check your work**

You are done when all of these are true:

- `THREATS.md` on `main` shows the "After" image is **smaller** and has **fewer high and critical CVEs** than the "Before" image.
- The **Image scan** workflow run on `main` passed. This includes the **Fail on critical vulnerabilities** step.
- **Security > Code scanning**, filtered with `tool:Trivy`, lists Trivy as a tool. Its results appear there, or the upload step shows that it ran with no findings.
- `.github/dependabot.yml` on `main` contains a `package-ecosystem: "docker"` entry.

**Clean up**

1. Stop the Codespace using either method:
   - In the Codespace, open the Command Palette (`Ctrl+Shift+P`, or `Cmd+Shift+P` on macOS) and run **Codespaces: Stop Current Codespace**.
   - Go to github.com/codespaces, select the **...** menu next to the codespace, and choose **Stop codespace**.
2. Optional: delete the `harden-image` branch from the merged pull request page (**Delete branch**). If you have no further labs planned soon, also delete the codespace from github.com/codespaces (**...** > **Delete**) so its storage stops counting against your free allowance.
