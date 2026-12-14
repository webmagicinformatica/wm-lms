# Lab: Run the keyless workflow with and without the environment

**Goal**

You will commit a workflow that uses no stored AWS keys, then run it twice. A run without the `production` environment is refused by AWS, and a run with the environment signs in with a short-lived OIDC token and reads the bucket.

**Where and cost**

- Environment: AWS Management Console (IAM, S3, CloudTrail) and the GitHub web UI. About 75% of the work is in the UI. Optional CLI fallbacks run in AWS CloudShell, which is free to use from the console.
- Time: about 12 minutes.
- Cost:
  - IAM roles, OIDC identity providers and CloudTrail **event history** have no charge.
  - One private S3 bucket holding one small text file stays within the AWS free tier or free plan credits. Check the current S3 pricing page if you are unsure about your account.
  - GitHub Actions minutes on a public repository are free.

**Before you start**

Continue in the AWS console and your fork from **Lab: Create a role that trusts only your production environment**. Use the same AWS Region, account ID and repository names as before (the examples use `111122223333`, `ap-south-1` and `octo-user/octo-app`). Have the role ARN ready.

## Commit the workflow

1. In your fork, open the **Code** tab and choose **Add file > Create new file**.
2. For the file name, enter `.github/workflows/aws-oidc-lab.yml`.
3. Paste the workflow below:

```yaml
name: AWS OIDC lab

on:
  workflow_dispatch:
    inputs:
      mode:
        description: "Which job to run"
        type: choice
        options:
          - without-environment
          - with-environment
        default: without-environment
      role_arn:
        description: "Role ARN (only needed for the run without the environment)"
        type: string
        required: false
        default: ""

permissions:
  id-token: write
  contents: read

jobs:
  without-environment:
    if: ${{ inputs.mode == 'without-environment' }}
    runs-on: ubuntu-latest
    steps:
      - name: Try to assume the role with no environment
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ inputs.role_arn }}
          aws-region: ${{ vars.AWS_REGION }}

      - name: List the bucket
        env:
          LAB_BUCKET: ${{ vars.LAB_BUCKET }}
        run: aws s3 ls "s3://$LAB_BUCKET"

  with-environment:
    if: ${{ inputs.mode == 'with-environment' }}
    runs-on: ubuntu-latest
    environment: production
    steps:
      - name: Assume the role through the production environment
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.AWS_ROLE_ARN }}
          aws-region: ${{ vars.AWS_REGION }}

      - name: Show who we are
        run: aws sts get-caller-identity

      - name: List the bucket and read the test file
        env:
          LAB_BUCKET: ${{ vars.LAB_BUCKET }}
        run: |
          aws s3 ls "s3://$LAB_BUCKET"
          aws s3 cp "s3://$LAB_BUCKET/hello.txt" -
```

4. Choose **Commit changes**, select **Commit directly to the `main` branch**, and confirm.

Things to notice in this file:

- `id-token: write` lets each job request an OIDC token. Without it, the AWS action cannot get one.
- `contents: read` is the only other permission granted.
- No AWS keys appear anywhere.
- The bucket name reaches the shell through `env:`, not by placing `${{ }}` inside `run:`.

Before using this pattern outside the lab, check the `aws-actions/configure-aws-credentials` releases page for the current major version. Then pin it to a full commit SHA, as covered when hardening workflows.

## Run without the environment, then with it

1. Open the **Actions** tab. If GitHub shows a message that workflows are disabled on this fork, choose the button to enable them.
2. In the left list, choose **AWS OIDC lab**, then **Run workflow**.
   - **Branch**: `main`
   - **Which job to run**: `without-environment`
   - **Role ARN**: paste the role ARN

   Choose **Run workflow**. This imitates an attacker who knows the role ARN but is not running in your production environment.
3. Open the run and the `without-environment` job. The **Try to assume the role with no environment** step fails. Its log ends with an error saying the action could not assume the role with OIDC because it is **not authorized to perform `sts:AssumeRoleWithWebIdentity`**.

   The token's subject here was `repo:octo-user/octo-app:ref:refs/heads/main`. That does not equal the `environment:production` subject in the trust policy, so AWS refused it.
4. Choose **Run workflow** again:
   - **Branch**: `main`
   - **Which job to run**: `with-environment`
   - Leave **Role ARN** empty.

   Choose **Run workflow**.
5. Open the run. The job shows `production` as its environment, and every step is green:
   - **Show who we are** prints JSON. Its `Arn` contains `assumed-role/gha-lab-s3-read/`.
   - The list step prints one line for `hello.txt`.
   - The last command prints `hello from the keyless lab`.

If the second run is also refused, compare the `sub` value in your trust policy with your repository name, character for character, including case. Some organizations customize the subject claim format. If your fork lives in such an organization, the subject will look different. The next lab shows how to read the real subject in CloudTrail so you can copy it into the policy.

**Check your work**

You are done when both of these are true:

- The **without-environment** run failed on the assume-role step with the "not authorized to perform `sts:AssumeRoleWithWebIdentity`" error.
- The **with-environment** run succeeded, listed the bucket and printed `hello from the keyless lab`.

**Clean up**

Keep everything you created: the next lab uses it. None of it costs anything while it waits. If you stop the series here, follow the clean-up in **Lab: Trace the OIDC sign-in in CloudTrail and clean up** to remove it.
