# Lab: Build on a pull request and push the SHA tag on merge

**Goal**

You open a pull request and see the image built but not pushed. Then you merge it and see the image pushed to GHCR, tagged with the full commit SHA, and listed as a package on your repository.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** free on a personal GitHub account. Your fork is public, so its workflows run on GitHub-hosted runners at no charge, and public packages in GitHub Packages are free.

**Before you start**

Continue in your fork from **Lab: Add a Dockerfile and a container workflow**. The `container-pipeline` branch must have the `Dockerfile`, `.dockerignore` and `container.yml`.

## Step 1: Build on a pull request, with no push

1. Open the **Pull requests** tab and click **New pull request**.
2. Set **base repository** to your fork (`<your-username>/<repo>`), not the original course repository.

   This is the most common mistake with forks. GitHub suggests the upstream repository as the base by default. Once you change it, the page shows only **base** and **compare** branches.
3. Set **base:** `main` and **compare:** `container-pipeline`, then click **Create pull request**. Use the title `Add container pipeline` and click **Create pull request** again.
4. In the checks box at the bottom of the pull request, click **Details** next to **Container / image**. You can also open **Actions > Container** and choose the newest run.
5. Read the run:
   - The job graph shows **image** with a green check and **release** as skipped. The release job's `if` was false.
   - The **Log in to GHCR** step is skipped.
   - **Work out image name and tags** prints one tag: `ghcr.io/<owner>/<repo>:<40-character SHA>`.
   - **Build, and push on main or a tag** shows the Dockerfile steps, such as `npm ci`, and ends without any "pushing" lines.

If the build fails at `npm ci`, your fork has no `package-lock.json` file. Change that line in the `Dockerfile` to `RUN npm install --omit=dev`, then commit to the same branch.

## Step 2: Merge and push the SHA tag

1. On the pull request, click **Merge pull request > Confirm merge**.
2. Open **Actions > Container** and click the new run for the push to `main`. Wait for it to finish, which usually takes about a minute.
3. Check the log:
   - **Log in to GHCR** now runs and prints `Login Succeeded`.
   - The build step ends with lines that push layers and a manifest to `ghcr.io`.
4. Go to your fork's **Code** tab. In the right sidebar, under **Packages**, a package with your repository's name appears.

   If it isn't there, open your profile, then the **Packages** tab. It can take a short while to appear.
5. Open the package. The tag list shows one tag: the full commit SHA of the merge.

**Check your work**

- The pull request run shows a build with no push, a skipped **Log in to GHCR** step and a skipped **release** job.
- The package page shows one tag: the full commit SHA of the merge.

**Clean up**

Nothing to clean up. Keep the package: the next lab adds a version tag to it.
