# Lab: Require CI before merge and read the audit log

**Goal**

You add a ruleset that makes the central CI job a required check on `main` in `app-one`, and see it on a pull request. Then you find your policy and secret changes in the organization audit log, and clean up.

**Where and cost**

- **Environment:** GitHub web UI.
- **Time:** about 12 minutes.
- **Cost:** nothing on public repositories in your free organization.

**Before you start**

Continue in `my-org` from **Lab: Restrict which actions the organization can run**. CI in `app-one` must have run at least once recently, so its check appears in the ruleset search.

## Part 1: Require CI to pass before merge

A **ruleset** is a named set of rules for branches or tags. Here it makes the central CI job a required check on `main` in `app-one`.

1. In `app-one`, go to **Settings > Rules > Rulesets**.
2. Select **New ruleset > New branch ruleset**.
3. Fill in the form:
   - Ruleset Name: `require-ci`
   - Enforcement status: **Active**
   - Bypass list: leave it empty
   - Target branches: select **Add target > Include default branch**
4. Under **Branch rules**, keep the defaults that are already checked. Then check **Require status checks to pass**.
5. Select **+ Add checks**, type `test-and-build` and select `ci / test-and-build`.
   - The search lists only checks that have run in this repository recently. If the check is missing, re-run CI in `app-one` first.
6. Select **Create**.
7. Open a pull request:
   - Open `README.md` in `app-one` and select the pencil icon (**Edit this file**). Add one line of text.
   - Select **Commit changes...**, choose **Create a new branch for this commit and start a pull request**, name the branch `lab-required-check`, and select **Propose changes**.
   - Select **Create pull request**.
8. Look at the checks box on the pull request. `CI / ci / test-and-build (pull_request)` is marked **Required**. Until it passes, the merge box says merging is blocked.
9. Wait for the check to turn green. You may merge the pull request or leave it open.

From now on, `main` in `app-one` also refuses direct commits that have not passed the check. That is why this part comes after every other change to `app-one`.

## Part 2: Find your changes in the audit log

The **audit log** records who changed what in the organization, and when.

1. Go to **organization Settings**. In the left sidebar, under **Archive**, select **Logs > Audit log**.
2. In the search box, type `action:org` and press Enter. This shows events in the `org` category. To see only your own changes, add `actor:` followed by your username.
3. Find these two events:
   - the entry for the change to the Actions permissions (the allowed-actions policy). There may be two entries, one for each time you saved.
   - the entry for the creation of the `LAB_SHARED_TOKEN` Actions secret.
4. Select an entry to see its details: the actor, the time and the target.
5. Optional: clear the search to find the entry for the `require-ci` ruleset.

The exact event names are listed in the GitHub documentation on audit log events for organizations. Check there if an entry is hard to recognise.

**Check your work**

Across this section's four labs, all three of these are true:

- **Both callers run the central workflow.** The latest CI runs in `app-one` and `app-two` are green, and each job graph shows `ci / test-and-build`.
- **The blocked run shows the policy error.** In `app-two`, the first **Buildx check** run failed with an error that `docker/setup-buildx-action@v3` is not allowed. The later run passed after you added the action to the list.
- **A pull request shows the required check.** The pull request in `app-one` shows `ci / test-and-build` marked **Required**.

You also read the organization secret in `app-one` (masked as `***`) and found the policy and secret changes in the audit log.

**Clean up**

1. If you use this organization for other work, set the Actions policy back:
   - Go to **organization Settings > Actions > General**.
   - Under **Policies**, select **Allow all actions and reusable workflows**, then select **Save**.
2. Optional: tidy up the other things you created.
   - Close the pull request in `app-one` if you did not merge it, and select **Delete branch**.
   - Delete the `require-ci` ruleset: **app-one Settings > Rules > Rulesets**, open `require-ci`, then use the **...** menu and select **Delete ruleset**.
   - Delete `LAB_SHARED_TOKEN`: **organization Settings > Secrets and variables > Actions**, then select the delete icon next to the secret.
3. You can keep the three repositories. They cost nothing and can be useful practice for later labs. If you want to remove them, go to each repository's **Settings > General > Danger Zone** and select **Delete this repository**.
