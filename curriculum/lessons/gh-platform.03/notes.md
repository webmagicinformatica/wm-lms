# Authenticate to GitHub: HTTPS tokens, SSH keys and gh auth login

You clone a repository, make a change and run `git push`. Git asks for a username and password. You type them carefully, and GitHub replies that authentication failed. Your password is correct. GitHub simply does not accept it for Git.

This page covers the common ways to authenticate so you can push and pull from any machine without a prompt:

- HTTPS with a credential helper or a token
- SSH keys
- the GitHub CLI doing the setup for you

## Why account passwords don't work

GitHub no longer accepts your account password for Git operations over HTTPS. A password is too powerful for this job:

- If it leaks from a script or a shared machine, someone gets your whole account.
- It cannot be limited to one repository or to a few permissions.
- It has no expiry date.

GitHub expects something narrower instead: a token or a browser sign-in over HTTPS, or a key pair over SSH. The remote URL decides which one Git uses:

| Remote URL | Protocol | Credential |
|---|---|---|
| `https://github.com/my-org/octo-app.git` | HTTPS | Browser sign-in through a helper, or a token |
| `git@github.com:my-org/octo-app.git` | SSH | Your SSH key |

## HTTPS with a credential helper

Git does not store logins itself. It hands that job to a **credential helper**, a small program that supplies a login whenever Git needs one.

**Git Credential Manager (GCM)** is a common choice. It is included with Git for Windows and can be installed on macOS and Linux (see the GCM documentation for your system). On your first push, it opens a browser so you can sign in to GitHub. It then saves the result in your operating system's credential store, such as Windows Credential Manager or the macOS keychain. Later pushes don't prompt.

### Fine-grained personal access tokens

On a server, or anywhere without a browser, use a **fine-grained personal access token**. Create one at **Settings > Developer settings > Personal access tokens > Fine-grained tokens**. You choose:

- which repositories it can reach (only the ones you need)
- which permissions it has (to push code: **Contents: Read and write**)
- when it expires

When Git asks for a password, paste the token. Treat it like a password: never commit it or share it. Organizations can require approval for fine-grained tokens. Older "classic" tokens still exist but are broader, so prefer fine-grained ones.

## Worked example: SSH on a laptop

SSH uses a **key pair**: a private key that never leaves your machine, and a public key you give to GitHub.

1. Create the key. Press Enter to accept the default file and set a passphrase when asked. The `-C` comment is only a label.

```bash
ssh-keygen -t ed25519 -C "you@example.com"
```

This creates `~/.ssh/id_ed25519` (private) and `~/.ssh/id_ed25519.pub` (public).

2. Load the key into the SSH agent, so you type the passphrase once per session:

```bash
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519
```

3. Print the public key and copy the whole line:

```bash
cat ~/.ssh/id_ed25519.pub
```

4. On GitHub, open **Settings > SSH and GPG keys > New SSH key**. Title: `work-laptop`. Key type: **Authentication Key**. Paste the key and select **Add SSH key**.

5. Test the connection:

```bash
ssh -T git@github.com
```

The first time, SSH shows GitHub's host key fingerprint. Compare it with the fingerprints published in GitHub's documentation, then type `yes`. You should see a short greeting with your username, saying you have authenticated but GitHub does not provide shell access. That means it worked.

6. Point an existing repository at the SSH URL:

```bash
git remote set-url origin git@github.com:my-org/octo-app.git
git remote -v
```

`git remote -v` now lists the `git@github.com:` URL for fetch and push.

## Let gh auth login do it

The GitHub CLI (`gh`) can do this setup for you:

```bash
gh auth login
```

It asks which host to use (GitHub.com), your preferred protocol for Git (HTTPS or SSH), and whether to authenticate Git with your GitHub credentials (answer yes). You then sign in through the browser with a one-time code. With HTTPS, `gh` becomes Git's credential helper. With SSH, it can create and upload a key. Check the result at any time:

```bash
gh auth status
```

## In a Codespace

A GitHub Codespace comes with authentication already set up. It has a token that, by default, is scoped to the repository you created the Codespace from, so `git push` works with no setup. For access to other repositories, see the Codespaces documentation.

## Signed commits and the Verified badge

Authentication proves who **pushed**. It does not prove who **wrote** a commit, because anyone can set any `user.name` and `user.email`. A **signed commit** carries a cryptographic signature. When GitHub can check it against a key on your account, it shows a **Verified** badge.

You can sign with GPG, SSH or S/MIME keys. For SSH, add your public key on GitHub again with Key type: **Signing Key**, then run:

```bash
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
```

Commits you make in the GitHub web interface are signed by GitHub and show Verified too.

## HTTPS or SSH?

| | HTTPS | SSH |
|---|---|---|
| Setup | Browser sign-in or a token | A key pair on each machine |
| Networks | Works almost everywhere | Some networks block the SSH port |
| Renewal | Tokens may expire | No expiry date to track |

Many people use HTTPS with a credential helper on laptops, and SSH keys or tokens on servers. Either way, you never type your account password.

## Try it

1. Run `ssh-keygen -t ed25519 -C "you@example.com"` and set a passphrase.
2. Add the `.pub` key under **Settings > SSH and GPG keys > New SSH key**.
3. Run `ssh -T git@github.com` and confirm the greeting shows your username.
4. In one of your repositories, run `git remote set-url origin git@github.com:my-org/octo-app.git`, replacing `my-org/octo-app` with your account and repository name. Make a small commit and run `git push`. No password prompt should appear.
5. Clean up: on a shared or temporary machine, delete the key on GitHub (**Settings > SSH and GPG keys > Delete**) and remove the `~/.ssh/id_ed25519` files. Switch the remote back with `git remote set-url` if you prefer HTTPS.

## Common mistakes

- Typing your account password at the Git prompt. It always fails.
- Adding an SSH key but leaving the remote on an `https://` URL, so Git still asks for a login.
- Pasting the private key into GitHub instead of the `.pub` file.
- Giving a token every repository and a long life. Scope it narrowly.
- Assuming your login proves authorship. Only signed commits get the Verified badge.

## Key terms

- **Credential helper**: a program that supplies stored logins to Git.
- **Git Credential Manager**: a credential helper that signs in through the browser and stores the result in the OS credential store.
- **Fine-grained personal access token**: a token limited to chosen repositories, permissions and an expiry date.
- **SSH key pair**: a private key kept on your machine and a public key shared with GitHub.
- **Host fingerprint**: a short value that identifies GitHub's SSH server, checked on first connection.
- **Signed commit**: a commit with a cryptographic signature that GitHub can mark as Verified.
