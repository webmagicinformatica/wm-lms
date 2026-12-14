# Copilot across IDEs: what each editor supports

You learn a Copilot feature in one editor. Then you open a project in a different editor, type the same chat command, and nothing happens. Or a teammate who works in Neovim asks where the chat panel is. Both situations have the same cause. GitHub Copilot runs in many editors, but not every feature runs in every editor.

## What it is and why it matters

An IDE (integrated development environment) is the editor where you write code. Copilot reaches each IDE through an extension or plugin that GitHub builds or supports. Your GitHub account, your Copilot plan and your seat (the licence an organization assigns you) are the same in every editor. The features you see depend on the editor.

This matters in two places:

- **At work:** a team with mixed editors should only build a shared workflow on features every member actually has.
- **In the exam:** questions about Copilot features often depend on the surface. Knowing that features vary, and where to check, helps you rule out wrong options.

## The supported editors

The main editors GitHub supports are VS Code, Visual Studio, the JetBrains IDEs, Xcode, Eclipse, and Vim or Neovim. Feature support changes often, so treat this table as a guide and confirm details in the docs.

| Editor | How you get Copilot | What to expect |
|---|---|---|
| VS Code | GitHub's Copilot extension from the Marketplace; ready to use in a Codespace | The widest feature set; new features often appear here first |
| Visual Studio | Included in recent versions; you sign in with your GitHub account | Completions, chat and agent features; check the matrix for details |
| JetBrains IDEs (IntelliJ IDEA, PyCharm and others) | One GitHub Copilot plugin from the JetBrains Marketplace | Completions, chat and agent features; some VS Code-only parts are absent |
| Xcode | GitHub Copilot for Xcode, a separate app from GitHub that you enable as an Xcode extension | Completions and chat; agent features at their own stage |
| Eclipse | A plugin from the Eclipse Marketplace | Completions, chat and agent features at their own stage |
| Vim and Neovim | GitHub's `copilot.vim` plugin | Completions; the official plugin has no chat panel |

For the minimum supported version of each editor, check the current GitHub Docs and the editor's own documentation.

## How features differ: think in layers

It helps to picture Copilot features as layers:

1. **Code completions.** The grey ghost text you accept with Tab. Every supported editor has them.
2. **Chat.** VS Code, Visual Studio, JetBrains, Xcode and Eclipse have a chat panel. The official Vim plugin focuses on completions.
3. **Agent mode and MCP servers.** These have spread beyond VS Code, but each editor is at its own stage.
4. **Smaller details.** Chat participants, slash commands and references can vary. For example, the `@vscode` participant only makes sense in VS Code.

Some features first appear as **previews**. A preview can change or have limits. **General availability** means the feature is supported for everyday use. In an organization, an admin policy can decide whether members may use editor preview features.

## Why VS Code often comes first

Many new Copilot features have shown up in VS Code first. The other editors usually follow later, and not always with the same name or the same options. This is a pattern, not a rule. So do not assume: a feature you saw in VS Code may not exist yet in the editor your teammate uses.

## Worked example: a mixed team

Picture a team where one developer uses VS Code, another uses PyCharm, and a third uses Neovim.

| Same everywhere | Check per editor |
|---|---|
| Your account, plan and seat | Agent mode and MCP |
| Organization policies | Chat participants |
| Code completions | How content exclusions apply |

Code completions work for all three. Chat works for the first two. Agent mode, chat participants and even how content exclusions apply can differ, so check those per editor before you write team guidance around them.

The Neovim developer's setup is the simplest one, and it shows the base layer clearly. GitHub's plugin needs Node.js installed; check the plugin's README for the supported version. Clone it into the folder Neovim loads packages from:

```bash
git clone --depth=1 https://github.com/github/copilot.vim.git \
  ~/.config/nvim/pack/github/start/copilot.vim
```

For Vim, use `~/.vim/pack/github/start/copilot.vim` instead. Then, inside the editor, run:

```vim
:Copilot setup
```

It shows a one-time code and asks you to sign in on GitHub in your browser. Next, run:

```vim
:Copilot status
```

This confirms you are signed in and Copilot is on. From then on, suggestions appear as ghost text and you accept them with Tab. There is no chat panel, which is a fair picture of the official Vim plugin.

## Where to check what's current

Because this changes often, learn where to look instead of memorising a list:

- **GitHub Docs: the Copilot feature matrix.** It shows each feature against each editor. Search the docs for "Copilot feature matrix".
- **The GitHub changelog.** It announces when a feature reaches a new editor or leaves preview.
- **Release notes.** Your editor's release notes, and the notes for the Copilot extension or plugin, fill in the details.
- **Preview labels.** When a feature is marked preview, it may still change.

## Try it

1. Open GitHub Docs and search for "Copilot feature matrix".
2. Find the column for the editor you use most and for one other editor.
3. For code completions, chat and agent mode, note whether each is available and whether it is marked preview.
4. Optional: if you use Neovim, install `copilot.vim` with the command above, then run `:Copilot setup` and `:Copilot status`.
5. Clean up: if you installed the plugin only to try it, remove it with `rm -rf ~/.config/nvim/pack/github/start/copilot.vim` (or the `~/.vim` path for Vim). If you only read the docs, there is nothing to clean up.

## Exam tips

- Code completions are the feature every supported editor has. If a question asks what a mixed team can all rely on, start there.
- The official Vim and Neovim plugin provides completions, not a chat panel.
- New features often appear in VS Code first. If a question asks where a recent feature is most likely available, VS Code is the usual answer.
- Some participants are editor-specific: `@vscode` belongs to VS Code.
- Your plan, seat and organization policies follow your account into every editor; feature availability depends on the editor.

## Key terms

- **IDE:** integrated development environment, the editor where you write and run code.
- **Extension or plugin:** the add-on that brings Copilot into an editor.
- **Feature matrix:** the GitHub Docs page that lists Copilot features against each editor.
- **Preview:** an early release that may change or have limits.
- **General availability:** the stage where a feature is supported for everyday use.
- **`copilot.vim`:** GitHub's official Copilot plugin for Vim and Neovim.
