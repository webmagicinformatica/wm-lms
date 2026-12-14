# Large files and big repositories: Git LFS, partial clones and sparse checkout

You start `git clone` on a project and wait. The progress bar crawls, the disk fills up, and most of what arrives is old history you will never read. Or you try to push a short video for your website, and GitHub refuses it. Both problems have the same cause: Git keeps everything. This lesson shows the tools that keep big files and long histories under control.

## Why repositories get heavy

Git stores every version of every file you commit. For text files such as code, this costs little, because they compress well and usually change a few lines at a time. Binary files, such as images, videos, archives and design files, do not compress or diff well. A small edit to a large image can add a whole new copy to the repository. That copy stays in history even after you delete the file in a later commit.

Even when every file is small, a project with years of commits can take a long time to clone and use a lot of disk space.

## GitHub file size limits

GitHub checks file sizes when you push:

| File size | What happens |
|---|---|
| Above 50 MB | The push works, but Git shows a warning |
| Above 100 MB | The push is blocked |

Other limits, such as browser uploads and Git LFS file sizes per plan, can change. Check the current GitHub documentation for them.

## Git LFS: large files as pointers

Git Large File Storage (Git LFS) is an extension to Git that keeps big files outside normal Git history.

1. You choose which files it manages with `git lfs track` and a pattern.
2. The rule is written to `.gitattributes`, which you commit.
3. When you commit a tracked file, Git stores a small text **pointer file** instead of the content.
4. When you push, the real content goes to separate LFS storage on the server.
5. When someone clones or checks out, Git LFS downloads the real files for that commit only.

A pointer file has three lines: a version line, a hash of the content (`oid`) and the size in bytes. Your values will differ:

```text
version https://git-lfs.github.com/spec/v1
oid sha256:4d7a214614ab2935c943f9e0ff69d22eadbb8f32b1258daaa5e2ca24d17e2393
size 245760
```

GitHub gives each account storage and bandwidth quotas for Git LFS. Check the current documentation and pricing page for the amounts.

If someone clones without Git LFS installed, the clone still works, but they find the small pointer text files where the images should be. After installing Git LFS, `git lfs pull` downloads the real files.

One catch: tracking only affects new commits. Files already in history stay there unless you run `git lfs migrate import`, which rewrites history. Treat it like any other history rewrite on a shared branch.

## Worked example: track images in a website

```bash
git lfs install
git lfs track "*.png"
git add .gitattributes

git add images/hero.png
git commit -m "Add hero image"

git show HEAD:images/hero.png
git lfs ls-files
```

`git lfs install` runs once per user account and sets up the LFS filters. `git lfs track "*.png"` adds the line `*.png filter=lfs diff=lfs merge=lfs -text` to `.gitattributes`. Quote the pattern so your shell does not expand it. After the commit, your daily commands do not change. `git show HEAD:images/hero.png` prints the three-line pointer rather than image data, and `git lfs ls-files` lists `images/hero.png`.

Codespaces usually include Git LFS. Run `git lfs version` to check, and install it from git-lfs.com or your package manager if it is missing.

## Big histories: shallow and partial clones

| Option | What you download | Suits | Trade-off |
|---|---|---|---|
| Full clone | every commit and every file version | small repositories | slow for big histories |
| Shallow: `--depth 1` | the latest commit only | CI builds | one commit in `git log`; no blame or bisect |
| Partial: `--filter=blob:none` | every commit and folder listing; file contents on demand | daily work on big repositories | older contents need the network |

A **shallow clone** cuts history. `git clone --depth 1 <url>` downloads only the latest commit, and only one branch unless you add `--no-single-branch`. It is small and fast, so it suits build servers that only need today's files. The GitHub Actions `actions/checkout` action fetches a depth of one by default. If you need the rest later, run `git fetch --unshallow`.

A **partial clone** keeps history but skips file contents. A **blob** is Git's name for a file's contents. `git clone --filter=blob:none <url>` (a blobless clone) downloads every commit and every tree (folder listing), then only the blobs needed for the commit it checks out. `git log` works across the whole history. When a command such as `git blame` needs an older file version, Git fetches it from the server on demand. The server must support partial clone; GitHub does.

## Sparse checkout

A partial clone still checks out every file in the latest commit. Sparse checkout limits your working tree to the folders you choose.

```bash
git clone --filter=blob:none --sparse https://github.com/my-org/big-repo.git
cd big-repo

git sparse-checkout set docs web

git sparse-checkout list
```

With `--sparse`, the first checkout holds only the files at the top level. `git sparse-checkout set docs web` fills in just those folders. `git sparse-checkout add <folder>` adds another, `list` shows the current set, and `git sparse-checkout disable` brings every file back. With a blobless clone, Git downloads contents only for the folders you check out.

## Keep it fast with git maintenance

Big repositories need housekeeping. `git maintenance start` registers the current repository and schedules background tasks with your operating system's scheduler (cron, launchd or Task Scheduler). Tasks such as prefetching new commits, updating the commit-graph file and repacking objects keep everyday commands like `log` and `fetch` quick. `git maintenance run` does the work once, right now, and `git maintenance stop` removes the schedule.

## Try it

1. Open any Codespace (for example on `my-site`) and run `mkdir -p /tmp/clones && cd /tmp/clones`.
2. Make a shallow clone of a large public repository, such as the Git project's own mirror:
   ```bash
   time git clone --depth 1 https://github.com/git/git.git shallow
   du -sh shallow
   git -C shallow log --oneline | wc -l
   ```
   The last command prints `1`: only one commit arrived.
3. Make a blobless clone and run the same checks:
   ```bash
   time git clone --filter=blob:none https://github.com/git/git.git blobless
   du -sh blobless
   git -C blobless log --oneline | wc -l
   ```
   The count is now the full history, far more than one.
4. Make a sparse, blobless clone and check out one folder:
   ```bash
   time git clone --filter=blob:none --sparse https://github.com/git/git.git sparse
   cd sparse
   git sparse-checkout set Documentation
   ls
   du -sh .
   ```
   `ls` shows the top-level files and the `Documentation` folder only.
5. Compare the `real` times and the `du -sh` sizes.
6. Clean up: run `cd /tmp && rm -rf /tmp/clones`, then stop the Codespace at github.com/codespaces.

## Common mistakes

- Running `git lfs track` after the files were committed and expecting the repository to shrink. Old copies stay in history.
- Forgetting to commit `.gitattributes`, so teammates' commits store full files.
- Deleting a large file in a new commit and thinking it has left history.
- Using a shallow clone for work that needs history, such as blame or bisect.
- Expecting a partial clone to show old file contents with no network.

## Key terms

- **Git LFS**: an extension that stores large files outside normal Git history.
- **Pointer file**: the small text file Git commits in place of an LFS-tracked file.
- **`.gitattributes`**: the committed file that holds LFS tracking rules.
- **Shallow clone**: a clone with truncated history (`--depth`).
- **Partial clone**: a clone that skips some objects, such as blobs, and fetches them on demand.
- **Blob**: Git's object for a file's contents.
- **Sparse checkout**: a working tree limited to chosen folders.
- **git maintenance**: scheduled background housekeeping for a repository.
