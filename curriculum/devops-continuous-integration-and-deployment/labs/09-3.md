# Lab: Cut a v1.0.0 release and run the image from GHCR

**Goal**

You push a `v1.0.0` tag and watch the workflow push a semantic version tag to GHCR and create a GitHub Release with generated notes. Then you make the package public, pull it anonymously in a Codespace and run it.

**Where and cost**

- **Where:** a Codespace for one `git tag` command and to run the image, and the GitHub web UI for the rest.
- **Time:** about 15 minutes.
- **Cost:** free on a personal GitHub account. Your fork is public, so its workflows run on GitHub-hosted runners at no charge, and public packages in GitHub Packages are free.
- The Codespace uses your free monthly Codespaces hours. Stop it at the end. For the included hours, check the current GitHub billing documentation.

**Before you start**

Continue in your fork from **Lab: Build on a pull request and push the SHA tag on merge**. The container workflow must be merged to `main` and the package must show its SHA tag. This lab assumes the app listens on port `3000`; use your app's port if it differs.

## Step 1: Tag `v1.0.0` and create the release

The GitHub web UI can create a tag only by creating a release, and here the workflow should create the release. So you push the tag from a Codespace.

1. On your fork's **Code** tab, make sure the branch selector shows `main`. Click **Code > Codespaces > Create codespace on main**, then wait for the editor to open in your browser.
2. In the Codespace terminal (**Terminal > New Terminal** if none is open), run:

   ```bash
   git pull
   git tag v1.0.0
   git push origin v1.0.0
   ```

   Expect `git pull` to report that the branch is up to date or fast-forwarded. `git push` ends with a line like `* [new tag] v1.0.0 -> v1.0.0`.
3. In the browser tab with GitHub, open **Actions > Container**. A run named after `v1.0.0` starts.
4. Open it and check:
   - **Work out image name and tags** prints two tags: the SHA tag and `ghcr.io/<owner>/<repo>:1.0.0`.
   - The **image** job pushes both.
   - The **release** job then runs and prints the release URL.
5. Open **Code**, then **Releases** in the right sidebar. Release **v1.0.0** shows a **What's Changed** list. It includes your "Add container pipeline" pull request and a **Full Changelog** link.

Fallback: if you prefer to work on your own computer with the repository cloned, run the same three `git` commands there.

## Step 2: Make the package public, then pull and run it

1. Open the package page from the previous lab. In the right sidebar, click **Package settings**.
2. Scroll to **Danger Zone** and click **Change visibility**.
3. Select **Public**, type the package name to confirm, then click the confirm button.

   If the package already shows **Public**, go on to the next step.
4. Back in the Codespace terminal, pull the image anonymously:

   ```bash
   docker logout ghcr.io
   IMAGE="ghcr.io/$(echo "$GITHUB_REPOSITORY" | tr '[:upper:]' '[:lower:]')"
   echo "$IMAGE"
   docker pull "$IMAGE:1.0.0"
   ```

   - `docker logout` makes sure the pull doesn't use stored credentials. It is harmless if you weren't logged in.
   - `echo` should print `ghcr.io/<owner>/<repo>`. If it prints only `ghcr.io/`, set the variable by hand: `IMAGE="ghcr.io/<owner>/<repo>"`, all in lowercase.
   - The pull ends with a `Status: Downloaded newer image` line and the full image name.
5. Run the image:

   ```bash
   docker run --rm -p 3000:3000 "$IMAGE:1.0.0"
   ```

   You should see the app's normal start-up output, for example a "listening" message.
6. Open a second terminal (the **+** icon in the terminal panel) and run:

   ```bash
   curl -i http://localhost:3000/
   ```

   You should get an HTTP status line, such as `HTTP/1.1 200 OK`, and some headers. Any HTTP status, even `404`, proves the container is serving requests.
7. Go back to the first terminal and press **Ctrl+C** to stop the container. `--rm` removes it.

## Troubleshooting

| What you see | Likely cause and fix |
|---|---|
| `repository name must be lowercase` | The image name wasn't lowercased. Check that the tags step uses `${GITHUB_REPOSITORY,,}`. |
| `denied` or `403` when pushing | The `image` job is missing `packages: write`. Another cause: a package with the same name was created earlier outside this workflow. In that case, open **Package settings > Manage Actions access** and give your repository the **Write** role. |
| No run after pushing the tag | The tag doesn't start with `v`, or the workflow file isn't on `main`. |
| Release job fails with `Resource not accessible by integration` | The `release` job is missing `contents: write`. |
| `docker pull` says `unauthorized` or `not found` | The package is still private, or the owner or repository name in `IMAGE` has uppercase letters. |

**Check your work**

You are done when:

- The package page shows both tags: the commit SHA and `1.0.0`.
- The release **v1.0.0** lists its generated notes, with the merged pull request under **What's Changed**.

Also check:

- The pull request run from the previous lab shows a build with no push and a skipped **release** job.
- `docker run` in the Codespace answered your `curl` request.

**Clean up**

Nothing in GitHub needs to be removed. The public package and the release are free, and later work on the sample app builds on this pipeline.

Stop the Codespace so it doesn't use your free hours:

1. Open **Code > Codespaces** on your fork.
2. Click the **...** menu next to your codespace and choose **Stop codespace**. You can choose **Delete** instead if you don't need it again.

If you ever want to remove the lab output:

- **Release:** delete it from the release page.
- **Tag:** delete it with `git push origin --delete v1.0.0`.
- **Package:** delete it from **Package settings > Danger Zone > Delete this package**.
