# Git internals: blobs, trees, commits and refs

Why does `git commit --amend` give a commit a new hash when you only changed the message? Why is creating a branch instant, even in a project with years of history? The answers are inside one hidden folder. Once you can read what Git stores there, many commands stop feeling like magic.

## Inside the .git folder

When you run `git init` or `git clone`, Git creates a hidden folder called `.git` at the top of your project. That folder is the repository. The files you edit are only one checked-out copy of it, called the working tree. If you delete `.git`, the history is gone.

| Entry | What it holds |
|---|---|
| `objects/` | Every stored object: file contents, folder listings, commits and annotated tags |
| `refs/` | Branches (`refs/heads/`), tags (`refs/tags/`) and remote-tracking branches (`refs/remotes/`) |
| `HEAD` | Where you are now, usually the name of the current branch |
| `index` | The staging area, in a binary format |
| `config` | Settings for this repository only (the local config level) |
| `hooks/` | Sample scripts Git can run at certain moments |

You may also see `logs/` (the reflog), `packed-refs` and files such as `ORIG_HEAD` that some commands leave behind.

## The four kinds of object

At its core, Git is a small database of objects. There are four types.

| Type | What it stores |
|---|---|
| Blob | The contents of one file. No file name, only the bytes. |
| Tree | A folder listing. Each entry has a mode, a type, a hash and a name, and points to a blob or another tree. |
| Commit | One tree (the snapshot of the whole project), zero or more parent commits, the author, the committer and the message. |
| Tag | An annotated tag: the object it points to, the tag name, the tagger and a message. |

A library catalogue is a useful picture. Blobs are the books. Trees are the shelf lists that say which book sits where. Commits are dated snapshots of the whole catalogue. Refs, which come next, are bookmarks to one snapshot.

## Objects are named by their content

Every object is named by a hash: a fixed-length fingerprint calculated from the object's type, size and contents. This has three useful results.

- **Identical content is stored once.** The same file in ten commits shares one blob. Renaming a file creates a new tree but reuses the blob.
- **Objects never change.** Change one character and you get a different hash, so a different object. This is why `--amend` and rebase create new commits instead of editing old ones. Each commit includes its parent's hash, so rewriting one commit changes the hash of every commit after it.
- **Damage is detectable.** If stored bytes no longer match their hash, Git knows something is wrong.

A new object is first written as a loose object: one compressed file in `.git/objects/`, inside a folder named after the first two characters of the hash. Because the files are compressed, you read them with `git cat-file`, not with `cat`.

## Refs: bookmarks that hold a hash

A ref is a name for a commit. In the default setup, a branch is a small text file under `.git/refs/heads/` that contains one commit hash. Creating a branch writes one such file, which is why it is instant.

`HEAD` is usually a symbolic ref. Instead of a hash it contains a line such as `ref: refs/heads/main`. When you commit, Git writes the new objects and then moves the branch file to the new commit's hash. When `HEAD` holds a hash directly instead of a branch name, you are in detached HEAD state.

Tags live under `.git/refs/tags/`. A lightweight tag is only a ref. An annotated tag is a ref that points to a tag object, which then points to the commit.

Git sometimes moves many refs into one file, `.git/packed-refs`, to save space. If a branch file is missing from `refs/heads/`, look there.

## Worked example: from HEAD to a file

Run these in any repository, for example the sample site:

```bash
cat .git/HEAD
cat .git/refs/heads/main

git cat-file -t HEAD
git cat-file -p HEAD

git cat-file -p 'HEAD^{tree}'

git cat-file -p HEAD:index.html
```

What you should see:

1. `cat .git/HEAD` prints `ref: refs/heads/main`. The next command prints a 40-character hash: the latest commit on main.
2. `git cat-file -t HEAD` prints the object type, `commit`. With `-p` (pretty-print) you see a `tree` line, a `parent` line (none for the very first commit), `author` and `committer` lines with dates, a blank line and the message.
3. `HEAD^{tree}` means the tree of the commit that HEAD points to. Each line shows a mode (`100644` for a normal file, `040000` for a folder), the type (`blob` or `tree`), a hash and a name.
4. `HEAD:index.html` names the blob for that file in that commit, and Git prints its contents.

You can also paste any hash from the output into `git cat-file -p`, which is a good way to explore sub-folders. The single quotes around `HEAD^{tree}` stop shells such as PowerShell from reading the braces.

## Packfiles and git gc

Thousands of loose files would be slow and waste space. So `git gc` (garbage collection) packs objects into packfiles in `.git/objects/pack/`: a `.pack` file with the data and an `.idx` file to find objects quickly.

Inside a pack, Git stores many objects as deltas, meaning differences from a similar object. Git still thinks in snapshots, but on disk it saves space much like a diff would. `git gc` also removes unreachable objects once they are older than a grace period, and packs refs. Git runs a light version (`git gc --auto`) by itself after some commands, so you rarely need to run it by hand.

`git count-objects -vH` shows how many loose objects you have, how many are packed, and their sizes.

## SHA-1 and SHA-256

By default Git uses SHA-1 hashes, written as 40 hexadecimal characters. Git uses a hardened SHA-1 that detects known collision attacks. Git can also create repositories that use SHA-256, with 64-character hashes, through `git init --object-format=sha256`. The two formats do not mix easily, and hosting support varies, so check your Git host's current documentation before you choose SHA-256.

## Try it

1. Open `my-site` in a Codespace (or any repository on your machine) and open the terminal.
2. Run `cat .git/HEAD` and note the branch name. Then run `cat .git/refs/heads/main`. If the file is missing, run `grep main .git/packed-refs`.
3. Run `git cat-file -t HEAD` and `git cat-file -p HEAD`. Copy the hash on the `tree` line.
4. Run `git cat-file -p` followed by your tree hash. Pick a blob hash from the output and run `git cat-file -p` on it.
5. Run `git count-objects -vH`, then `git gc`, then `git count-objects -vH` again. Compare the loose and packed counts.
6. Clean up: you only read objects and `git gc` is safe to run, so there is nothing to delete. Stop the Codespace from github.com/codespaces.

## Common mistakes

- Opening a file in `.git/objects/` with `cat`. Loose objects are compressed; use `git cat-file`.
- Editing or deleting files inside `.git` by hand. Use Git commands; a typo in a ref file can break a branch.
- Expecting every branch to have its own file under `refs/heads/`. Packed refs live in `.git/packed-refs`.
- Running aggressive clean-up such as `git gc --prune=now` while you still hope to recover lost work. Recover first.
- Thinking Git stores each commit as a diff. Commits point to full snapshots; deltas are only a storage detail inside packfiles.

## Key terms

- **Object**: an item in Git's database, named by its hash: a blob, tree, commit or tag.
- **Blob**: the contents of one file, with no name.
- **Tree**: a folder listing that maps names to blobs and other trees.
- **Ref**: a name, such as a branch or tag, that holds a hash.
- **Symbolic ref**: a ref that points to another ref, as `HEAD` usually does.
- **Loose object**: one object stored in its own compressed file.
- **Packfile**: many objects stored together, often as deltas, created by `git gc`.
