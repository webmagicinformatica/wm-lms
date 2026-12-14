# Lab: Fix a vulnerable dependency with a Dependabot security update

**Goal**

You read a Dependabot alert's advisory, ask Dependabot for a security update pull request, then review and merge it. You finish by watching the alert close as fixed, linked to the pull request.

**Where and cost**

- **Environment:** the GitHub web UI, in your own fork of the course sample repository.
- **Time:** about 10 minutes. Part of that is waiting a few minutes for Dependabot and GitHub Actions.
- **Cost:** nothing. Dependabot alerts and Dependabot security updates are free, and standard GitHub-hosted runners are free for public repositories.

**Before you start**

Continue in your fork from **Lab: Find a transitive dependency and export an SBOM**. It must still have open Dependabot alerts.

## Generate a Dependabot security update

1. Select **Security > Dependabot**.
2. Change the filter to `is:open relationship:direct` and press Enter. A direct dependency is a safer first choice, because Dependabot only has to change one version that you control.
3. Open an alert for the npm manifest.
4. Read the advisory on the alert page:
   - **Severity**
   - the GHSA identifier and, if listed, the CVE identifier
   - **Affected versions** and **Patched versions**
   - the description of the weakness
5. Select **Create Dependabot security update**.
   - Dependabot starts a job, and after a short wait the alert page links to a new pull request.
   - If security updates are already turned on in your settings, Dependabot may have opened the pull request itself. In that case the button reads **Review security update** instead.
6. If the job fails, return to the alert list and pick another direct dependency. Dependabot cannot always find a version that works with the rest of your packages.

## Review and merge the pull request

7. Open the Dependabot pull request. Its author is `dependabot[bot]`.
8. Read the description. It includes release notes, a changelog link and a compatibility note where Dependabot has one.
9. Select the **Files changed** tab. You should see changes to `package.json`, `package-lock.json` or both, raising the package to a patched version.
10. Wait for any checks to finish. CodeQL default setup from the earlier lab may run.
11. Select **Merge pull request**, then **Confirm merge**.
12. Select **Delete branch** to remove Dependabot's branch.
13. Go back to **Security > Dependabot** and select **Closed**.
    - Within a few minutes, the alert appears there, marked as fixed and linked to the merged pull request.
    - If it is still open, wait a little. The alert closes only after the dependency graph has re-read the updated manifest on the default branch.

**Check your work**

You are done when **Security > Dependabot > Closed** shows one alert closed as fixed, linked to the merged Dependabot pull request.

**Clean up**

Dependabot's branch was deleted in step 12, so there is nothing else to remove. Keep the fork: the next lab adds Dependabot version updates to it.
