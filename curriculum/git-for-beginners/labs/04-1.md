# Lab: Create an SSH key and connect to GitHub

**Goal**

You will create an ed25519 SSH key in your Codespace, add the public key to your GitHub account, and test that GitHub recognises you over SSH.

**Where and cost**

- **Environment:** a GitHub Codespace on your `my-site` repository, plus the GitHub settings pages in the browser.
- **Time:** about 10 minutes.
- **Cost:** free. Codespaces includes a free monthly usage allowance on personal accounts. The amount can change, so check the current GitHub Codespaces billing documentation. Stop the Codespace when you finish.

**Before you start**

- You have finished the setup labs. You have a GitHub account with two-factor authentication, your noreply email address, and a `my-site` repository created from the course template.
- In the commands below, replace `<your-username>` with your GitHub username.

## Create an SSH key and add it to GitHub

1. Open your Codespace. In your browser, go to `github.com/codespaces`, find the Codespace for `my-site` and click its name. If you have no Codespace yet, open your `my-site` repository and click the green **Code** button. On the **Codespaces** tab, click **Create codespace on main**.
2. Open a terminal. Click the menu icon (three lines, top left), then **Terminal > New Terminal**. The terminal opens in `/workspaces/my-site`.
3. Check that Git knows who you are:

   ```bash
   git config --global user.name
   git config --global user.email
   ```

   You should see your name and your noreply address. If either line prints nothing, set it again as you did in the setup lab:

   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "<your-noreply-address>"
   ```

4. Generate an ed25519 key pair. The `-C` value is a label that helps you recognise the key later.

   ```bash
   ssh-keygen -t ed25519 -C "lab-codespace"
   ```

5. Answer the prompts:
   - `Enter file in which to save the key`: press **Enter** to accept `/home/codespace/.ssh/id_ed25519`.
   - `Enter passphrase`: press **Enter** twice to leave it empty. That is acceptable here only because you will delete this key at the end of this section's labs. On your own laptop, use a passphrase.

   You should see that your identification (private key) and public key were saved, followed by a fingerprint that starts with `SHA256:` and a small "randomart" picture.

6. Show the public key:

   ```bash
   cat ~/.ssh/id_ed25519.pub
   ```

   You see one line that starts with `ssh-ed25519` and ends with `lab-codespace`. Select the whole line and copy it. Copy only the `.pub` file. The file without `.pub` is your private key, and it must never leave the Codespace.

7. Add the key to your account in a new browser tab:
   - Click your profile picture (top right), then **Settings**.
   - In the left sidebar, under **Access**, click **SSH and GPG keys**.
   - Click **New SSH key**.
   - **Title:** `lab-codespace`
   - **Key type:** `Authentication Key`
   - **Key:** paste the line you copied.
   - Click **Add SSH key**. If GitHub asks you to confirm access with your password or two-factor code, do so.

   The key now appears in the **SSH keys** list with its `SHA256:` fingerprint. It should match the fingerprint `ssh-keygen` printed.

> Why not the CLI here? On your own machine, `gh ssh-key add ~/.ssh/id_ed25519.pub --title "lab-codespace"` does the same job. Inside a Codespace, though, the built-in token only has access to repositories, so it can't add keys to your account. Use the web page instead.

## Test the connection

1. Test SSH authentication:

   ```bash
   ssh -T git@github.com
   ```

2. The first time, SSH asks whether you trust the host `github.com` and shows its fingerprint. Compare it with the fingerprints on GitHub's documentation page "GitHub's SSH key fingerprints". If they match, type `yes` and press Enter.
3. Read the reply. It greets you by your username and says "You've successfully authenticated, but GitHub does not provide shell access." That message means it worked. The command exits with a non-zero status, which is normal for this test.

## If something goes wrong

- **`Permission denied (publickey)`** from `ssh -T`: the public key isn't on your account, or you pasted the private key. Check **Settings > SSH and GPG keys**, then run `cat ~/.ssh/id_ed25519.pub` again and compare.
- **The SSH connection times out:** some networks block port 22. GitHub documents SSH over the HTTPS port. Create `~/.ssh/config` with this content, then run `ssh -T git@github.com` again:

  ```text
  Host github.com
    Hostname ssh.github.com
    Port 443
    User git
  ```

**Check your work**

You are done when:

- **Settings > SSH and GPG keys** lists `lab-codespace`, and its fingerprint matches the one `ssh-keygen` printed.
- `ssh -T git@github.com` greets you by your username with "You've successfully authenticated".

**Clean up**

Stop the Codespace: go to `github.com/codespaces`, click the **...** menu next to your `my-site` Codespace and choose **Stop codespace**.

Keep the Codespace, the key files in `~/.ssh` and the `lab-codespace` key on your account: the next lab clones over SSH with them. You delete the key at the end of this section.
