# Lab: Add a Dockerfile and a container workflow

**Goal**

You add a `Dockerfile` and a container workflow to the course sample app on a new branch. The workflow builds the image on pull requests, pushes it to GitHub Container Registry (GHCR) on merges to `main`, and on `v*` tags also pushes a version tag and creates a release. In the next labs you watch each of those paths run.

**Where and cost**

- **Where:** the GitHub web UI, about 60% clicks and 40% YAML.
- **Time:** about 12 minutes.
- **Cost:** free on a personal GitHub account. Your fork is public, so its workflows run on GitHub-hosted runners at no charge, and public packages in GitHub Packages are free.

**Before you start**

- You need your fork of the course sample app (the small Node.js API with tests) from the first CI lab, with workflows enabled on the **Actions** tab.
- Open `package.json` in your fork and note two things:
  - Is there a `start` script, for example `"start": "node src/index.js"`?
  - Which port does the app listen on? It is often read from the `PORT` environment variable, and the README usually says.

  This lab assumes port `3000`. If your app uses another port, use that number wherever you see `3000`.
- If your fork already has a `Dockerfile` at the root, keep it and skip step 3 of Step 1.
- Terms used below:
  - **GHCR:** GitHub's container registry at `ghcr.io`.
  - **Package:** the page on GitHub that holds all the tags of one image.
  - **Tag:** a name that points to an image version, for example `1.0.0`.

## Step 1: Add the Dockerfile on a new branch

1. Open your fork on GitHub. Make sure the branch selector above the file list shows `main`.
2. Click **Add file > Create new file**.
3. In **Name your file...**, type `Dockerfile`, then paste:

   ```dockerfile
   FROM node:22-alpine
   WORKDIR /app
   ENV NODE_ENV=production
   COPY package*.json ./
   RUN npm ci --omit=dev
   COPY . .
   ENV PORT=3000
   EXPOSE 3000
   USER node
   CMD ["npm", "start"]
   ```

   Adjust it to your app if needed:
   - If your CI uses a different Node.js major version, change `22` to match it.
   - If `package.json` has no `start` script, replace the last line with `CMD ["node", "<your entry file>"]`.

4. Click **Commit changes...**. In the dialog:
   - **Commit message:** `Add Dockerfile`
   - Select **Create a new branch for this commit and start a pull request**.
   - **Branch name:** `container-pipeline`
   - Click **Propose changes**.
5. GitHub opens the "Open a pull request" page. Don't create the pull request yet. You will open it after adding the workflow, in the next lab.
6. Go back to the **Code** tab and use the branch selector to switch to `container-pipeline`.
7. Click **Add file > Create new file**. Name it `.dockerignore` and paste:

   ```text
   node_modules
   npm-debug.log
   .git
   .github
   ```

8. Click **Commit changes...**. Keep **Commit directly to the `container-pipeline` branch** selected, then click **Commit changes**.

## Step 2: Add the container workflow

1. Still on the `container-pipeline` branch, click **Add file > Create new file**.
2. **Name your file...:** `.github/workflows/container.yml`. Typing the slashes creates the folders for you.
3. Paste this workflow:

   ```yaml
   name: Container

   on:
     pull_request:
       branches: [main]
     push:
       branches: [main]
       tags: ['v*']

   permissions:
     contents: read

   jobs:
     image:
       runs-on: ubuntu-latest
       permissions:
         contents: read
         packages: write
       steps:
         - uses: actions/checkout@v5

         - name: Work out image name and tags
           id: meta
           run: |
             IMAGE="ghcr.io/${GITHUB_REPOSITORY,,}"
             TAGS="${IMAGE}:${GITHUB_SHA}"
             if [[ "$GITHUB_REF" == refs/tags/v* ]]; then
               TAGS="${TAGS},${IMAGE}:${GITHUB_REF_NAME#v}"
             fi
             echo "tags=${TAGS}" >> "$GITHUB_OUTPUT"
             echo "Tags for this run: ${TAGS}"

         - uses: docker/setup-buildx-action@v3

         - name: Log in to GHCR
           if: github.event_name == 'push'
           uses: docker/login-action@v3
           with:
             registry: ghcr.io
             username: ${{ github.actor }}
             password: ${{ secrets.GITHUB_TOKEN }}

         - name: Build, and push on main or a tag
           uses: docker/build-push-action@v6
           with:
             context: .
             push: ${{ github.event_name == 'push' }}
             tags: ${{ steps.meta.outputs.tags }}
             labels: org.opencontainers.image.source=${{ github.server_url }}/${{ github.repository }}
             cache-from: type=gha
             cache-to: type=gha,mode=max

     release:
       if: startsWith(github.ref, 'refs/tags/v')
       needs: image
       runs-on: ubuntu-latest
       permissions:
         contents: write
       steps:
         - name: Create the GitHub Release
           env:
             GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
           run: gh release create "$GITHUB_REF_NAME" --repo "$GITHUB_REPOSITORY" --title "$GITHUB_REF_NAME" --generate-notes --verify-tag
   ```

   Here is what each part does:

   - **Triggers:** pull requests to `main`, pushes to `main`, and pushes of tags that start with `v`. Because the `push` trigger lists both `branches` and `tags`, it runs for either kind of ref.
   - **Image name:** `${GITHUB_REPOSITORY,,}` turns the owner and repository name into lowercase. Image names in a registry must be lowercase.
   - **Tags:** every run gets the full commit SHA tag. On a `v*` tag, `${GITHUB_REF_NAME#v}` turns `v1.0.0` into `1.0.0` and adds it as a second tag.
   - **Login:** this step runs only for `push` events. A pull request build never needs to log in.
   - **Push:** `push` is `true` only for `push` events. On a pull request the image is built and then discarded.
   - **Label:** the `org.opencontainers.image.source` label links the package to your repository.
   - **Cache:** `cache-from` and `cache-to` with `type=gha` reuse build layers from earlier runs, through the GitHub Actions cache.
   - **Permissions:** `packages: write` lets `GITHUB_TOKEN` push to GHCR. Only the `release` job gets `contents: write`, which it needs to create a release. This follows least privilege.
   - **Release job:** it runs only for `v*` tags and only after the image job succeeds. The `--verify-tag` option stops it if the tag doesn't exist on GitHub.

   About the action versions: these major versions were current when this lab was written. Check each action's Marketplace page for the latest major version. In a real project, pin each third-party action to a full commit SHA, as shown in the lesson on using Marketplace actions safely.

4. Click **Commit changes...**, commit directly to `container-pipeline`, then click **Commit changes**.

**Check your work**

- The `container-pipeline` branch of your fork has `Dockerfile`, `.dockerignore` and `.github/workflows/container.yml`.
- You can say, for each of the three events (pull request, push to `main`, `v*` tag), whether the workflow logs in, pushes, and runs the `release` job.

**Clean up**

Nothing to clean up. Keep the `container-pipeline` branch: the next lab opens a pull request from it.
