# Lab: Build your profile and find projects to follow

**Goal**

You make your GitHub profile introduce you with a profile README and a pinned `gh900-portfolio`. Then you practise how people find projects: a topic page, a star list, and the verified creator badge in GitHub Marketplace.

**Where and cost**

- Environment: the GitHub web UI in any modern browser.
- Time: about 15 minutes.
- Cost: nothing. Nothing in this lab needs a paid plan, and nothing you click starts billing.

**Before you start**

Continue signed in from **Lab: Fork the guestbook and open a pull request upstream**. Have your public `gh900-portfolio` repository ready. Wherever you see `YOUR-USERNAME`, type your own username.

## Create your profile README

A public repository with exactly the same name as your username is special: GitHub shows its root `README.md` on your profile page.

1. Select **+** > **New repository**. **Owner:** your personal account. **Repository name:** `YOUR-USERNAME`, matching exactly. GitHub shows a note that this is a special repository whose README appears on your profile; that confirms the name.
2. **Description:** `My GitHub profile`. **Visibility:** **Public** (a private one does not show on your profile). Turn on **Add README** (or **Add a README file**). Select **Create repository**.
3. Open `README.md`, select the pencil icon and replace the text with a short introduction, for example:

   ```markdown
   # Hi, I'm Asha

   I'm learning Git and GitHub and preparing for the GitHub Foundations (GH-900) exam.

   ## What I'm working on

   - [gh900-portfolio](https://github.com/YOUR-USERNAME/gh900-portfolio): my practice repository
   - Issues, pull requests, Projects and GitHub Actions
   ```

   Use your own name, or leave it out. Don't add an email address, phone number or anything you would not want public.
4. Check the **Preview** tab, then **Commit changes...** with the message `Add profile README`, directly to `main`.
5. Go to `https://github.com/YOUR-USERNAME`. Your README appears in a card at the top of the profile.

## Pin gh900-portfolio

Pinned items appear near the top of your profile. You can pin up to six.

6. On your profile, in **Popular repositories** (or **Pinned**), select **Customize your pins**.
7. Select `gh900-portfolio` and **Save pins**. It shows as a pinned card with its description and main language. Below the pins is your contribution graph, which counts the commits from these labs.

## Find a project through a topic, star it and list it

Topics are labels that owners add in a repository's **About** panel. The `good-first-issue` topic marks projects that welcome new contributors.

8. Go to `https://github.com/topics/good-first-issue`, or search `topic:good-first-issue` and select **Repositories**. Open a project that interests you.
9. On its **Issues** tab, type `label:"good first issue"` in the filter box and press Enter. That label is how maintainers mark beginner-friendly tasks.
10. Select **Star**, then the small arrow next to **Starred** > **Create list**: **Name:** `GH-900 practice`, **Description:** `Projects I might contribute to`, **Create**. Make sure **GH-900 practice** is ticked.
11. On your profile, select the **Stars** tab. Your list appears with the project in it.

A star is a bookmark. It does not subscribe you to notifications. Watching does that.

## Check a Marketplace action for the verified creator badge

12. Go to `https://github.com/marketplace`, filter by **Actions**, search `checkout` and open the **Checkout** action published by `actions`.
13. Near the publisher name and in the side panel you see a verified badge and a **Verified creator** note: GitHub has checked who the publisher is.
14. Search for an action from a less familiar publisher and compare. Many have no badge.

The badge confirms who published the action. It does not mean GitHub has reviewed its code. Don't add or install anything here.

**Check your work**

- `https://github.com/YOUR-USERNAME` shows your README at the top of the profile. If not, check that the repository name matches your username exactly, that it is **Public**, and that `README.md` is at its root.
- `gh900-portfolio` appears under **Pinned**, and the **Stars** tab shows the **GH-900 practice** list with one project.
- Your guestbook pull request from the previous lab is still listed under `is:pr author:@me` on the practice repository, open or merged.

**Clean up**

Keep your profile repository, your pins and your star list. They are part of your `gh900-portfolio` project.

If you have not yet deleted your `gh900-guestbook` fork, delete it once your pull request shows **Merged** or **Closed**, as described in **Lab: Fork the guestbook and open a pull request upstream**: **Settings** > **General** > **Danger Zone** > **Delete this repository**, or `gh repo delete YOUR-USERNAME/gh900-guestbook`.
