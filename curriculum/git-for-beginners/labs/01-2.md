# Lab: Configure Git in a Codespace

**Goal**

You will open `my-site` in a Codespace, a ready-made development computer that runs in your browser. Then you will tell Git your name, your noreply email, your default branch name and your editor, and read each value back.

**Where and cost**

- **Where:** GitHub Codespaces, in your web browser. You don't need to install anything on your own computer.
- **Time:** about 10 minutes.
- **Cost:** free. Codespaces includes a free monthly allowance for personal accounts. Check the current Codespaces billing documentation for the exact amount. A running Codespace uses that allowance, so you will stop it at the end.
- **Money warning:** if you have never added a payment method to GitHub, you can't be charged for Codespaces. If you have added one, check your billing settings before you start so that usage can't go past the free allowance without you knowing.

**Before you start**

Continue from **Lab: Create and secure your GitHub account**. You need your `my-site` repository and the noreply address you copied.

## Open `my-site` in a Codespace

1. On the `my-site` repository page, select the green **<> Code** button.
2. Select the **Codespaces** tab, then **Create codespace on main**.
3. A new browser tab opens with VS Code running in the browser. The first start can take a minute or two.
4. When it's ready, find the **Terminal** panel at the bottom. If you can't see it, open the menu (the three-line icon at the top left) and select **Terminal > New Terminal**.
5. Check where you are:

   ```bash
   pwd
   ```

   You should see `/workspaces/my-site`. Codespaces has already cloned your repository there, and Git is already installed.

## Configure Git

You'll set four values at the **global** level. That is your user account on this machine, and these values apply to every repository on it.

1. Run these commands. Replace the name with your own name and the email with the noreply address you copied:

   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "12345678+your-username@users.noreply.github.com"
   git config --global init.defaultBranch main
   git config --global core.editor "code --wait"
   ```

   Each command prints nothing when it works.
   - `user.name` and `user.email` are written into every commit you make.
   - `init.defaultBranch main` names the first branch `main` in any new repository you create with `git init`.
   - `core.editor "code --wait"` makes Git open VS Code when it needs you to write a message. `--wait` tells Git to wait until you close that tab.
2. Read each value back:

   ```bash
   git config --global user.name
   git config --global user.email
   git config --global init.defaultBranch
   git config --global core.editor
   ```

   You should see your name, your noreply address, `main` and `code --wait`.
3. Check the identity Git will actually use for your next commit:

   ```bash
   git var GIT_AUTHOR_IDENT
   ```

   You should see your name and noreply address in angle brackets, followed by a timestamp and a time zone. If the email is different from the one you set, an environment variable is overriding it. Run `env | grep GIT_` to see which one.
4. Test the editor setting:

   ```bash
   git config --global --edit
   ```

   Your global config file opens as a tab in VS Code, and the terminal waits. Look at the four values, then close the tab without changing anything. The terminal prompt comes back.

A Codespace's global settings stay with that Codespace, including when you stop and start it. A new Codespace starts without them. If you want them everywhere, you can set up a dotfiles repository later under **Settings > Codespaces > Dotfiles**.

**Check your work**

In the Codespace terminal, run:

```bash
git config --global --list
```

You're done when it shows `user.name=` with your name, `user.email=` with your noreply address ending in `@users.noreply.github.com`, `init.defaultbranch=main` and `core.editor=code --wait`.

**Clean up**

Stop the Codespace so that it stops using your free allowance:

1. Go to `https://github.com/codespaces`.
2. Find the Codespace for `my-site`, select the **...** (three dots) menu next to it, then select **Stop codespace**.
3. Alternatively, inside the Codespace, open the Command Palette (`Ctrl+Shift+P` on Windows and Linux, `Cmd+Shift+P` on macOS) and run **Codespaces: Stop Current Codespace**.

Keep the stopped Codespace, not deleted: the next lab continues in it, and your Git settings are saved there.
