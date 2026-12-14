# Lab: Trace the OIDC sign-in in CloudTrail and clean up

**Goal**

You will trace a cloud action back to the repository and environment that caused it. In CloudTrail event history you find the `AssumeRoleWithWebIdentity` events from your two workflow runs and read the token's subject. Then you remove everything the keyless access labs created.

**Where and cost**

- Environment: AWS Management Console (IAM, S3, CloudTrail) and the GitHub web UI. About 75% of the work is in the UI. Optional CLI fallbacks run in AWS CloudShell, which is free to use from the console.
- Time: about 10 minutes.
- Cost:
  - IAM roles, OIDC identity providers and CloudTrail **event history** have no charge.
  - One private S3 bucket holding one small text file stays within the AWS free tier or free plan credits. Check the current S3 pricing page if you are unsure about your account.
  - GitHub Actions minutes on a public repository are free.

**Before you start**

Continue in the AWS console and your fork from **Lab: Run the keyless workflow with and without the environment**. Use the same AWS Region, account ID and repository names as before (the examples use `111122223333`, `ap-south-1` and `octo-user/octo-app`). Both workflow runs from that lab should have finished.

## Find the sign-in in CloudTrail

1. In the console, search for **CloudTrail** and open it. Check that the Region selector shows the same Region as `AWS_REGION`.
2. In the left menu, choose **Event history**.
3. Set **Lookup attributes** to **Event name** and enter `AssumeRoleWithWebIdentity`. Events can take several minutes to appear. Refresh if the list is empty.
4. Open the most recent event with no error code and choose **View event** (or scroll to **Event record**). Look for these fields:
   - `userIdentity.type` is `WebIdentityUser`.
   - `userIdentity.userName` and `responseElements.subjectFromWebIdentityToken` show `repo:octo-user/octo-app:environment:production`, with your own names.
   - `requestParameters.roleArn` is your `gha-lab-s3-read` role.
5. You may also see the refused attempt from the first run in the previous lab, with an error code such as `AccessDenied`. If its record includes the subject, it shows the `ref:refs/heads/main` form, which is why it was refused.

This is how you trace a cloud action back to the repository and environment that caused it.

**Check your work**

You are done when all three of these are true:

- The **without-environment** run from the previous lab failed, and the **with-environment** run succeeded.
- A CloudTrail `AssumeRoleWithWebIdentity` event shows `repo:<your-user>/<your-repo>:environment:production` as the subject.
- After clean-up, the role, the identity provider and the bucket no longer appear in the console.

**Clean up**

Remove everything you created in AWS. The GitHub items cost nothing, but tidy them as well.

1. **Role:** IAM > **Roles**. Tick `gha-lab-s3-read`, choose **Delete**, type the role name to confirm, then choose **Delete**. The inline policy is deleted with the role.
2. **OIDC identity provider:** IAM > **Identity providers**. Tick `token.actions.githubusercontent.com`, choose **Delete**, type the confirmation text shown, then choose **Delete**. You can add it again in a minute if a later lab needs it.
3. **Bucket:**
   - S3 > **Buckets**. Tick your bucket and choose **Empty**. Type `permanently delete` and choose **Empty**.
   - Go back to **Buckets**, tick the bucket again and choose **Delete**. Type the bucket name and choose **Delete bucket**.
4. **GitHub (optional):**
   - **Settings > Environments**: delete `production`.
   - **Settings > Secrets and variables > Actions > Variables**: delete `AWS_REGION` and `LAB_BUCKET`.
   - Delete `.github/workflows/aws-oidc-lab.yml`, or keep it for reference.

**CLI fallback (CloudShell):**

```bash
aws iam delete-role-policy --role-name gha-lab-s3-read --policy-name read-lab-bucket
aws iam delete-role --role-name gha-lab-s3-read
aws iam delete-open-id-connect-provider \
  --open-id-connect-provider-arn arn:aws:iam::111122223333:oidc-provider/token.actions.githubusercontent.com
aws s3 rb s3://gha-lab-octo-user-48213 --force
```

The IAM commands print nothing when they succeed. The last command prints a `delete:` line for `hello.txt`, then `remove_bucket:` for the bucket.

There are no keys to revoke. The credentials the workflow received were temporary and expire on their own.
