# When a secret leaks: revoke, rotate, investigate, then clean history

A secret scanning alert arrives. A cloud access key was pushed to `main` an hour ago. A teammate has already deleted the file and pushed again, and asks if the alert can be closed. It cannot. The key still works, and it is still in places the teammate cannot reach. This lesson gives you the order to work in when a secret leaks, and the reason for each step.

## Why deleting the commit is not enough

A secret is exposed from the moment it leaves your machine. When you remove it in a new commit, the old commit still holds it. Even a force push that rewrites history does not reach:

- **clones and forks** made before the rewrite, which keep their own copy
- **pipeline logs, caches and artifacts** that captured the value
- **cached views and pull request references** on the hosting service
- **automated scanners** that watch public pushes for keys

Only the system that issued the secret can make it worthless. So your first action happens at the provider, not in Git.

## The playbook

| Step | What you do | Done when |
|---|---|---|
| 1. Revoke | Deactivate or delete the secret at the provider | Requests with the old secret fail |
| 2. Rotate | Issue a new secret and update every consumer | Every system uses the new secret |
| 3. Investigate | Read the provider's logs for the exposure window | Any use of the old secret is explained |
| 4. Clean history | Rewrite Git history, only if it is worth it | The secret is gone from every branch and tag |
| 5. Close the alert | Choose the right state and add a comment | The alert shows what really happened |

### Revoke first

Revoking may break something that still uses the key. Accept that. A short outage you control is better than an attacker with working credentials. As you revoke, note the facts you will need later: the commit hash, the file path, the push time and the key id. Never paste the secret itself into a ticket or a chat.

### Rotate and update every consumer

List everything that used the old secret: the secrets manager entry, pipeline secrets at repository, environment and organization level, application settings, and local developer files. If your pipelines fetch the secret from one secrets manager at runtime, rotation is a single update. Better still, ask whether the secret needs to exist at all. A pipeline that reaches the cloud with OIDC has no long-lived key to leak.

### Investigate

The exposure window runs from the first push to the moment you revoked. Check the provider's logs for that window:

- **AWS:** CloudTrail event history, filtered by the access key id. Event history is per region, so check each region the key could reach.
- **Azure:** the activity log and the Microsoft Entra ID sign-in logs.
- **GitHub tokens:** your organization's audit log.

Look for calls from addresses you do not recognise, unusual regions, new users, keys or roles, and reads of data. If you find real use, this is now a security incident. Escalate it through your incident process.

```bash
# Revoke: every request signed with this key now fails
aws iam update-access-key --user-name ci-deployer \
  --access-key-id AKIAIOSFODNN7EXAMPLE --status Inactive

# Investigate: list recorded calls made with this key in the current region
aws cloudtrail lookup-events \
  --lookup-attributes AttributeKey=AccessKeyId,AttributeValue=AKIAIOSFODNN7EXAMPLE

# After every consumer uses the new secret, delete the old key
aws iam delete-access-key --user-name ci-deployer \
  --access-key-id AKIAIOSFODNN7EXAMPLE
```

### Clean history only when it is worth it

Cleaning comes after the investigation because the old commit is evidence. Rewriting is worth it when:

- a private repository is about to become public
- the content is sensitive in itself, for example personal data
- your policy requires removal

Otherwise, a revoked key in history is harmless, and leaving it is often the better choice. A rewrite has real costs: every commit hash changes, every teammate must re-clone, open pull requests break, and old clones and forks still hold the secret. On GitHub, cached views and pull request references may also keep it, and you may need to contact GitHub Support. Check the current GitHub documentation on removing sensitive data.

The tool to use is `git filter-repo`. It refuses to rewrite a repository that does not look freshly cloned, and it removes the `origin` remote as a safety catch.

```bash
git clone https://github.com/my-org/octo-app.git octo-app-clean
cd octo-app-clean

echo 'AKIAIOSFODNN7EXAMPLE==>REMOVED' > ../replacements.txt
git filter-repo --replace-text ../replacements.txt

git remote add origin https://github.com/my-org/octo-app.git
git push origin --force --all
git push origin --force --tags
```

This rewrites the branches in your clone. For a repository with many branches, follow the full procedure in the GitHub documentation.

### Close the alert with the right state

When you close a secret scanning alert, you choose a reason:

- **Revoked:** a real secret that no longer works. This is the right choice after this playbook.
- **False positive:** the match was never a secret.
- **Used in tests:** a value that only works in test code.
- **Won't fix:** you accept the risk for another reason.

Add a comment that links to the incident ticket. Closing a live leak as a false positive hides the risk from every report your team reads.

## Try it

Practise the history clean-up on a local repository with a fake key. You need Git and Python 3; a Codespace has both.

1. Install the tool: `pip install git-filter-repo`.
2. Create a practice repository with a leak and a "fix". If Git asks for your identity, set `user.name` and `user.email` first.

```bash
mkdir leak-drill && cd leak-drill
git init -b main
echo "app: demo" > config.yml
git add config.yml && git commit -m "Add config"
echo "aws_access_key_id = AKIAIOSFODNN7EXAMPLE" >> config.yml
git commit -am "Add key by mistake"
echo "app: demo" > config.yml
git commit -am "Remove key"
git log -p -S AKIAIOSFODNN7EXAMPLE --oneline
```

   The last command shows two commits: the one that added the key and the one that removed it. The key is still in history.
3. Make a fresh clone and rewrite it:

```bash
cd ..
git clone --no-local leak-drill leak-drill-clean
cd leak-drill-clean
echo 'AKIAIOSFODNN7EXAMPLE==>REMOVED' > ../replacements.txt
git filter-repo --replace-text ../replacements.txt
git log -p -S AKIAIOSFODNN7EXAMPLE --oneline
```

   The final command now prints nothing.
4. Run `git log --oneline` here and in `../leak-drill`. The hashes differ: every rewritten commit got a new one. Run `git remote -v` and see that `origin` is gone.
5. Clean up: `cd .. && rm -rf leak-drill leak-drill-clean replacements.txt`.

## Common mistakes

- Deleting the file or force pushing, then treating the secret as safe.
- Rewriting history before investigating, which destroys the evidence.
- Rotating the secret but missing one consumer, so a service fails later or keeps an old copy.
- Closing the alert as a false positive to make it disappear.
- Pasting the leaked value into a ticket or chat while reporting it.

## Key terms

- **Revoke:** make a secret stop working at the system that issued it.
- **Rotate:** replace a secret with a new one and update everything that uses it.
- **Consumer:** any system, pipeline or person that uses a secret.
- **Exposure window:** the time between the leak and the revocation.
- **git filter-repo:** a tool that rewrites Git history, for example to replace a string in every commit.
- **Alert state:** the reason recorded when you close a secret scanning alert.
