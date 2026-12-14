# Lab: Create a role that trusts only your production environment

**Goal**

You will create the lock for keyless access. The IAM role's trust policy accepts an OIDC token only from your repository and only when the job runs in the `production` environment, and its permissions let it read one bucket and nothing else. Then you create that `production` environment in GitHub and store the values a workflow needs.

**Where and cost**

- Environment: AWS Management Console (IAM, S3, CloudTrail) and the GitHub web UI. About 75% of the work is in the UI. Optional CLI fallbacks run in AWS CloudShell, which is free to use from the console.
- Time: about 13 minutes.
- Cost:
  - IAM roles, OIDC identity providers and CloudTrail **event history** have no charge.
  - One private S3 bucket holding one small text file stays within the AWS free tier or free plan credits. Check the current S3 pricing page if you are unsure about your account.
  - GitHub Actions minutes on a public repository are free.

**Before you start**

Continue in the AWS console and your fork from **Lab: Register GitHub as an OIDC provider in AWS**. Use the same AWS Region, account ID and repository names as before (the examples use `111122223333`, `ap-south-1` and `octo-user/octo-app`). Have the OIDC provider ARN and the bucket name ready.

## Create a role that trusts only your repository's production environment

The trust policy is the lock. GitHub puts a subject claim (`sub`) in each OIDC token. For a job that uses an environment, the subject has this form:

`repo:<owner>/<repo>:environment:<environment name>`

For a job with no environment, the subject is built from the branch instead, for example `repo:octo-user/octo-app:ref:refs/heads/main`. The policy below matches the environment form only, so jobs without the environment are refused.

1. In IAM, choose **Access management > Roles > Create role**.
2. For **Trusted entity type**, choose **Custom trust policy**. Using a custom policy lets you write the exact environment condition. The guided **Web identity** form builds conditions around branches.
3. Replace the policy in the editor with the policy below. Change the account ID (the provider ARN from the previous lab), the owner and the repository name. Leave the other values exactly as shown.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::111122223333:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:octo-user/octo-app:environment:production"
        }
      }
    }
  ]
}
```

4. Choose **Next**. On **Add permissions**, do not select any managed policy. Choose **Next**.
5. Fill in the role details:
   - **Role name**: `gha-lab-s3-read`
   - **Description**: `Lab: read one bucket from GitHub Actions production environment`
6. Choose **Create role**.
7. Open the new role. On the **Permissions** tab, choose **Add permissions > Create inline policy**.
8. Switch the editor to **JSON** and paste the policy below. Replace the bucket name in both places.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ListOneBucket",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::gha-lab-octo-user-48213"
    },
    {
      "Sid": "ReadObjectsInOneBucket",
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::gha-lab-octo-user-48213/*"
    }
  ]
}
```

9. Choose **Next**. For **Policy name**, enter `read-lab-bucket`, then choose **Create policy**.
10. On the role's **Summary**, copy the role **ARN**, for example `arn:aws:iam::111122223333:role/gha-lab-s3-read`.

This is least privilege in practice. The role can list one bucket and read its objects. It cannot write, delete or see any other bucket.

**CLI fallback (CloudShell):** save the two policies above as `trust.json` and `read-bucket.json`. You can paste each one into `cat > trust.json` (or `cat > read-bucket.json`) and press Ctrl+D to finish. Then run:

```bash
aws iam create-role --role-name gha-lab-s3-read \
  --assume-role-policy-document file://trust.json
aws iam put-role-policy --role-name gha-lab-s3-read \
  --policy-name read-lab-bucket --policy-document file://read-bucket.json
```

The first command prints the role as JSON, including its `Arn`. The second prints nothing when it succeeds.

## Create the production environment and variables in GitHub

1. Open your fork on GitHub and go to **Settings > Environments > New environment**.
2. For **Name**, enter `production`, then choose **Configure environment**.
3. Optional extra lock: under **Deployment branches and tags**, choose **Selected branches and tags**, then **Add deployment branch or tag rule**, and enter `main`. Only jobs running on `main` can then use this environment.
4. Under **Environment variables**, choose **Add environment variable**:
   - **Name**: `AWS_ROLE_ARN`
   - **Value**: the role ARN from the previous section
   
   Choose **Add variable**.
5. Go to **Settings > Secrets and variables > Actions** and open the **Variables** tab. Add two repository variables with **New repository variable**:
   - **Name**: `AWS_REGION`, **Value**: your Region, for example `ap-south-1`
   - **Name**: `LAB_BUCKET`, **Value**: your bucket name

The role ARN is not a secret. Anyone who reads your logs could learn it, and the trust policy is what keeps them out. It is still kept in the environment so that only jobs using that environment receive it.

**CLI fallback (GitHub CLI):** run these from a Codespace or any machine where `gh` is signed in. The `gh api` call creates the environment.

```bash
gh api -X PUT repos/octo-user/octo-app/environments/production
gh variable set AWS_ROLE_ARN --env production --repo octo-user/octo-app \
  --body "arn:aws:iam::111122223333:role/gha-lab-s3-read"
gh variable set AWS_REGION --repo octo-user/octo-app --body "ap-south-1"
gh variable set LAB_BUCKET --repo octo-user/octo-app --body "gha-lab-octo-user-48213"
```

**Check your work**

You are done when all of these are true:

- The `gha-lab-s3-read` role's **Trust relationships** tab shows the `aud` and `sub` conditions, with `environment:production` in the subject.
- Its **Permissions** tab shows only the `read-lab-bucket` inline policy.
- In GitHub, the `production` environment holds the `AWS_ROLE_ARN` variable, and the repository holds `AWS_REGION` and `LAB_BUCKET`.

**Clean up**

Keep everything you created: the next lab uses it. None of it costs anything while it waits. If you stop the series here, follow the clean-up in **Lab: Trace the OIDC sign-in in CloudTrail and clean up** to remove it.
