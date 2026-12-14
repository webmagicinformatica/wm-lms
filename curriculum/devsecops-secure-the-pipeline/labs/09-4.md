# Lab: Record a documented suppression and see the gates in a pull request

**Goal**

You record one Checkov suppression with a reason, an owner and an expiry date, so the exception has no blind spots. Then you push everything in a pull request, watch Checkov and Conftest pass, and watch Conftest block an untagged resource in CI.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser, plus the GitHub web UI for the pull request.
- **Time:** about 12 minutes.
- **Cost:**
  - Your fork is public, so GitHub Actions minutes and code scanning are free for it.
  - The Codespace uses your personal free monthly Codespaces allowance. Check the current GitHub Codespaces billing documentation for how much that is.
  - You never run `terraform apply`, so you need no cloud account and nothing is deployed.

**Before you start**

Continue in your Codespace on the `iac-policy-lab` branch from **Lab: Run Conftest on Terraform and manifests, and in CI**.

## Add a documented suppression and open a pull request

1. Inside the `aws_s3_bucket.app` block, just below the `bucket` argument, add the exception record and the Checkov skip comment. Checkov reads only the check ID and the reason from the skip comment. The line above it holds the owner, the expiry date and a ticket reference, so a reviewer sees the whole record in one place. Set `expires` to a date about three months from today, in `YYYY-MM-DD` form.

    ```hcl
      # Exception: owner=platform-team, expires=2027-03-31, ticket=SEC-101
      #checkov:skip=CKV_AWS_18:Access logs need a central log bucket that the platform team has not created yet
    ```

2. Run the gated scan again:

    ```bash
    checkov --config-file .checkov.yaml
    ```

    The summary now shows `Failed checks: 0` and `Skipped checks: 1`. The skipped entry lists `CKV_AWS_18` with your reason. To see every exception in the repository, run `grep -rn "checkov:skip" terraform/`.

3. Review and commit your changes, then push the branch:

    ```bash
    git status
    git add -A
    git commit -m "Add IaC scanning, tag policy and a documented exception"
    git push -u origin iac-policy-lab
    ```

    `git status` should list `.checkov.yaml`, `.github/workflows/iac-policy.yml`, the `policy/` files, your Terraform changes and any manifest label changes.

4. In the browser, open your fork on GitHub. On the banner **iac-policy-lab had recent pushes**, select **Compare & pull request**. Before you continue, set **base repository** to your own fork (`<your-username>/<repo>`), not the course repository, and set **base** to `main`.
    - Title: `Add IaC scanning and tag policy`
    - Select **Create pull request**.

5. Scroll to the checks box at the bottom of the pull request. Wait for **IaC policy / Checkov** and **IaC policy / Conftest** to finish. Both should pass. Select **Details** on the Checkov check and open the **Run Checkov** step to see the skipped `CKV_AWS_18` with its reason. You may also see a code scanning results check for the `checkov` category.

6. Watch the gate block an untagged resource in CI. In the Codespace, remove the `"cost-center"` line from `aws_s3_bucket.app` again, then commit and push:

    ```bash
    git commit -am "Test: remove cost-center tag"
    git push
    ```

    On the pull request, **IaC policy / Conftest** fails. Open **Details** and the **Terraform files** step to read the `missing required tags: cost-center` message. Checkov still passes, because tags are not in its gate.

7. Undo the test commit and push:

    ```bash
    git revert --no-edit HEAD
    git push
    ```

    Both checks pass again on the newest commit. You can merge the pull request, so later labs start from this state, or leave it open.

**Check your work**

You are done when all three of these are true:

- **Checkov passes except the documented suppression.** `checkov --config-file .checkov.yaml` reports `Failed checks: 0` and `Skipped checks: 1`. The skipped check has a reason in the skip comment and an owner and expiry date on the line above it. The **IaC policy / Checkov** check is green on the latest commit of your pull request.
- **Conftest blocks an untagged resource.** You saw a `FAIL ... missing required tags` result twice: locally in the previous lab and in the failed **IaC policy / Conftest** run from step 6.
- **The policy tests pass.** `opa test policy -v` prints `PASS: 7/7`, and the **Policy unit tests** step in the Conftest job is green.

**Clean up**

- Stop the Codespace. Inside the Codespace, open the Command Palette (**Ctrl+Shift+P**, or **Cmd+Shift+P** on macOS) and run **Codespaces: Stop Current Codespace**. Alternatively, go to **github.com/codespaces**, select **...** next to the codespace, and choose **Stop codespace**.
- CLI fallback, from any terminal with the GitHub CLI signed in:

  ```bash
  gh codespace stop
  ```

  The command asks you to pick the codespace if you have more than one, then confirms that it stopped.
- Nothing else to clean up. The fork, the branch, the pull request and the workflow cost nothing on a public repository, and no cloud resources were created.
