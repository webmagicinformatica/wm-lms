# Lab: Store an image with Git LFS and make a partial clone

**Goal**

You will track PNG files with Git LFS, commit an image and look at the small pointer Git actually stores. Then you will make a partial, sparse clone of a large public repository and compare its size.

**Where and cost**

- **Where:** your `my-site` Codespace.
- **Time:** about 13 minutes.
- **Cost:** free within the free monthly Codespaces usage, as long as you stop the Codespace at the end. Nothing in this lab is pushed to GitHub, so it uses no Git LFS storage on your account.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Block short commit messages with a commit-msg hook**. The hook is still active, so commit messages must be 10 characters or more.

## Store an image with Git LFS

1. Check that Git LFS is available with `git lfs version`. You should see a line starting with `git-lfs/`. If the command is not found, install it:

   ```bash
   sudo apt-get update && sudo apt-get install -y git-lfs
   ```

2. Start a fresh branch from `main` and set up LFS for your user account:

   ```bash
   git switch main
   git switch -c lab-lfs
   git lfs install
   ```

   `git lfs install` prints `Git LFS initialized.` It adds LFS filter settings to your global config and adds LFS hooks to this repository. It does not touch your `commit-msg` hook.
3. Tell LFS to handle PNG files:

   ```bash
   git lfs track "*.png"
   cat .gitattributes
   ```

   LFS prints `Tracking "*.png"`. `.gitattributes` now contains `*.png filter=lfs diff=lfs merge=lfs -text`. Any lines it already had are still there. PNG files committed before this step stay as normal Git objects. Only new additions go through LFS.
4. Create a small PNG image. Choose one method:
   - **UI:** drag any `.png` file from your computer into the Explorer panel. Drop it into a new folder named `images`, and name it `pixel.png`.
   - **CLI:** create a 1 by 1 pixel image from text:

     ```bash
     mkdir -p images
     echo 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==' | base64 -d > images/pixel.png
     ls -l images/pixel.png
     ```

     `ls` shows a small file of a few dozen bytes.
5. Commit the image and the attributes file together:

   ```bash
   git add .gitattributes images/pixel.png
   git commit -m "Track PNG images with Git LFS"
   ```

6. Run `git lfs ls-files`. You should see a short hash, a `*` and `images/pixel.png`.
7. Look at what Git actually stored:

   ```bash
   git show HEAD:images/pixel.png
   ```

   Instead of image bytes, you see a short text pointer: `version https://git-lfs.github.com/spec/v1`, `oid sha256:` followed by a hash, and `size` followed by the file size in bytes. If your terminal shows anything else, run `git cat-file -p HEAD:images/pixel.png`, which always prints the raw stored blob. The real image lives in LFS storage, under `.git/lfs` locally and on the LFS server after a push. Do not push this branch. LFS storage on GitHub has quotas, so check the current Git LFS documentation before you use it for real projects.
8. Go back with `git switch main`.

## Make a partial, sparse clone of a large repository

1. Move outside your repository with `cd /tmp`.
2. Clone Git's own source repository, fetching only commits and trees and checking out only the top-level files:

   ```bash
   git clone --filter=blob:none --sparse https://github.com/git/git.git git-partial
   cd git-partial
   ls
   du -sh .git .
   ```

   `ls` shows only files in the root of the project, with no subfolders. `du` prints two sizes: the `.git` folder, and the whole folder. `--filter=blob:none` skips file contents in history until you need them. `--sparse` limits the working tree to the root folder.
3. Ask for one folder and measure again:

   ```bash
   git sparse-checkout set Documentation
   ls
   du -sh .git .
   ```

   The `Documentation` folder now appears. Both sizes grow a little, because Git downloads only the blobs that folder needs.
4. Optional, for comparison (it takes several minutes and more disk space): run `cd /tmp`, `git clone https://github.com/git/git.git git-full` and `du -sh git-full/.git git-full`. The full clone's `.git` folder is many times larger, because it holds every version of every file.
5. Return to your project with `cd /workspaces/my-site`.

**Check your work**

Run these from `/workspaces/my-site`. You are done with this section's labs when all of these are true:

- **cat-file reaches the blob:** `git cat-file -t $(git rev-parse HEAD:index.html)` prints `blob`.
- **The rescue branch holds the detached commit:** `git log --oneline -1 rescue` shows `Add notes written in detached HEAD`.
- **Wrong-branch fix:** `git status` on `main` says `up to date with 'origin/main'`, and `git log --oneline -1 feature/banner` shows `Add draft banner text`.
- **The hook blocks a short message:** `git commit --allow-empty -m "fix"` is rejected.
- **LFS lists your image:** `git switch lab-lfs && git lfs ls-files` shows `images/pixel.png`. Run `git switch main` afterwards.
- **Partial clone measured:** you noted the `du -sh` sizes for `/tmp/git-partial`, before and after `sparse-checkout set`.

**Clean up**

1. Delete the clone folders with `rm -rf /tmp/git-partial /tmp/git-full`. `git-full` exists only if you did the optional step; the command runs without errors either way.
2. Optional: tidy your local practice work. These branches were never pushed, so deleting them affects only this Codespace:

   ```bash
   git switch main
   git branch -D rescue feature/banner lab-hooks lab-lfs
   rm .git/hooks/commit-msg
   ```

   Keep the hook instead if you want it to keep checking your messages.
3. Stop the Codespace: go to github.com/codespaces, click the **...** menu next to the `my-site` Codespace and choose **Stop codespace**. A stopped Codespace does not use compute hours, but it still uses storage until you delete it.
