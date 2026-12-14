# Lab: Build a practice history and recover commits with reflog

**Goal**

You will run a course script that builds a practice history for this section: a `feature/faq` branch with eight messy commits, a `release-1.0` branch, and a `main` that has moved on. Then you will throw away two commits on purpose and get them back with the reflog.

**Where and cost**

- **Where:** a GitHub Codespace on your `my-site` repository.
- **Time:** about 12 minutes.
- **Cost:** nothing within the free monthly Codespaces usage. Check GitHub's Codespaces billing documentation for the current allowance, and stop the Codespace when you finish.

**Before you start**

- Your Git identity must be set: `git config --global user.name` and `git config --global user.email` both print a value.
- Run `git config --global core.editor`. It should print `code --wait`. If it prints nothing, run `git config --global core.editor "code --wait"`. Later labs use it.
- This section's labs push directly to `main`. If a ruleset already blocks that, open it in **Settings > Rules > Rulesets** and set **Enforcement status** to **Disabled** until the end of the section.

## Create the practice history

1. On github.com, open `my-site`, select **Code > Codespaces**, and resume your Codespace or select **Create codespace on main**.
2. In the terminal, make sure `main` is clean:

   ```bash
   cd /workspaces/my-site
   git switch main
   git status
   ```

   It should say `nothing to commit, working tree clean`.
3. Create the script in your home folder, outside the repository, with `code ~/lab-setup.sh`. Paste in the script below, save and close the tab.

   ```bash
   # lab-setup.sh: builds the practice history for the labs on rewriting history.
   # Run it from the top folder of your my-site repository: bash ~/lab-setup.sh
   set -euo pipefail

   if [ ! -d .git ]; then
     echo "Run this script from the top folder of your my-site repository." >&2
     exit 1
   fi
   if [ -n "$(git status --porcelain)" ]; then
     echo "You have uncommitted changes. Commit or stash them, then run the script again." >&2
     exit 1
   fi
   for f in support.html faq.html faq.css CHANGELOG.md check.sh; do
     if [ -e "$f" ]; then
       echo "$f already exists, so the script stopped without changing anything." >&2
       exit 1
     fi
   done
   for b in feature/faq release-1.0; do
     if git show-ref --verify --quiet "refs/heads/$b"; then
       echo "Branch $b already exists, so the script stopped without changing anything." >&2
       exit 1
     fi
   done

   echo "Updating main..."
   git switch -q main
   git pull -q --ff-only

   # Shared starting point: a support page, a changelog and a title check
   cat > support.html <<'EOF'
   <!DOCTYPE html>
   <html lang="en">
   <head>
     <meta charset="utf-8">
     <title>Support - My Site</title>
   </head>
   <body>
     <h1>Support</h1>
     <p>Questions? Read the notes below or email us.</p>
     <p>Email: helo@example.com</p>
   </body>
   </html>
   EOF

   cat > CHANGELOG.md <<'EOF'
   # Changelog

   ## Unreleased

   - Nothing yet

   ## 1.0.0

   - First public version of the site
   EOF

   cat > check.sh <<'EOF'
   #!/usr/bin/env bash
   # Passes (exit code 0) when the support page title is correct.
   # Fails (exit code 1) when the title is broken.
   grep -q '<title>Support - My Site</title>' support.html
   EOF
   chmod +x check.sh

   git add support.html CHANGELOG.md check.sh
   git commit -q -m "Add support page, changelog and title check"

   # Both practice branches start here
   git branch release-1.0
   git branch feature/faq

   # main: a real fix, then a changelog entry
   sed -i 's#helo@example.com#hello@example.com#' support.html
   git commit -q -am "Fix the support email address"

   sed -i 's#^- Nothing yet$#- Fix the support email address#' CHANGELOG.md
   git commit -q -am "Note the email fix in the changelog"

   # main: eight small edits, and one of them breaks the page title
   add_para() {
     sed -i "s#</body>#  <p>$1</p>\n</body>#" support.html
     git commit -q -am "$2"
   }
   add_para "We reply within two working days." "Add reply times to the support page"
   add_para "You can return any item within 30 days." "Add a returns section"
   add_para "Orders usually ship in three to five days." "Add a shipping section"

   sed -i 's#Questions? Read the notes below or email us.#Need help? Read the notes below or email us.#' support.html
   git commit -q -am "Reword the support intro"

   sed -i 's#  <meta charset="utf-8">#  <meta charset="utf-8">\n  <meta name="description" content="Help with orders, returns and shipping">#' support.html
   sed -i 's#</title>#<title>#' support.html
   git commit -q -am "Tidy the support page head"

   add_para "We accept cards and bank transfers." "Add a payment section"
   add_para '<a href="index.html">Back to the home page</a>' "Add a link back to the home page"
   add_para "This page was last reviewed by the support team." "Add a review note"

   # feature/faq: eight messy commits
   git switch -q feature/faq

   cat > faq.html <<'EOF'
   <!DOCTYPE html>
   <html lang="en">
   <head>
     <meta charset="utf-8">
     <title>FAQ - My Site</title>
   </head>
   <body>
     <h1>Frequently asked questions</h1>
   </body>
   </html>
   EOF
   git add faq.html
   git commit -q -m "wip"

   sed -i 's#</body>#  <h2>How do I contact you?</h2>\n  <p>Use the suport page.</p>\n</body>#' faq.html
   git commit -q -am "more"

   cat > faq.css <<'EOF'
   h1 {
     color: #333333;
   }
   EOF
   git add faq.css
   git commit -q -m "faq styles"

   sed -i 's#suport#support#' faq.html
   git commit -q -am "fix"

   sed -i 's#^- Nothing yet$#- Add an FAQ pgae#' CHANGELOG.md
   git commit -q -am "changelog"

   sed -i 's#  <title>FAQ - My Site</title>#  <title>FAQ - My Site</title>\n  <link rel="stylesheet" href="faq.css">#' faq.html
   git commit -q -am "oops forgot the css link"

   sed -i 's/#333333/#1a4d80/' faq.css
   git commit -q -am "colour"

   sed -i 's#pgae#page#' CHANGELOG.md
   git commit -q -am "typo"

   # Publish everything and finish on main
   git switch -q main
   git push -q origin main
   git push -q -u origin release-1.0
   git push -q -u origin feature/faq

   echo
   echo "Setup complete. The eight messy commits on feature/faq are:"
   git log --oneline main..feature/faq
   ```

