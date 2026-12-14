# Keeping secrets out of Git, and .gitignore

You are about to push a project for the first time, and `git status` lists a file called `.env`. It holds a real API key. If you commit it, that key becomes part of your project's history. This page shows how to keep secrets out of Git, how `.gitignore` works, and what to do when a secret slips through anyway.

## Why secrets and Git don't mix

A **secret** is anything that grants access: a password, an API key, an access token, or a private key file such as a `.pem` file.

Git is built to remember. Every commit stores a full snapshot of your project, so:

- A secret you commit once stays in the history, even after you delete the file in a later commit.
- Every clone of the repository carries that history. Once you push, copies exist on the server and on other people's machines.
- Public repositories are scanned by automated tools that look for keys, so a leaked key can be misused quickly.

Prevention is far cheaper than cleanup.

## Keep secrets out of your files

- **Read secrets from environment variables.** Your program reads values such as `API_KEY` at run time, instead of having them written in the code.
- **Keep local values in a `.env` file, and always ignore it.** Many tools load a `.env` file for local development.
- **Commit a template.** A file such as `.env.example` lists the variable names with fake values only, so teammates know what to set.
- **Use a global ignore file** for things that come from your own machine, such as editor folders and operating system files.

```bash
# .env.example (safe to commit: names and fake values only)
API_KEY=replace-me
DATABASE_URL=replace-me
```

## How .gitignore works

`.gitignore` is a plain text file, usually in the root of your repository, with one pattern per line. Untracked files that match a pattern do not appear in `git status`, and `git add .` skips them. You commit `.gitignore` itself, so the whole team shares the same rules.

```bash
# Secrets and local config
.env
*.pem
*.key

# Dependencies and build output
node_modules/
dist/

# Logs anywhere in the project
*.log
```

| Pattern | Meaning |
|---|---|
| `#` at the start of a line | A comment |
| `*.log` | Any file ending in `.log`, in any folder |
| `node_modules/` | A trailing slash matches folders only |
| `/config.local` | A leading slash anchors the pattern to the folder that holds the `.gitignore` |
| `docs/**/*.tmp` | `**` matches any number of folders |

To find out which rule matches a file, use `git check-ignore -v`:

```bash
git check-ignore -v .env
```

It prints the ignore file, the line number and the pattern that matched, followed by the file name. If no rule matches, it prints nothing.

Rules can live in two other places:

- `.git/info/exclude`: rules for this repository on your machine only. It is never committed or shared.
- A global ignore file for all your repositories. Set it with `git config --global core.excludesFile ~/.gitignore_global`. If you don't set it, Git reads `~/.config/git/ignore` when that file exists.

## The catch: files that are already tracked

`.gitignore` only affects files Git is not tracking yet. If a file is already committed, adding it to `.gitignore` changes nothing, and Git keeps tracking it. To stop tracking it:

```bash
git rm --cached .env
echo ".env" >> .gitignore
git add .gitignore
git commit -m "Stop tracking .env"
```

`git rm --cached` removes the file from the staging area, so the next commit records it as deleted, but it leaves the file on your disk. Old commits still contain the file. If it held a real secret, the secret is still exposed.

## When a secret leaks

1. **Find it.** `git log --all --oneline -S "API_KEY"` lists commits that added or removed that text. Scanning tools, and hosting features such as GitHub secret scanning, can also detect secrets; check their documentation for what is covered.
2. **Revoke or rotate the secret first**, at its source (for example the provider that issued the key), so the leaked value stops working. Do this before anything else, because copies may already be out of your control.
3. **Rewrite history if you need it clean.** A tool such as `git filter-repo` (installed separately) can remove a file from every commit. It works best on a fresh clone, and it removes the `origin` remote as a safety measure, so you add the remote back before pushing. Read its documentation before you run it.

```bash
git filter-repo --invert-paths --path .env
```

4. **Force push, and tell your team.** Rewritten commits have new hashes, so a normal push is rejected. Every teammate must re-clone or reset their copy, or an old copy can bring the secret back. The hosting service may still hold copies, for example in pull request views or caches; check its documentation on removing sensitive data.

```bash
git push origin --force --all
git push origin --force --tags
```

If the secret was never pushed, rewriting your local commits is enough, though rotating it is still the safe habit.

| | `git rm --cached` | `git filter-repo` |
|---|---|---|
| Effect | Stops tracking from now on | Removes the file from every commit |
| History | Old commits keep the file | History is rewritten |
| Push | Normal push | Needs a force push |

## Try it

You need Git installed with `user.name` and `user.email` set.

1. Create a practice repository: `mkdir secrets-demo && cd secrets-demo && git init`
2. Create a fake secret: `echo "API_KEY=not-a-real-key" > .env`, then run `git status`. `.env` is listed as untracked.
3. Ignore it: `echo ".env" > .gitignore`, then run `git status`. Only `.gitignore` is listed now.
4. Run `git check-ignore -v .env`. It shows `.gitignore`, line 1 and the pattern `.env`.
5. Commit the rules: `git add .gitignore && git commit -m "Add gitignore"`
6. Commit a log file on purpose: `echo "debug" > debug.log && git add debug.log && git commit -m "Add debug log"`
7. Add `*.log` to the rules with `echo "*.log" >> .gitignore`, then change the log with `echo "more" >> debug.log`. `git status` still shows `debug.log` as modified, because it is tracked.
8. Stop tracking it: `git rm --cached debug.log && git add .gitignore && git commit -m "Stop tracking debug.log"`. Run `ls`: the file is still on disk.
9. Run `git log --oneline -- debug.log`. The old commit that contains the file is still in history.
10. Clean up: `cd .. && rm -rf secrets-demo`

## Common mistakes

- Adding an already committed file to `.gitignore` and assuming Git has stopped tracking it.
- Deleting a secret file in a new commit and thinking the secret is gone; it is still in older commits.
- Rewriting history but never rotating the secret, so the leaked value still works.
- Putting real values in `.env.example`.
- Forgetting your teammates: when they pull a `git rm --cached` commit, the file is removed from their working folder, and after a history rewrite they must re-clone or reset.

## Key terms

- **Secret**: a password, key, token or private key file that grants access.
- **.gitignore**: a committed file of patterns for untracked files Git should not track.
- **Tracked file**: a file Git already records in commits; ignore rules do not apply to it.
- **Environment variable**: a value your program reads from its environment at run time.
- **Rotate**: replace a secret with a new one and revoke the old one.
- **History rewrite**: creating new commits without a file, which changes commit hashes and needs a force push.
