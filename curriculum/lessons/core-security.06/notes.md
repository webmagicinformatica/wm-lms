# Secrets: what not to hard-code, and where to keep them

Picture a developer who needs a database password for an app. They paste it into a settings file, the app works, and the file is committed. Months later, the same file sits on laptops, in backups, in old branches and in build artifacts. Nobody can say who has seen the password. Changing it now means a code change and a deploy.

This page covers three things. First, what counts as a secret. Second, why hard-coding a secret causes trouble. Third, where secrets should live instead.

## What counts as a secret

A secret is any value that proves identity or grants access. If someone else holds it, they can act as you or as your app.

- **Passwords**, including database connection strings, which often carry a username and password inside them
- **API keys and access tokens** for cloud services, payment providers or your own internal tools
- **Private keys and certificates**, such as the key behind a TLS certificate or an SSH key used for deployments
- **Signing keys and webhook secrets**, which let another system trust that a message really came from you

Not every setting is a secret, so it helps to sort them:

| | Configuration | Secret |
|---|---|---|
| Examples | Region, port, feature flags | Passwords, keys, tokens |
| In the repository | Fine to commit | Never |
| In logs | Fine to print | Masked, never logged |
| Changing it | With a normal deploy | Rotated without new code |

## Why hard-coding hurts

Hard-coding means writing the secret's value directly into source code or a committed config file. It feels harmless, especially in a private repository. But it causes four problems:

- **Every copy carries it.** Each clone, fork, backup and build artifact holds the value, and each copy has its own access rules.
- **History keeps it.** Deleting the line later does not remove it. Version control keeps the old value in its history.
- **Rotation is painful.** Changing the value needs a code change, a review and a deploy, so teams put it off.
- **One value everywhere.** The same secret tends to end up in development, testing and production.

## Where secrets should live

The better home is a **secrets manager**: a service built to store secrets. Examples include HashiCorp Vault, AWS Secrets Manager, Azure Key Vault and Google Cloud Secret Manager. A secrets manager gives you:

- **One source of truth.** The value lives in one place, encrypted at rest, instead of being copied into every repository.
- **Access control.** Each app or person can read only the secrets they need.
- **An audit log** of every read.
- **Rotation and versions.** You change the value in one place, and the next fetch returns the new one. Most secrets managers also keep earlier versions.

You will meet a few other places too:

| Place | Good for | Watch out for |
|---|---|---|
| CI platform secret store | Values a pipeline needs at run time; masked in logs | Copies in many repositories drift apart |
| Kubernetes Secret | Delivering a value to pods | Stored base64-encoded, which is not encryption; encryption at rest must be configured on the cluster |
| Environment variable | Delivering a value to a process | A delivery route, not storage; values can appear in debug output |

## How the app gets a secret without another secret

If the app needs a password to read the password, you have only moved the problem. Instead, the app uses a **workload identity**, such as a cloud role or a managed identity, to prove who it is.

1. The app or pipeline proves its identity to the secrets manager.
2. The secrets manager checks that identity against its access rules.
3. It hands the value over at start-up (for an app) or at run time (for a pipeline), usually as an environment variable or a mounted file.
4. The app connects to the database. The password never touched the code, the repository or the build.

In a pipeline, the CI platform masks the fetched value in the logs.

## Worked example: moving a password out of code

Before, the value is in the code:

```python
db_password = "example-not-real"
```

After, the code only names it:

```python
import os

db_password = os.environ["DB_PASSWORD"]
```

The repository now holds a name, not a value. If the variable is missing, `os.environ[...]` raises a `KeyError` and the app stops, instead of running with a bad value.

Now give the value a home. With Vault, you store it once under a path, then fetch one field at start-up:

```bash
vault kv put -mount=secret myapp db_password=example-not-real

export DB_PASSWORD="$(vault kv get -mount=secret -field=db_password myapp)"
python3 app.py
```

Nothing is written to a file, and nothing goes into the repository. Other secrets managers follow the same pattern with their own command line tools: store once, fetch at run time, and let access rules decide who can read.

## Try it

This runs on your own machine at no cost. The Vault dev server keeps everything in memory and is only for learning, never for real secrets.

1. Install the Vault CLI using the official HashiCorp installation instructions for your operating system.
2. In a first terminal, run `vault server -dev` and leave it running. It prints the address and a Root Token.
3. In a second terminal, point the CLI at the dev server. Replace the placeholder with the Root Token value that was printed:

```bash
export VAULT_ADDR='http://127.0.0.1:8200'
export VAULT_TOKEN='paste-the-root-token-here'
```

4. Create `app.py`:

```python
import os

db_password = os.environ["DB_PASSWORD"]
print(f"Password loaded, length {len(db_password)}")
```

5. Store the secret: `vault kv put -mount=secret myapp db_password=example-not-real`. The output shows metadata including version 1.
6. Fetch and run:

```bash
export DB_PASSWORD="$(vault kv get -mount=secret -field=db_password myapp)"
python3 app.py
```

You should see `Password loaded, length 16`.
7. Rotate it with no code change: run `vault kv put -mount=secret myapp db_password=example-rotated`, then repeat step 6. You should now see `length 15`.
8. Clean up: press Ctrl+C in the first terminal to stop the dev server (its in-memory data is gone), run `unset DB_PASSWORD VAULT_TOKEN VAULT_ADDR` in the second terminal, and delete `app.py`.

## Common mistakes

- Treating a private repository as a safe place for secrets. Every clone, fork and backup still carries the value.
- Deleting a committed secret and assuming it is gone. It stays in version control history.
- Treating environment variables or base64-encoded Kubernetes Secrets as protection. They are delivery routes, not storage.
- Printing a secret while debugging, so it ends up in logs.
- Using one secret for development, testing and production.
- Reading the secrets manager with another hard-coded secret instead of a workload identity.

## Key terms

- **Secret**: a value that proves identity or grants access.
- **Hard-coding**: writing a secret's value into source code or a committed config file.
- **Secrets manager**: a service that stores secrets in one place, with access control, an audit log, rotation and versions.
- **Rotation**: replacing a secret's value with a new one.
- **Workload identity**: an identity, such as a cloud role or managed identity, that an app or pipeline uses to prove who it is without a stored secret.