4. Run it from the repository folder with `bash ~/lab-setup.sh`. You should see `Updating main...`, then `Setup complete...`, then eight short lines: `typo`, `colour`, `oops forgot the css link`, `changelog`, `fix`, `faq styles`, `more` and `wip`, newest first. Ignore any `remote:` lines.
5. You now have:
   - `main`: a support page, a real fix to its email address, and eight small edits. One of them broke the page title.
   - `release-1.0`: the commit before the email fix.
   - `feature/faq`: an FAQ page in eight messy commits.
6. Open the **Source Control** view and look at the commit graph: `main` and `feature/faq` go different ways from the same commit.

## Lose two commits on purpose, then get them back

1. Switch to the feature branch and throw away its last two commits:

   ```bash
   git switch feature/faq
   git reset --hard HEAD~2
   git log --oneline -3
   git status
   ```

   The log now shows `oops forgot the css link` on top: `typo` and `colour` are gone. `git status` says your branch is behind `origin/feature/faq` by 2 commits.
2. Read the reflog, the local record of everywhere `HEAD` has been:

   ```bash
   git reflog -5
   ```

   The top line is `HEAD@{0}: reset: moving to HEAD~2`. The line below it, `HEAD@{1}: checkout: moving from main to feature/faq`, is where you were before the reset.
3. Move the branch back to that point. If the line you need has a different number, use that label instead:

   ```bash
   git reset --hard HEAD@{1}
   git log --oneline -2
   ```

   `typo` and `colour` are back. The reflog also works for commits you never pushed.

**Check your work**

You are done when `git log --oneline main..feature/faq` lists all eight messy commits again, and `git status` on `feature/faq` says it is up to date with `origin/feature/faq`.

**Clean up**

Stop the Codespace from github.com/codespaces (**...** menu, **Stop codespace**). Keep the Codespace, the script's files and the `feature/faq` and `release-1.0` branches: the rest of this section uses them. Leave any ruleset disabled until the end of the section.
