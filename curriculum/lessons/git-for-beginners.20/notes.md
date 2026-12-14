# Hooks and pre-commit checks

You open a pull request, and a reviewer points out trailing spaces, a leftover debug file and a commit message that says only "fix". You could have caught every one of those on your own machine, before the commit existed. Git hooks let you do that.

## What a hook is and why it matters

A **hook** is a script that Git runs automatically at a set point in its work. Examples are just before a commit is recorded, or just before a push is sent. Hooks give you fast, automatic checks such as formatting, linting, rules for commit messages, or a quick scan for text that looks like a secret.

Hooks have one important limit, covered at the end of these notes. They run on each person's machine, so they help, but they cannot enforce anything.

## How hooks work

Hooks live in the `.git/hooks` folder of each repository. When you create or clone a repository, Git fills that folder with sample scripts such as `pre-commit.sample` and `commit-msg.sample`. The `.sample` ending means Git never runs them.

To turn a hook on:

- Give the file the exact hook name with no extension, for example `pre-commit`.
- Make it executable (`chmod +x` on Linux and macOS).
- Write it in any language your machine can run, such as shell, Python or Node.js.

The **exit code** decides what happens. For hooks that run before an action, exit code 0 lets the action continue, and any non-zero exit code stops it.

| Hook | When it runs | Can it stop the action? |
|---|---|---|
| `pre-commit` | After you run `git commit`, before you write the message | Yes |
| `prepare-commit-msg` | Before the message editor opens | Yes |
| `commit-msg` | After you write the message; it gets the path to the message file as its first argument | Yes |
| `post-commit` | After the commit is created | No, it can only report |
| `pre-push` | Before anything is sent to the remote | Yes |

When `pre-commit` or `commit-msg` stops a commit, your changes stay staged. Fix the problem, stage the fix and commit again.

## Worked example: the sample pre-commit hook

The sample `pre-commit` hook checks your staged changes for whitespace errors, such as trailing spaces. Turning it on takes one copy:

```bash
# See the sample hooks
ls .git/hooks

# Turn on the sample pre-commit hook
cp .git/hooks/pre-commit.sample .git/hooks/pre-commit

# A staged file with trailing spaces now blocks the commit
git commit -m "Add notes page"
```

In most setups the copy stays executable, because the sample file already is. If Git skips the hook, run `chmod +x .git/hooks/pre-commit`.

When a staged file has trailing spaces, Git prints the file name, the line number and the words `trailing whitespace.`, followed by the offending line. No commit is made.

## Hooks are not shared by clone

This is the part that surprises people. When someone clones your repository, the contents of `.git/hooks` are **not** copied. Each clone starts with only the samples. Git also never turns on hooks for you, because a hook can run any code on your machine. Each person has to opt in once.

There are two common ways to share hooks.

### A committed hooks folder and core.hooksPath

Keep your hooks in a normal, committed folder, then tell Git to use it:

```bash
mkdir .githooks
cp .git/hooks/pre-commit.sample .githooks/pre-commit
git add .githooks
git commit -m "Add shared pre-commit hook"
git config core.hooksPath .githooks
```

Each teammate runs the last command once after cloning. When `core.hooksPath` is set, Git looks for hooks in that folder instead of `.git/hooks`.

### The pre-commit framework

**pre-commit** is a separate open source tool that installs and runs hooks from a YAML file at the root of the repository:

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v5.0.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
```

`rev` pins a release tag of the checks repository. Check the project's releases page for the current tag (`pre-commit autoupdate` can update it for you). Each person then runs:

```bash
pip install pre-commit
pre-commit install
pre-commit run --all-files
```

`pre-commit install` writes a small hook into that person's `.git/hooks`. `pre-commit run --all-files` runs every check across the whole repository once. The config file is committed, so everyone runs the same checks at the same versions.

## Know the limits: enforce on the server

Local hooks are a convenience, never a guarantee:

- Anyone can skip `pre-commit` and `commit-msg` with `git commit --no-verify`.
- A teammate who never installed the hooks has no checks at all.
- On github.com you cannot add your own server-side hooks to a repository. Self-hosted platforms such as GitHub Enterprise Server can run server-side hooks; check the documentation for your platform.

Real enforcement belongs on the server. On GitHub, that means a CI workflow set as a **required status check**, plus a **ruleset** that requires pull requests and blocks direct pushes to main. A good pattern is to run the same checks in both places: the hook gives feedback in seconds, and CI catches anything the hook missed.

| | Local hooks | CI and rulesets |
|---|---|---|
| Where they run | Each developer's machine | On GitHub, for every pull request |
| Can authors skip them? | Yes, easily | Not unless they are on a bypass list |
| Role | Fast feedback | Final enforcement |

## Try it

1. Open your `my-site` repository in a Codespace.
2. Run `ls .git/hooks` and find `pre-commit.sample`.
3. Run `cp .git/hooks/pre-commit.sample .git/hooks/pre-commit`.
4. Create a file with trailing spaces and stage it: `printf 'hello   \n' > notes.txt`, then `git add notes.txt`.
5. Run `git commit -m "Add notes"`. You should see `notes.txt:1: trailing whitespace.` and no new commit in `git log --oneline`.
6. Clean up: run `git restore --staged notes.txt`, then `rm notes.txt .git/hooks/pre-commit`, and stop the Codespace.

## Common mistakes

- Leaving the `.sample` ending on the file name, so the hook never runs.
- Forgetting to make the hook executable. Git skips it and may print a hint.
- Expecting teammates to get your hooks when they clone.
- Treating a hook as a security control. It is easy to skip, so enforce rules with CI and rulesets.
- Writing slow hooks. If every commit takes a long time, people start using `--no-verify`.

## Key terms

- **Hook**: a script Git runs automatically at a set point, such as before a commit or a push.
- **pre-commit hook**: runs before the commit message is written; usually checks staged files.
- **commit-msg hook**: receives the path to the message file and can reject the message.
- **core.hooksPath**: a config setting that tells Git which folder holds the hooks.
- **pre-commit framework**: an open source tool that installs and runs shared hooks from `.pre-commit-config.yaml`.
- **--no-verify**: a `git commit` option that skips the pre-commit and commit-msg hooks.
