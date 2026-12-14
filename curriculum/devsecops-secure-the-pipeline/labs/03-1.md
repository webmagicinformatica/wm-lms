# Lab: Register GitHub as an OIDC provider in AWS

**Goal**

You will prepare an AWS account so that GitHub Actions can later sign in with a short-lived OIDC token instead of stored keys. You add GitHub as an OpenID Connect identity provider in IAM, and create a private S3 bucket with one test file that a workflow will read.

**Where and cost**

- Environment: AWS Management Console (IAM, S3, CloudTrail) and the GitHub web UI. About 75% of the work is in the UI. Optional CLI fallbacks run in AWS CloudShell, which is free to use from the console.
- Time: about 10 minutes.
- Cost:
  - IAM roles, OIDC identity providers and CloudTrail **event history** have no charge.
  - One private S3 bucket holding one small text file stays within the AWS free tier or free plan credits. Check the current S3 pricing page if you are unsure about your account.
  - GitHub Actions minutes on a public repository are free.
- Warning: do not create a CloudTrail **trail** in these labs. Event history is enough, and a trail that writes logs to S3 can cost money.

**Before you start**

- You need a free AWS account. Sign in as an IAM user or IAM Identity Center user that has administrator access. Avoid the root user.
- Your public fork of the course sample app, from the security baseline labs, must be on GitHub under your account.
- Find your 12-digit AWS account ID. Open the account menu at the top right of the console and use the copy icon next to **Account ID**. The examples below use the documented example ID `111122223333`. Replace it with yours everywhere.
- Choose one AWS Region and use it for every step in this lab and the next three. The examples use `ap-south-1`. Any Region works, but CloudTrail event history only shows events for the Region you are viewing.
- Note your GitHub user name and fork name exactly as they appear on the repository page, including upper and lower case. The examples use `octo-user/octo-app`.

## Add GitHub as an OpenID Connect identity provider

1. In the AWS console, search for **IAM** and open it.
2. In the left menu, choose **Access management > Identity providers**, then **Add provider**.
3. Fill in the form:
   - **Provider type**: `OpenID Connect`
   - **Provider URL**: `https://token.actions.githubusercontent.com`
   - **Audience**: `sts.amazonaws.com`
4. If your console shows a **Get thumbprint** button, choose it. Newer consoles do not need a thumbprint for this provider and do not show the button.
5. Choose **Add provider**.
6. Open the new provider and copy its **ARN**. It looks like `arn:aws:iam::111122223333:oidc-provider/token.actions.githubusercontent.com`. You will need it in the next lab.

If the console says a provider for this URL already exists, a provider was already added to this account, for example during the OIDC lesson. Open the existing one, check that `sts.amazonaws.com` is listed under **Audiences**, and use its ARN.

**CLI fallback (CloudShell):** open CloudShell from the icon in the console's top bar and run:

```bash
aws iam create-open-id-connect-provider \
  --url https://token.actions.githubusercontent.com \
  --client-id-list sts.amazonaws.com
```

The output is a short JSON document with one field, `OpenIDConnectProviderArn`. Its value is the ARN.

## Create a private bucket with a test file

1. On your computer, create a text file named `hello.txt` containing the line `hello from the keyless lab`.
2. In the console, search for **S3** and open it. Check that the Region selector at the top right shows your chosen Region.
3. Choose **Create bucket** and fill in the form:
   - **Bucket type**, if shown: `General purpose`
   - **Bucket name**: a globally unique name, for example `gha-lab-octo-user-48213`. Use lowercase letters, digits and hyphens only.
   - **Object Ownership**: leave **ACLs disabled**.
   - **Block Public Access settings for this bucket**: leave **Block all public access** ticked.
   - Leave versioning and default encryption at their defaults.
4. Choose **Create bucket**.
5. Open the bucket and choose **Upload > Add files**. Select `hello.txt`, then choose **Upload**. Wait until the page shows **Upload succeeded**, then choose **Close**.

Write down the bucket name.

**CLI fallback (CloudShell):** CloudShell has its own file system, so the first command creates `hello.txt` there.

```bash
echo "hello from the keyless lab" > hello.txt
aws s3 mb s3://gha-lab-octo-user-48213 --region ap-south-1
aws s3 cp hello.txt s3://gha-lab-octo-user-48213/hello.txt
```

You should see `make_bucket: gha-lab-octo-user-48213`, then an `upload:` line. New buckets block public access by default.

**Check your work**

You are done when both of these are true:

- IAM > **Identity providers** lists `token.actions.githubusercontent.com` with `sts.amazonaws.com` under **Audiences**, and you have noted its ARN.
- Your private bucket holds `hello.txt`, and you have noted the bucket name.

**Clean up**

Keep everything you created: the next lab uses it. None of it costs anything while it waits. If you stop the series here, follow the clean-up in **Lab: Trace the OIDC sign-in in CloudTrail and clean up** to remove it.
