# Lab: Open Discussions and publish the site with Pages

**Goal**

You will enable Discussions and answer a Q&A question, publish `my-site` with GitHub Pages so it loads at a public `github.io` address, and add the live URL to the repository's About section.

**Where and cost**

- **Where:** the GitHub web UI. Command-line fallbacks are given for a few steps.
- **Time:** about 13 minutes.
- **Cost:** free. GitHub Pages is free for public repositories. Publishing from a private repository needs a paid plan, so keep `my-site` public.

**Before you start**

Continue in `my-site` from **Lab: Plan the capstone in a GitHub project**. Check that the repository is **public**: look for the **Public** label next to its name. To change it, go to **Settings > General > Danger Zone > Change visibility**.

## Enable Discussions and answer a Q&A question

1. In `my-site`, go to **Settings > General**. Scroll to **Features** and tick **Discussions**.
2. A **Discussions** tab now appears. Open it and select **Set up discussions**. GitHub prepares a welcome post. Select **Start discussion** to publish it.
3. Select **New discussion**, then choose the **Q&A** category.
4. Fill in the form:
   - **Title:** `How do I preview the site before I open a pull request?`
   - **Body:** `I want to check my changes in a browser before they reach main. What is the simplest way?`

   Select **Start discussion**.
5. Under the question, write an answer: `Open the HTML file from your Codespace with the Simple Browser or a local web server, or open a branch preview after Pages is set up.` Select **Comment**.
6. On your answer, select **Mark as answer**. The discussion now shows the answer at the top with an **Answered** badge.

**Command-line fallback for step 1:** `gh repo edit --enable-discussions` prints nothing when it succeeds.

## Publish the site with GitHub Pages

1. In `my-site`, go to **Settings**. Under **Code and automation**, select **Pages**.
2. Under **Build and deployment**, set:
   - **Source:** **Deploy from a branch**
   - **Branch:** `main`
   - **Folder:** `/ (root)`

   Select **Save**.
3. Open the **Actions** tab. A run called **pages build and deployment** starts. Wait for a green tick. This usually takes a minute or two.
4. Go back to **Settings > Pages** and refresh. The top of the page now says your site is live at `https://<your-username>.github.io/my-site/`. Select **Visit site**. Your home page should load over HTTPS.

   If you see a 404 page, wait a minute and reload. Branch deploys run the site through Jekyll by default. A plain HTML site works without changes. If files or folders whose names start with `_` go missing, add an empty file called `.nojekyll` at the repository root.

**Command-line fallback for steps 1 and 2.** In a terminal where you signed in with `gh auth login` as the repository owner:

```bash
gh api --method POST repos/<your-username>/my-site/pages -f "source[branch]=main" -f "source[path]=/"
```

GitHub replies with JSON that includes the `html_url` of your site.

## Add the live URL to the About section

1. On the `my-site` **Code** tab, find **About** in the right sidebar and select the gear icon next to it.
2. In the **Edit repository details** dialog:
   - **Description:** `A small static website built while learning Git and GitHub`
   - Tick **Use your GitHub Pages website**. The **Website** field fills in with your `github.io` URL.
   - **Topics:** `html`, `github-pages`

   Select **Save changes**.
3. The About section now shows your live link. Select it to confirm it opens the site.

**Command-line fallback for step 2:**

```bash
gh repo edit --homepage "https://<your-username>.github.io/my-site/" --description "A small static website built while learning Git and GitHub"
```

**Check your work**

You are done when:

- `https://<your-username>.github.io/my-site/` loads your site, and the same link appears in the repository's **About** section.
- The Q&A discussion shows the **Answered** badge.

**Clean up**

Nothing to remove: Pages from a public repository is free. Keep the site published and the Discussions: the next lab and the capstone use them. If you opened a Codespace for a fallback, stop it at github.com/codespaces.
