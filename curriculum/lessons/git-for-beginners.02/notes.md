# Just enough terminal for Git

A Git tutorial says "run this in your project folder". You open a terminal, see a blinking cursor, and you are not sure which folder you are in. You do not need to be a command line expert to use Git. You need a handful of commands and two shortcuts. This page covers exactly those.

## What a terminal is, and why Git uses it

A **terminal** is a window where you type commands instead of clicking. The program inside it that reads and runs your commands is called a **shell**. Common shells are bash, zsh and PowerShell.

Git was built for the command line. Every Git feature works there, and what you learn applies on any computer. Most Git commands act on the repository you are standing in, so before you run any of them, the terminal has to be in the right folder. The first skill is simple: know where you are, see what is there, and move around.

## Where am I? `pwd`

`pwd` means **print working directory**. It prints the full path of the folder you are in right now. In a Codespace for `my-site`, it prints:

```bash
pwd
```

The output is `/workspaces/my-site`, because Codespaces puts your repository under `/workspaces`. Whenever you feel lost, run `pwd`.

## What is here? `ls` and `ls -la`

`ls` lists the contents of the current folder. On its own it shows names like `index.html`, but not everything.

| Command | What it shows |
|---|---|
| `ls` | Visible files and folders |
| `ls -l` | A long listing: permissions, size, date |
| `ls -a` | All entries, including hidden ones, plus `.` (this folder) and `..` (the folder above) |
| `ls -la` | Both together: long listing of everything |

On Linux and macOS, any name that starts with a dot is **hidden** by convention. That is why the `.git` folder does not appear with plain `ls`. Git for Windows also marks `.git` as hidden.

The `.git` folder is where Git keeps your repository's whole history. It is hidden so you do not change it by accident. If you delete it, the folder stops being a repository and the local history is gone (copies on GitHub are not affected). Leave it alone.

## Moving and making folders: `cd` and `mkdir`

`cd` means **change directory**.

```bash
cd my-site        # step into a folder
cd ..             # go up one level
cd                # go to your home folder
cd ~/projects     # ~ is short for your home folder
```

Two dots (`..`) always mean the folder one level up. One dot (`.`) means the current folder.

`mkdir` **makes a directory**:

```bash
mkdir notes
mkdir -p drafts/2026/pages   # -p creates any missing parent folders
```

If a name contains spaces, put it in quotes: `cd "my notes"`. Many people avoid spaces in folder names for this reason.

## Opening files: `code`

The `code` command opens files and folders in VS Code:

```bash
code index.html   # open one file
code .            # open the current folder
```

In a Codespace, `code` is ready to use and opens the file in the editor tab. On a laptop, it works once VS Code's `code` command is on your **path**, the list of folders the shell searches for programs. If the shell says it cannot find `code`, check the VS Code documentation for your operating system.

## Typing less: tab completion and history

- **Tab completion**: type the first few letters of a file or folder name and press Tab. The shell completes it. In bash, if several names match, press Tab twice to list them. This also prevents typing mistakes in long paths.
- **Up arrow**: brings back your previous commands one at a time. Press Enter to run one again, or edit it first.
- **Ctrl+R**: search your command history. Start typing part of an old command.
- **`history`**: prints the list of recent commands.

## Which terminal?

| Where | Terminal and shell | Notes |
|---|---|---|
| Windows | Git Bash (installed with Git for Windows) | Same commands as Linux and macOS |
| Windows | PowerShell | Own commands, with aliases such as `ls`, `cd`, `pwd`; `ls -la` fails, use `ls -Force` for hidden items |
| macOS | Terminal app, zsh by default | Same commands as this page |
| Linux | Your distribution's terminal, usually bash | Same commands as this page |
| Codespaces | Built-in terminal, usually bash | Git is preinstalled |

The `git` commands themselves are the same in every terminal. If you use Windows and want to follow the course exactly, use Git Bash or a Codespace.

## Worked example

In a Codespace for `my-site`:

```bash
pwd
ls -la

mkdir drafts
cd drafts
cd ..

code index.html
code .
```

1. `pwd` confirms you are in `/workspaces/my-site`.
2. `ls -la` lists everything, including `.git`.
3. `mkdir drafts` creates a folder, `cd drafts` steps into it, and `cd ..` steps back out.
4. `code index.html` opens the page in the editor, and `code .` opens the whole folder.

## Try it

These steps use bash or zsh: a Codespace, Git Bash, or the macOS or Linux terminal.

1. Open a terminal. In a Codespace for `my-site`, use the Terminal panel.
2. Run `pwd` and read the path.
3. Run `ls`, then `ls -la`. In your repository folder, find `.git` in the second list.
4. Go home and make a practice folder: `cd ~` then `mkdir -p terminal-practice/pages`.
5. Run `cd terminal-practice`, then `ls`. You should see `pages`.
6. Type `cd pa` and press Tab. The shell completes `pages`. Press Enter, run `pwd`, then `cd ..`.
7. Run `code notes.txt`, type a line, and save. Run `ls` to see the new file.
8. Press the up arrow a few times to see your earlier commands, then run `history`.
9. Clean up: run `cd ~` then `rm -r terminal-practice`. `rm -r` deletes the folder and everything in it permanently, so type the name carefully. If you used a Codespace, stop it at github.com/codespaces.

## Common mistakes

- **Running Git in the wrong folder.** The message `fatal: not a git repository` usually means you are outside your repository. Run `pwd`, then `cd` into the right folder.
- **Thinking `.git` is missing.** Plain `ls` skips names that start with a dot. Use `ls -la`.
- **Deleting or editing `.git` by hand.** This can destroy your local history.
- **Using bash options in PowerShell.** `ls -la` fails there; use `ls -Force`, or switch to Git Bash.
- **Forgetting quotes around names with spaces.** `cd my notes` fails; `cd "my notes"` works.

## Key terms

- **Terminal**: a window for typing commands.
- **Shell**: the program that reads and runs commands (bash, zsh, PowerShell).
- **Working directory**: the folder the shell is in now, shown by `pwd`.
- **Hidden file**: on Linux and macOS, any name that starts with a dot.
- **Path**: the location of a file or folder, such as `/workspaces/my-site`; also the list of folders the shell searches for programs.
- **Tab completion**: the shell finishing a name when you press Tab.
