# Set up Copilot in VS Code, Codespaces and JetBrains

You open your editor, start typing a function and wait for a suggestion that never comes. When GitHub Copilot is silent, the cause is almost always one of three things. Copilot is not turned on for your account, it is not installed in your editor, or the editor is not signed in. Here you will fix all three. Then you will decide where Copilot should stay quiet.

## What setup involves

GitHub Copilot is an AI coding assistant. It reads the code around your cursor and suggests what could come next. Setup always follows the same path:

1. **Turn Copilot on for your GitHub account** on github.com.
2. **Add Copilot to your editor** as an extension or a plugin.
3. **Sign in from the editor**, so it knows which account and which plan to use.
4. **Choose where suggestions appear**, for example everywhere except your Markdown notes.

## Turn Copilot on for your account

On github.com, open your profile picture menu in the top right, choose **Settings**, and then **Copilot** in the left sidebar.

- If you have no Copilot plan yet, you can turn on **Copilot Free** there. It has monthly limits on completions and chat. The numbers change, so check GitHub's current plans page.
- If an organization already gives you a Copilot seat, you use that seat instead. Some options are then set by the organization, not by you.
- Verified students and teachers may qualify for a paid plan at no cost. Check the current GitHub documentation for the rules.

## Add Copilot to your editor

| Editor | How Copilot gets there | Signing in |
|---|---|---|
| VS Code | Extensions view, search for GitHub Copilot, install. Recent versions of VS Code also offer to set Copilot up for you. | Opens your browser |
| Codespaces | Normally already installed. If not, install it from the Extensions view. | Usually automatic, because the Codespace runs as you |
| JetBrains IDEs (IntelliJ IDEA, PyCharm and others) | Settings > Plugins > Marketplace, search for GitHub Copilot, install, restart the IDE | Opens your browser, may show a device code |

A **Codespace** is a cloud development environment that runs VS Code in your browser. Visual Studio, Xcode, Eclipse, and Vim or Neovim also have Copilot support. Features differ by editor, so check the current documentation for the feature list.

## Sign in and read the status icon

The editor asks you to sign in to GitHub and opens your browser. In the browser, you approve access for your account. JetBrains may show a short **device code** that you paste into the GitHub page. Then the browser hands control back to the editor, and Copilot is ready.

Now look for the **Copilot icon in the status bar** at the bottom of the window:

- A normal icon means Copilot is working.
- A crossed out or warning icon means it is signed out, disabled, or needs your attention.
- Clicking the icon opens a menu. In VS Code it shows your status and, on Copilot Free, how much of your monthly allowance you have used. It can also turn completions off for the current language or for all files.

## Control where Copilot suggests code

The status icon menu is the quick way. To make the choice permanent in VS Code, use the `github.copilot.enable` setting in `settings.json`. Open it from the Command Palette with **Preferences: Open User Settings (JSON)**.

```json
{
  "github.copilot.enable": {
    "*": true,
    "markdown": false,
    "plaintext": false
  }
}
```

The `*` key means every language is on by default. Each listed language overrides it. Here, Markdown and plain text get no completions.

- **User settings** apply everywhere you use that VS Code profile.
- **Workspace settings** live in a `.vscode/settings.json` file inside a repository and apply to that workspace only. A Codespace opened from the repository picks them up too.

JetBrains IDEs have a similar option in the GitHub Copilot plugin settings, where you can turn completions off for chosen languages.

## Your personal Copilot settings on github.com

The same **Settings > Copilot** page holds your personal Copilot settings. Examples include:

- whether to allow suggestions that match public code
- which models you can use
- whether your data may be used for product improvement

The exact list changes over time. If your seat comes from an organization, some of these are locked by its policies.

## Worked example: your first suggestion

Create a Python file and type a function name with type hints and a docstring:

```python
def slugify(title: str) -> str:
    """Turn a title into a lowercase, hyphen-separated slug."""
```

After a moment, grey text appears after the cursor. This is **ghost text**. For example:

```python
    return "-".join(title.lower().split())
```

- **Tab** accepts the suggestion. **Escape** dismisses it.
- Hover over the suggestion to see a small toolbar, or press **Alt+]** for the next option and **Alt+[** for the previous one. On a Mac, use **Option** instead of Alt.

Read the suggestion before you keep it. This one is short and easy to check, but you are still the one who owns it.

## Try it

Codespaces includes free monthly usage for personal accounts. Check the current pricing page, and stop your Codespace when you finish.

1. On github.com, create a new repository named `copilot-setup-test` and tick **Add a README file**.
2. Go to **Settings > Copilot** and turn on Copilot Free, or confirm the plan you already have.
3. In the repository, choose **Code > Codespaces > Create codespace on main**.
4. Find the Copilot icon in the status bar. Sign in if the editor asks.
5. Create `utils.py` and type the `slugify` signature and docstring from the worked example. Accept the suggestion with Tab, then try **Alt+]** on a new suggestion.
6. Click the status icon and turn off completions for Markdown. Open `README.md`, type a sentence and confirm no ghost text appears. Turn completions back on.
7. Clean up: open github.com/codespaces, choose **...** next to your Codespace and **Delete**. If you do not need the repository, delete it from **Settings > General > Danger Zone**.

## Exam tips

- Personal Copilot settings, including Copilot Free, live on github.com under **Settings > Copilot**, not in the editor.
- The status bar icon is the first place to check when suggestions stop: signed out, disabled for this language, or a problem.
- To silence one language, disable completions for that language. Turning Copilot off for your account stops it everywhere.
- `github.copilot.enable` uses `*` as the default and per-language overrides. Workspace settings apply to one repository only.
- A Copilot seat from an organization replaces Copilot Free, and organization policies can lock personal options.

## Key terms

- **Copilot Free**: the no-cost Copilot plan for personal accounts, with monthly limits.
- **Ghost text**: the grey inline suggestion shown at your cursor.
- **Status icon**: the Copilot icon in the editor's status bar that shows whether Copilot is working.
- **Device code**: a short code you paste into a GitHub page to approve an editor's sign-in.
- **Workspace settings**: editor settings stored in the repository, applied to that workspace only.
- **Codespace**: a cloud development environment that runs VS Code in your browser.
