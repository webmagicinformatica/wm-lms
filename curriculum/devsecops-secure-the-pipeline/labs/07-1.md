# Lab: Build and scan the sample image as provided

**Goal**

You take the sample app's container image as it is today, build it in a Codespace, and scan it with Trivy. You record its size and its high and critical CVE counts in `THREATS.md`, so the next labs can show how much a hardened image improves on it.

**Where and cost**

- **Environment:** a GitHub Codespace on your public fork.
- **Time:** about 10 minutes.
- **Cost:** nothing on a free GitHub account, as long as you stay inside the free monthly Codespaces allowance. The default 2-core machine is enough. Check your remaining allowance under **Settings > Billing and licensing**.

**Before you start**

- You have the public fork of the course sample app from the baseline labs.
- You know the difference between a tag and a digest. It is covered in the lesson on images and digests.
- This lab assumes the sample app has these files at the repository root:
  - `Dockerfile`
  - `package.json` and `package-lock.json`
  - application code in `src/`, started with `node src/server.js`, listening on port 3000

  If your fork differs, open `package.json`, check the `start` script, and adjust the paths and port in the commands below.

## Build and scan the image as provided

1. On your fork's main page on github.com, select the green **Code** button, open the **Codespaces** tab, and select **Create codespace on main**. Wait for the browser editor and terminal to open.

2. In the terminal, confirm that Docker works:

   ```bash
   docker version
   ```

   You should see both a **Client** and a **Server** section. The Server section shows that the Docker engine inside the codespace is running.

3. Look at the provided Dockerfile:

   ```bash
   cat Dockerfile
   ```

   Yours should look similar to this, though details may differ:

   ```dockerfile
   FROM node:latest
   WORKDIR /app
   COPY . .
   RUN npm install
   USER root
   EXPOSE 3000
   CMD ["node", "src/server.js"]
   ```

4. Keep a copy of the original so you can rebuild it later for comparison. Then create a working branch:

   ```bash
   cp Dockerfile Dockerfile.before
   git checkout -b harden-image
   ```

5. Build the original image:

   ```bash
   docker build -f Dockerfile.before -t octo-app:before .
   ```

   The build pulls the full `node` image, which is large, so this can take a minute or two. It ends with a line naming the image `octo-app:before`.

6. Install Trivy with the official install script:

   ```bash
   curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sudo sh -s -- -b /usr/local/bin
   trivy --version
   ```

   - The install script prints the release it downloaded.
   - `trivy --version` starts with a line like `Version: 0.x.y`.
   - **Write that version down.** You will pin the CI job to the same version in a later lab.

7. Scan the original image for high and critical vulnerabilities:

   ```bash
   trivy image --scanners vuln --severity HIGH,CRITICAL octo-app:before
   ```

   - The first run downloads the vulnerability database, so it takes longer than later runs.
   - The report has one table per target. One target is the operating system packages of the base image. Another is `Node.js` for the packages under `node_modules`.
   - Above each table is a line in the form `Total: N (HIGH: x, CRITICAL: y)`.

8. Record your results in `THREATS.md`, which you created in the baseline lab. If you skipped that lab, create the file now. Open it in the editor and add this table at the end, filling in the "Before" column only:

   ```markdown
   ## Container image baseline

   | Measure | Before | After |
   |---|---|---|
   | Image size | | |
   | HIGH CVEs (OS + Node.js) | | |
   | CRITICAL CVEs (OS + Node.js) | | |
   ```

   Get the size from this command (look at the **SIZE** column):

   ```bash
   docker image ls octo-app
   ```

**Check your work**

You are done when both of these are true:

- `docker image ls octo-app` lists `octo-app:before`, and `trivy --version` prints a version you have written down.
- `THREATS.md` has the **Container image baseline** table with the "Before" column filled in.

**Clean up**

Keep the Codespace, the `harden-image` branch and the local images: the next lab uses them. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**). Codespaces storage counts against your allowance while a codespace exists, even when it is stopped.
