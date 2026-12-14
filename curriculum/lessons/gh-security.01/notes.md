# Secret scanning and push protection

You are testing a fix late in the evening. To save time, you paste an API key into a config file, commit it and run `git push`. Seconds later, that key could be readable by anyone who can see the repository. Two GitHub features deal with this moment. **Secret scanning** finds secrets that are already in a repository. **Push protection** stops them before they arrive.

## What secret scanning is

A **secret** is anything that grants access: an API key, a cloud access token, a database password or a private key. If one is committed, anyone who can read the repository can use it.

Secret scanning searches the contents of a repository for known secret formats. It looks across all branches and the full Git history, not only the latest files. A key that was deleted in a later commit is still found.

## What it finds, and partner alerts

Many service providers take part in GitHub's secret scanning partner program. Their tokens follow patterns that GitHub can recognise with high confidence.

- **Partner alerts**: when a partner's token turns up in a public repository, GitHub notifies the provider. The provider can revoke the token or warn its owner.
- **Alerts for you**: secret scanning also raises alerts for the repository owner, in the repository's **Security** tab.

The list of supported secret types grows over time. Check the supported patterns page in the GitHub documentation.

## Push protection: stopping a secret before it lands

Scanning finds a secret after it has arrived. Push protection checks your push before GitHub accepts it.

1. You run `git push`.
2. GitHub scans the new commits for supported secrets.
3. If it finds one, the whole push is rejected. Nothing from it reaches the repository.
4. The message names the secret type, the commit, the file and the line.

You then have two choices:

| Choice | When to use it | What happens |
|---|---|---|
| Fix the commit | Almost always | Remove the secret from your commits and push again |
| Request a bypass | You are sure the match is harmless | Open the link in the message, pick a reason, then push again within a limited time |

The bypass reasons are: it is used in tests, it is a false positive, or you will fix it later. GitHub records every bypass, and organizations can require approval before anyone bypasses. Push protection also works in the web editor: if you commit a secret in the browser, GitHub stops the commit and asks what you want to do.

## Worked example: a blocked push

You commit a file that contains a key and push:

```bash
git add config.js
git commit -m "Add API client"
git push origin main
```

The push is rejected. The output looks similar to this (trimmed):

```text
remote: error: GH013: Repository rule violations found for refs/heads/main.
remote: - Push cannot contain secrets
remote:   locations:
remote:     - commit: 3f9a2c1
remote:       path: config.js:3
```

The key is on line 3 of `config.js`, in your latest commit. Delete it from the file and load it from an environment variable instead, for example `const apiKey = process.env.API_KEY;`. Then:

```bash
git add config.js
git commit --amend --no-edit
git push origin main
```

If the secret is in an older commit, amending is not enough. Rewrite those commits with an interactive rebase (for example `git rebase -i origin/main`, marking the commit as `edit`) before you push.

Because the push was blocked, the secret never reached GitHub. Removing it from your local commits is enough, unless you also shared it somewhere else.

## The secret scanning alerts list

A secret can still get in: before protection was turned on, through a bypass, or as a type push protection does not block. Then you see an alert under **Security > Secret scanning** in the repository.

- Each alert shows the secret type, where it was found (commit, file and line) and when.
- For some secret types, GitHub can check whether the secret is still active. That tells you how urgent the alert is.
- When you have dealt with it, close the alert with a reason, such as revoked, false positive or used in tests.

## If a secret got through: rotate first, then clean history

Assume a pushed secret has already been copied. The order matters:

1. **Rotate** the secret: revoke it with the provider, create a new one and update everything that uses it.
2. **Clean the history** if you need to, with a tool such as `git filter-repo`, then force push. The GitHub documentation on removing sensitive data from a repository walks through it.
3. **Close the alert** as revoked.

Cleaning history alone does not help. Clones, forks and caches may still hold the old commits, and the old secret works until it is revoked.

## Availability

Plans change, so treat this as a guide and check the current documentation.

- **Public repositories**: secret scanning alerts are free and usually on by default. Push protection is also free; you can turn it on under **Settings > Advanced Security**.
- **Your own pushes**: GitHub also offers a personal account setting that applies push protection to your pushes to public repositories.
- **Private repositories**: these features need a paid product for organizations, currently called GitHub Secret Protection. Check the current pricing page.

## Try it

1. Create a new public repository named `secret-test` with a README.
2. Open **Settings > Advanced Security** and find the secret scanning and push protection settings. Turn on any that are off.
3. Open the **Security** tab and select **Secret scanning**. The list should be empty.
4. In your personal account settings, find the push protection setting for your own pushes and read what it covers.
5. Clean up: delete `secret-test` from **Settings > General > Danger Zone > Delete this repository**.

Never test push protection with a real key. If you ever commit one, rotate it.

## Common mistakes

- Deleting the secret in a new commit and thinking the problem is solved. It is still in history and still valid.
- Cleaning history before rotating. The secret keeps working while you rewrite commits.
- Choosing the fix-it-later bypass for a real secret and then forgetting the open alert.
- Assuming a private repository is scanned. Check whether secret scanning is actually enabled for it.
- Closing an alert as a false positive without checking the secret.

## Key terms

- **Secret**: a value that grants access, such as an API key, token, password or private key.
- **Secret scanning**: GitHub searching a repository's full history for known secret formats.
- **Partner alert**: a notice GitHub sends to the provider whose token was found in a public repository.
- **Push protection**: a check that blocks a push containing a supported secret.
- **Bypass**: letting a blocked secret through, with a recorded reason.
- **Rotate**: revoke a secret and replace it with a new one.
