# Lab: Publish a GitHub Pages site

**Goal**

You turn `gh900-portfolio` into a website with GitHub Pages. You publish from the `main` branch, add a home page with front matter, watch the Pages build run in Actions and open your live project site.

**Where and cost**

- **Environment:** the GitHub web UI. An optional check uses `curl` in a terminal.
- **Time:** about 8 minutes.
- **Cost:** nothing on a free personal account. Pages works on public repositories on GitHub Free, and Pages builds for a public repository run on GitHub Actions without using paid minutes. Plan rules for Pages on **private** repositories are different, so keep the repository public.

**Before you start**

Continue in `gh900-portfolio` from **Lab: Create a secret gist and read its revisions**. Note your GitHub username: you need it for the site URL. A Pages site is public on the internet, so do not publish anything private.

## Turn on Pages

1. Open `gh900-portfolio` and select **Settings**. Under **Code and automation**, select **Pages**.
2. Under **Build and deployment**, set **Source** to `Deploy from a branch`.
3. Under **Branch**, choose `main` and `/ (root)`, then select **Save**.

## Add a home page

4. Select **Code** > **Add file** > **Create new file** and type `index.md`. Add:

   ```markdown
   ---
   title: gh900 portfolio
   ---

   # gh900 portfolio

   This site is published from the main branch with GitHub Pages.

   - Questions and ideas live in Discussions.
   - Longer notes live in the wiki.
   ```

   The block between the two `---` lines is front matter. It gives the page a title that Pages uses when it builds the site.
5. Select **Commit changes**, keep **Commit directly to the main branch**, and select **Commit changes** again. If GitHub only offers **Create a new branch and start a pull request**, a ruleset or branch protection rule protects `main`. Create the pull request, then merge it.

## Watch the build and open the site

6. Select the **Actions** tab. A run named **pages build and deployment** appears. Wait for the green check, usually a minute or two.
7. Return to **Settings** > **Pages**. The top of the page says your site is live, with a **Visit site** button.
8. Select **Visit site**. The address is `https://YOUR-USERNAME.github.io/gh900-portfolio/`, with your username in lowercase. This is a project site, so its URL ends with the repository name. You see the heading and bullet list from `index.md`.

If you still see your README instead of `index.md`, the newest build has not finished. Wait for the Actions run, then refresh.

**Optional terminal check:**

```bash
GH_USER=your-username
curl -sI "https://${GH_USER}.github.io/gh900-portfolio/" | head -n 1
```

The first line shows status `200`, for example `HTTP/2 200`.

**Check your work**

**Settings** > **Pages** says your site is live, and `https://YOUR-USERNAME.github.io/gh900-portfolio/` shows the content of `index.md`.

Across this section you should now also have: a Q&A discussion with a marked answer, the "dark theme" idea in **Ideas**, a wiki with two linked pages, and a deleted test gist.

**Clean up**

1. **Optional: unpublish the Pages site.** Go to **Settings** > **Pages**, open the **...** menu next to the message that says your site is live, and select **Unpublish site**. You can keep `index.md` in the repository. Later labs do not depend on the site.
2. **Keep Discussions and the wiki.** They are part of your portfolio, and you can come back to them when you review where each kind of information belongs.
3. If you did not delete the secret gist in the previous lab, delete it now from `https://gist.github.com`.
