# GitHub Pages: publish a site from a repository

You have a small website: one HTML page, a stylesheet and a few images. The files are already committed to a GitHub repository. Someone asks for a link. You could rent a server, install a web server and manage certificates yourself. Or you can let GitHub publish the files straight from the repository. That is what GitHub Pages does.

## What GitHub Pages is

GitHub Pages is a hosting service for **static sites**. It takes HTML, CSS and JavaScript files from a repository, can build them, and serves them on the web.

- **Static** means the files are sent to the browser exactly as they are stored. No server-side code runs (no PHP or Python on a server), and there is no database. Features such as contact forms or logins need an outside service.
- Every site on a `github.io` address is served over **HTTPS** automatically.
- On GitHub Free, Pages works with **public repositories**. Publishing from a **private repository needs a paid plan**, such as GitHub Pro, Team or Enterprise.
- The published site is **public on the internet**, even when the repository is private, unless your organization's plan offers access control for Pages. Never publish anything you would not show the world.
- Pages has usage limits, for example on site size and bandwidth, and it is not meant for running an online shop or a software service. Check the current documentation for the details.

## Two kinds of site, two kinds of URL

| | User or organization site | Project site |
|---|---|---|
| Repository name | `<owner>.github.io` | Any name |
| Address | `https://<owner>.github.io` | `https://<owner>.github.io/<repository>` |
| How many | One per account or organization | One per repository |

For example, the `octo-app` repository owned by `my-org` publishes a project site at `https://my-org.github.io/octo-app/`.

That path matters. A link that starts with a slash, such as `/style.css`, points to the root of `my-org.github.io`, not to your project. On a project site, use relative links such as `style.css` or `images/logo.png`.

## Two publishing sources

You choose the source in the repository under **Settings > Pages > Build and deployment > Source**.

### Deploy from a branch

- Pick a branch and a folder: `/ (root)` or `/docs`.
- GitHub looks for an entry file at the top of that folder: `index.html`, `index.md` or `README.md`.
- When you push, a built-in workflow called **pages build and deployment** runs. You can watch it in the **Actions** tab.
- By default this build uses **Jekyll**, a static site generator that turns Markdown files and templates into HTML pages.
- If your site is plain HTML, add an empty file named `.nojekyll` at the top of the publishing folder. Jekyll is skipped, and folders whose names start with an underscore (which Jekyll ignores) are published as normal.

### GitHub Actions

Your own workflow builds the site and deploys it. Choose this when you use another site generator, need a build step such as `npm run build`, or want tests to run before you deploy. When you select **GitHub Actions** as the source, the Pages settings suggest starter workflows. This one publishes the repository's files as they are. Save it as `.github/workflows/pages.yml`:

```yaml
name: Deploy site to Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: .
      - id: deployment
        uses: actions/deploy-pages@v4
```

The workflow needs the `pages: write` and `id-token: write` permissions to deploy, and it deploys to an environment named `github-pages`. If the starter workflow GitHub suggests uses newer major versions of these actions, use those.

| | Deploy from a branch | GitHub Actions |
|---|---|---|
| Build | Built-in, Jekyll by default | Your own workflow |
| Best for | Plain HTML or Jekyll sites | Other generators, custom build steps |
| You configure | A branch and a folder | A workflow file in `.github/workflows` |

## Worked example: a project site from main

In a clone of the `octo-app` repository:

```bash
git switch main
echo "<h1>Hello from Pages</h1>" > index.html
touch .nojekyll

git add index.html .nojekyll
git commit -m "Add home page"
git push
```

Then on GitHub, open **Settings > Pages**. Under **Source**, choose **Deploy from a branch**, set the branch to `main` and the folder to `/ (root)`, and select **Save**. A **pages build and deployment** run appears in the **Actions** tab. When it finishes, **Settings > Pages** shows the site address and a **Visit site** button. The address is `https://my-org.github.io/octo-app/`.

## Custom domains and HTTPS

1. In **Settings > Pages**, type your domain, such as `www.example.com`, in **Custom domain** and select **Save**. For branch deploys, GitHub commits a file named `CNAME` to the publishing folder to record it. With GitHub Actions deploys, no `CNAME` file is needed.
2. At your DNS provider, point a subdomain such as `www` at your `<owner>.github.io` address with a **CNAME record**.
3. An **apex domain** (the bare domain, such as `example.com`) uses A and AAAA address records instead, or an ALIAS or ANAME record if your provider supports one. Copy the values from the GitHub Pages documentation.
4. **Verify** the domain in your account or organization settings, under **Pages**, so nobody else can use it for their own Pages site.
5. When the DNS check passes and the certificate is ready, tick **Enforce HTTPS**. Visitors who type `http://` are then sent to the `https://` address. DNS changes and the certificate can take some time to be ready.

## Try it

1. On github.com, select **+ > New repository**. Repository name: `pages-test`. Choose **Public**, tick **Add a README file**, and select **Create repository**.
2. Select **Add file > Create new file**. Name: `index.html`. Content: `<h1>Hello from Pages</h1>`. Select **Commit changes** and commit to `main`.
3. Open **Settings > Pages**. Source: **Deploy from a branch**. Branch: `main`, folder `/ (root)`. Select **Save**.
4. Open the **Actions** tab and wait for the **pages build and deployment** run to finish.
5. Return to **Settings > Pages** and select **Visit site**. Your page loads at `https://<your-username>.github.io/pages-test/` over HTTPS.
6. Clean up: open **Settings > General**, scroll to **Danger Zone**, and select **Delete this repository**. This also removes the site.

## Common mistakes

- Using links that start with `/` on a project site, so styles and images fail to load.
- Expecting server-side code or a database to run. Pages serves static files only.
- Publishing private data because the repository is private. The site itself is still public.
- Losing folders that start with an underscore because Jekyll ignored them. Add `.nojekyll`.
- Skipping domain verification, or ticking **Enforce HTTPS** before DNS and the certificate are ready.

## Key terms

- **Static site**: a site made of files served as they are, with no server-side code.
- **Publishing source**: where Pages gets the site from, either a branch and folder or a GitHub Actions workflow.
- **Jekyll**: a static site generator that turns Markdown and templates into HTML; branch deploys use it by default.
- **Custom domain**: your own domain name, such as `www.example.com`, pointing at a Pages site.
- **Apex domain**: a bare domain with no subdomain, such as `example.com`.
- **CNAME record**: a DNS record that points one name at another name.
