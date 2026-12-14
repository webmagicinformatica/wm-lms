# Capstone lab, part 2: Build the three feature branches

**Goal**

You will build each feature on its own branch, all three from the same commit on `main`. The Projects branch gets four messy commits on purpose, for tidying in the next part. The Projects and FAQ branches both add a link at the end of the same navigation list, which plants the conflict you resolve later.

**Where and cost**

- **Environment:** a Codespace on `my-site`.
- **Time:** about 15 minutes.
- **Cost:** free within the free monthly Codespaces usage. Stop the Codespace when you take a break.

**Before you start**

Continue from **Capstone lab, part 1: Write the checklist and plan three features**. Have your note with the issue numbers `#P`, `#V` and `#F`.

## Open your Codespace

1. On the repository page, select **Code > Codespaces**. Select your existing Codespace on `main`, or **Create codespace on main**.
2. In the terminal, update `main`:

   ```bash
   git switch main
   git pull
   git log --oneline -3
   ```

   You see your three most recent commits, and `git status` reports that your branch is up to date with `origin/main`.

## Feature 1: the Projects page (messy on purpose)

1. Create the branch and the page:

   ```bash
   git switch -c feature/projects-page
   cp index.html projects.html
   code projects.html
   ```

2. In `projects.html`, change the text inside `<title>` to `Projects`. Replace the first `<h1>` and the paragraphs under it with the block below. Keep the typo in "Projcts": you fix it in a later commit.

   ```html
   <h1>Projcts</h1>
   <p>Things I have built while learning Git and GitHub.</p>
   <ul>
     <li>my-site: this website, released through reviewed pull requests</li>
   </ul>
   ```

3. Save the file, then commit:

   ```bash
   git add projects.html
   git commit -m "add projects page"
   ```

4. Add a second `<li>` under the first one, for example `<li>guestbook: my first open-source pull request</li>`. Save, then run `git commit -am "wip"`.
5. Fix the typo and commit:

   ```bash
   sed -i 's/Projcts/Projects/' projects.html
   git commit -am "fix typo"
   ```

6. Open `index.html` and find the navigation list: the `<ul>` inside `<nav>`. Add this line as the **last** `<li>` in that list:

   ```html
   <li><a href="projects.html">Projects</a></li>
   ```

   If your `index.html` has no `<nav>` yet, add this block directly after the opening `<body>` tag, then add the Projects line inside it:

   ```html
   <nav>
     <ul>
       <li><a href="index.html">Home</a></li>
     </ul>
   </nav>
   ```

7. Commit the link with `git commit -am "link projects page from nav"`.

## Feature 2: the version in the footer

1. Go back to `main` and create the branch:

   ```bash
   git switch main
   git switch -c feature/footer-version
   code index.html
   ```

2. Inside the `<footer>` element, add `<p>Version 2.0.0</p>`. If there is no footer, add this block just before `</body>`:

   ```html
   <footer>
     <p>Version 2.0.0</p>
   </footer>
   ```

3. Save, commit and push:

   ```bash
   git commit -am "Show the site version in the footer"
   git push -u origin feature/footer-version
   ```

   The push output ends with a line saying the branch is set up to track `origin/feature/footer-version`.

## Feature 3: the FAQ page

1. Start again from `main`:

   ```bash
   git switch main
   git switch -c feature/faq-page
   cp index.html faq.html
   code faq.html
   ```

2. In `faq.html`, set `<title>` to `FAQ`. Replace the first `<h1>` and the paragraphs under it with:

   ```html
   <h1>FAQ</h1>
   <h2>How is this site published?</h2>
   <p>Every change goes through a reviewed pull request, then GitHub Pages publishes main.</p>
   ```

3. In `index.html`, add this as the **last** `<li>` of the same navigation list. Add a `<nav>` as shown under Feature 1 if your file has none.

   ```html
   <li><a href="faq.html">FAQ</a></li>
   ```

4. Commit and push:

   ```bash
   git add faq.html index.html
   git commit -m "Add an FAQ page and link it from the nav"
   git push -u origin feature/faq-page
   ```

**Check your work**

You are done when `git branch` lists `feature/projects-page`, `feature/footer-version` and `feature/faq-page`, `git log --oneline main..feature/projects-page` shows four commits, and the footer and FAQ branches appear on github.com in the branch menu.

**Clean up**

Stop the Codespace at github.com/codespaces if you are taking a break. Keep it and all three branches: the Projects branch is not pushed yet, and the next part tidies it.
