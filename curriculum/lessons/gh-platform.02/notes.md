# Install and configure Git on Windows, macOS, Linux and in Codespaces

You sit down at a new laptop, or open a fresh cloud workspace, and make your first commit. Later you notice that the commit shows the wrong author, or a personal email address that anyone can read. A few minutes of setup prevents this.

Git reads its settings every time you commit. You set your identity and defaults once per machine, and every repository on that machine uses them.

## Install Git

Git is a free, open-source tool. How you install it depends on your system.

| System | How to install | Notes |
|---|---|---|
| Windows | Git for Windows from git-scm.com, or `winget install --id Git.Git -e --source winget` | Includes Git Bash, a terminal for running Git commands |
| macOS | `xcode-select --install`, or `brew install git` if you use Homebrew | The Xcode command line tools include Git |
| Debian, Ubuntu | `sudo apt update` then `sudo apt install git` | Uses your distribution's package manager |
| Fedora, Red Hat | `sudo dnf install git` | Uses your distribution's package manager |
| GitHub Codespaces | Nothing to install | Git is preinstalled |

Then check the result:

```bash
git --version
```

If Git prints a version number, it is installed. If you see "command not found", open a new terminal window so it picks up the updated path, and try again.

### Codespaces

GitHub Codespaces is a development environment that runs in the cloud and opens in your browser. Git is already installed. Your name and email may already be filled in from your GitHub account, but check them with the commands below before you rely on them.

## Tell Git who you are

Every commit records an author name and email. Without them, Git either stops and asks you to set them, or guesses from your computer's details, which is rarely what you want.

```bash
git config --global user.name "Asha Rao"
git config --global user.email "12345678+octo-dev@users.noreply.github.com"
```

Replace both values with your own. The name is free text, often the name on your GitHub profile. The email matters more: it is stored in every commit, and anyone who can see the repository can read it.

GitHub gives you a private **noreply** address for this. Open **Settings > Emails**, turn on **Keep my email addresses private**, and copy the address shown there. It has the form `ID+USERNAME@users.noreply.github.com`, and commits made with it still link to your profile. On the same page you can also turn on **Block command line pushes that expose my email**.

To check a value, run the same command without a value:

```bash
git config --global user.name
git config --global user.email
```

## Two useful defaults

```bash
git config --global init.defaultBranch main
git config --global core.editor "code --wait"
```

- `init.defaultBranch` names the first branch in every new repository. `main` matches the default on GitHub.
- `core.editor` is the editor Git opens for commit messages. `code --wait` opens VS Code and makes Git wait until you close the file. Without `--wait`, the command returns at once, Git finds an empty message and stops the commit. This needs the `code` command on your path; a Codespace already has it.

## Line endings

Text files end each line with invisible characters. Windows uses two, carriage return and line feed (**CRLF**). macOS and Linux use only the line feed (**LF**). When a team mixes systems without care, every line of a file can look changed in a diff, even though nobody touched it.

Two tools handle this:

- **`core.autocrlf`** is a setting on your own machine. Use `true` on Windows (Git converts to LF when you commit and to CRLF when you check out). Use `input` on macOS and Linux (Git converts CRLF to LF when you commit, and changes nothing on checkout). The Git for Windows installer usually asks about this and sets it for you.
- **`.gitattributes`** is a file you commit with the project, so its rules apply to everyone who clones it. Where it sets a rule for a file, that rule takes priority over `core.autocrlf`.

```bash
git config --global core.autocrlf input
```

That is the macOS and Linux value; use `true` on Windows. A typical `.gitattributes`:

```
* text=auto
*.sh text eol=lf
*.bat text eol=crlf
*.png binary
```

`text=auto` lets Git detect text files and store them with LF. Shell scripts always get LF, Windows batch files always get CRLF, and images are never converted.

## Config levels

Git reads settings from three levels:

| Level | Option | Where it lives | Applies to |
|---|---|---|---|
| System | `--system` | A file in Git's install location, such as `/etc/gitconfig` | Every user on the computer |
| Global | `--global` | `~/.gitconfig` in your home folder | All your repositories |
| Local | `--local` | `.git/config` inside the repository | That repository only |

When a setting appears at more than one level, the most specific one wins: local beats global, and global beats system. This is useful when one repository needs a work email while everything else uses your personal one. If you run `git config` with no level option inside a repository, it writes to the local level.

## Worked example: where does each value come from?

Inside a repository in a Codespace, run:

```bash
git config --list --show-origin
```

Part of the output looks like this (your paths will differ):

```
file:/home/codespace/.gitconfig   user.name=Asha Rao
file:/home/codespace/.gitconfig   init.defaultbranch=main
file:.git/config                  core.bare=false
```

Each line starts with the file that holds the setting, then the name and value. Values from `.gitconfig` in your home folder are global. Values from `.git/config` are local to this repository. Git prints setting names in lowercase, so `init.defaultBranch` appears as `init.defaultbranch`. A Codespace may also add extra lines, such as a credential helper.

## Try it

1. Open a terminal on your computer, or open any repository in a Codespace, and run `git --version`.
2. Set your name, your noreply email, `init.defaultBranch main` and `core.editor "code --wait"`, each with `--global`.
3. Create a test repository: `mkdir config-test && cd config-test && git init`. Run `git status`; it should say `On branch main`.
4. Set a local email: `git config --local user.email "test@example.com"`. Run `git config user.email`; it prints the local value.
5. Run `git config --list --show-origin` and find both email lines and the files they come from.
6. Clean up: `cd .. && rm -rf config-test`. If you used a Codespace, stop it at github.com/codespaces.

## Common mistakes

- Committing with a personal email you did not mean to publish. Changing the setting later does not change commits you already made.
- Setting `core.editor` to `code` without `--wait`, so every commit stops with an empty message.
- Setting `core.autocrlf true` on macOS or Linux, which gives you CRLF files on checkout.
- Leaving out `--global` and wondering why a setting works in only one repository.
- Assuming a Codespace has the right email without checking.

## Key terms

- **Git config**: the settings Git reads, stored in plain text files.
- **Config level**: system, global or local; the most specific level wins.
- **Noreply address**: a private email address from GitHub that you can use in commits.
- **Default branch**: the first branch `git init` creates, set by `init.defaultBranch`.
- **CRLF and LF**: the Windows and the macOS and Linux line endings.
- **.gitattributes**: a committed file of rules per file pattern, including line endings.
