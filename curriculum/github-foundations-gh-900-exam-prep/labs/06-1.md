# Lab: Turn on Discussions and start a wiki

**Goal**

You add the places where people talk and document outside the code. You turn on Discussions and post a Q&A question with a marked answer, move an issue that is really a conversation into Discussions, and start a wiki with two linked pages.

**Where and cost**

- **Environment:** the GitHub web UI. An optional check uses `git` in a terminal (a codespace or your own computer).
- **Time:** about 14 minutes.
- **Cost:** nothing on a free personal account. Discussions and wikis work on public repositories on GitHub Free. Plan rules for wikis on **private** repositories are different, so keep `gh900-portfolio` public.

**Before you start**

- You are signed in to github.com, and two-factor authentication is on.
- You own the **public** repository `gh900-portfolio` with a `README.md` on `main`. If you skipped earlier labs, create it: **+** > **New repository** > `gh900-portfolio` > **Public** > tick **Add a README file** > **Create repository**.
- Replace `YOUR-USERNAME` with your username.

## Turn on Discussions and the wiki

1. Open `https://github.com/YOUR-USERNAME/gh900-portfolio` and select **Settings**. On the **General** page, scroll to **Features**.
2. Tick **Wikis**. Under it, make sure **Restrict editing to collaborators only** is ticked. Everyone can still read a public wiki, but only collaborators can change it.
3. Tick **Discussions**. If a **Set up discussions** button appears, select it, then **Start discussion** to publish the pre-written welcome post.
4. The repository now has **Discussions** and **Wiki** tabs next to **Code**, **Issues** and **Pull requests**.

## Ask and answer in Q&A

Q&A is a discussion category where one reply can be marked as the answer. The person who started the discussion, and people with triage access or higher, can mark it.

5. Select **Discussions** > **New discussion**. Next to **Q&A**, select **Get started**.
6. Title: `How do I preview Markdown before committing?` Body: `I want to check how my README looks before I commit it. Where can I do that in the web editor?` Select **Start discussion**.
7. In the main comment box at the bottom (not the **Reply** link on a comment, because only a top-level comment can be the answer), type `Open the file in the web editor and switch to the Preview tab. It shows the rendered Markdown before you commit.` and select **Comment**.
8. On your comment, select **Mark as answer**. The answer is highlighted near the top, and the discussion shows as **Answered**.

## Convert an issue to a discussion

Issues are for actionable work. Open-ended ideas often belong in Discussions.

9. Select **Issues** > **New issue**. If a template chooser appears, choose the blank issue option, or your template if blank issues are off.
10. Title: `Idea: should the portfolio have a dark theme?` Description: `Not sure yet. Opening this to collect opinions.` Select **Create** (or **Submit new issue**).
11. At the bottom of the right sidebar, select **Convert to discussion**. Set **Category** to `Ideas` and select **I understand, convert this issue**.

The discussion opens in **Ideas**. The issue no longer appears in the **Issues** list, and its old link leads to the discussion.

## Create a wiki with two linked pages

A wiki is a set of pages for longer documentation. Behind the scenes it is a separate Git repository.

12. Select **Wiki** > **Create the first page**. Leave the title as `Home` and replace the content with:

    ```markdown
    # gh900-portfolio wiki

    This wiki holds longer notes about the portfolio project.

    ## Pages

    - Setup notes (link coming next)
    ```
13. Check the edit mode is **Markdown**. Edit message: `Create Home page`. Select **Save page**.
14. Select **New page**. Title: `Setup notes`. Content:

    ```markdown
    # Setup notes

    - Repository: public, with a README, license and .gitignore
    - Default branch: main
    - Features turned on: Issues, Discussions, Wiki, Pages
    ```

    Edit message: `Add setup notes`. Select **Save page**.
15. Open **Home** from the **Pages** list on the right and select **Edit**. Replace `- Setup notes (link coming next)` with `- [[Setup notes]]`. Double square brackets are wiki link syntax. Edit message: `Link Setup notes from Home`. **Save page**.
16. On **Home**, select the **Setup notes** link. It opens the page you created.

**Optional terminal check.** The wiki is a Git repository you can clone:

```bash
GH_USER=your-username
git clone "https://github.com/${GH_USER}/gh900-portfolio.wiki.git"
cd gh900-portfolio.wiki
ls
git log --oneline
```

`ls` lists `Home.md` and `Setup-notes.md` (spaces become hyphens). `git log --oneline` shows three commits, one per **Save page**. Then run `cd ..` and `rm -rf gh900-portfolio.wiki`. This does not change the wiki on GitHub.

**Check your work**

- The Q&A discussion "How do I preview Markdown before committing?" shows as answered, with your comment highlighted.
- "Idea: should the portfolio have a dark theme?" is in the **Ideas** category, with no matching open issue.
- The wiki has **Home** and **Setup notes**, and the link on **Home** opens **Setup notes**.

**Clean up**

Nothing to delete. Keep Discussions and the wiki: they are part of your portfolio, and the next labs in this section continue in the same repository.
