# Git aliases and settings that save time

You type `git log --oneline --graph --all` many times a day. Your first push on every new branch stops with a message that the current branch has no upstream branch. Branches that teammates deleted on GitHub still show up in `git branch -r`. Each of these is small, but together they slow you down. A handful of Git settings, set once, remove most of this friction.

## Where these settings live

Git reads settings at three levels: system, global and local. Everything here goes in your **global** configuration, the `.gitconfig` file in your home folder. It applies to every repository you use on that machine. You set a value with `git config --global`.

```bash
git config --global --list               # everything you have set
git config --global --get-regexp alias   # only your aliases
git config --global --unset alias.st     # remove one setting
```

The settings come in two kinds:

- **Aliases**: short names for commands you type often.
- **Defaults**: values that change how Git behaves when you push, fetch, merge or commit.

## Aliases for commands you type often

```bash
git config --global alias.lg "log --oneline --graph --all --decorate"
git config --global alias.st "status -sb"
```

- `git lg` shows the history with one line per commit, the branch graph, every branch and their names.
- `git st` shows the status in short form (`-s`), with a top line (`-b`) that shows your branch and how far it is ahead of or behind its upstream.

Git expands the alias into the full command, then runs it. You can still add options: `git lg -5` shows only the last five commits.

One rule to know: an alias cannot replace a built-in command. If you create an alias called `status`, Git ignores it and runs the real `status`.

### Git alias vs shell alias

You may also see shell aliases, such as `alias gl='git log'` in a startup file. They are a different thing.

| | Git alias | Shell alias |
|---|---|---|
| You type | `git lg` | `gl` |
| Stored in | `.gitconfig` | your shell's startup file, such as `~/.bashrc` |
| Works in | any shell that runs Git | only that shell |

## Settings that smooth pushing and fetching

```bash
git config --global push.autoSetupRemote true
git config --global fetch.prune true
git config --global rerere.enabled true
```

| Setting | What it does |
|---|---|
| `push.autoSetupRemote true` | The first `git push` on a new branch creates it on `origin` and sets the upstream, as if you had typed `git push -u origin <branch>`. |
| `fetch.prune true` | Every fetch (and so every pull) removes remote-tracking branches, such as `origin/feature/login`, that were deleted on the remote. Your local branches are not touched. |
| `rerere.enabled true` | Short for "reuse recorded resolution". Git records how you resolve a conflict and reapplies that resolution if the same conflict comes back, for example when you rebase the same branch again. |

A few details:

- `push.autoSetupRemote` needs a recent version of Git. An older Git accepts the setting (`git config` stores any key) but ignores it. If nothing changes, check `git --version` and update Git.
- With `fetch.prune`, you still delete your own merged local branches with `git branch -d`.
- With `rerere`, Git fills in the resolution, but you still review the file and stage it with `git add`. The recorded resolutions are kept in `.git/rr-cache`.

## Settings that help while you work

```bash
git config --global commit.verbose true
git config --global help.autocorrect prompt
```

**commit.verbose**: when Git opens your editor for a commit message, it shows the full diff of what you are committing below the message. The diff sits under a "scissors" line, and Git leaves it out of the message. It only helps when you write the message in the editor, not with `git commit -m`.

**help.autocorrect**: when you mistype a command, such as `git stauts`, Git normally only prints a suggestion. The value changes that:

- `prompt` (in recent versions of Git): Git asks whether to run the suggested command.
- a positive number: Git waits that many tenths of a second, then runs the suggestion. `10` means one second.
- `0`: only show the suggestion. This is the default behaviour.

`prompt` is a safe choice, because nothing runs until you answer.

## A prompt that shows the current branch

Seeing your branch before every command prevents commits on the wrong branch. In a Codespace and in Git Bash on Windows, the default prompt already shows it. For bash on Linux or macOS, Git provides a script called `git-prompt.sh` with a function named `__git_ps1`. Download it:

```bash
curl -o ~/.git-prompt.sh \
  https://raw.githubusercontent.com/git/git/master/contrib/completion/git-prompt.sh
```

Then add these two lines to the end of `~/.bashrc` and run `source ~/.bashrc`:

```bash
source ~/.git-prompt.sh
PS1='\w$(__git_ps1 " (%s)")\$ '
```

The first line loads the script. The second puts the current folder, then the branch name in brackets, before the `$`. Outside a repository, no brackets appear. If you use zsh, the comments at the top of `git-prompt.sh` explain the zsh setup; check the Git documentation for your shell.

## Worked example: a short feature with these settings

```bash
git switch -c fix/footer-link
# edit index.html
git st          # short status with the branch line
git commit -a   # the editor shows the diff below the message
git push        # creates origin/fix/footer-link and sets the upstream
git lg          # the new branch in the graph
```

After the pull request is merged and the branch is deleted on GitHub, your next `git fetch` removes `origin/fix/footer-link` for you. You then remove the local branch with `git branch -d fix/footer-link`.

## Try it

1. Open your `my-site` repository in a Codespace.
2. Run the two alias commands and the five settings commands shown above.
3. Run `git config --global --list` and find each value.
4. Run `git st` and `git lg`, and compare them with `git status` and `git log`.
5. Run `git switch -c test/autosetup`, then `git commit --allow-empty -m "Test automatic upstream"`, then `git push`. The push succeeds without `-u`, and `git st` shows the branch tracking `origin/test/autosetup`.
6. Type `git stauts`. Git asks whether to run `status`; answer `y`.
7. Clean up: run `git switch main`, `git push origin --delete test/autosetup` and `git branch -D test/autosetup`, then stop the Codespace. Keep the settings you like and remove the rest with `git config --global --unset <name>`.

## Common mistakes

- Leaving out `--global`, so the setting applies only to the current repository.
- Expecting `fetch.prune` to delete local branches. It only removes remote-tracking branches.
- Expecting `commit.verbose` to show anything when you use `git commit -m`.
- Staging a rerere resolution without reading it first.
- Naming an alias after a built-in command, which Git ignores.

## Key terms

- **Git alias**: a short name stored in `.gitconfig` that Git expands into a longer command.
- **Upstream**: the remote branch your local branch tracks for push, pull and ahead or behind counts.
- **Remote-tracking branch**: a local reference such as `origin/main` that records where a branch was on the remote at your last fetch.
- **rerere**: "reuse recorded resolution", Git's memory of how you resolved a conflict.
- **PS1**: the bash variable that defines what your prompt looks like.
