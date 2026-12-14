# Gists: share snippets and small files

A colleague asks for the short script you use to clean up old log files. Creating a whole repository, with a README and settings, feels like too much for one small file. A **gist** is GitHub's lightweight answer. It is a quick way to share a snippet, a config example or a few small files, and each gist has its own web address.

## What a gist is

A gist is a small set of files, often just one, with an optional description. You create gists at gist.github.com, or from the **+** menu at the top of any GitHub page by choosing **New gist**.

- Each file has a name. The **extension** (for example `.sh`, `.py` or `.md`) tells GitHub how to highlight the code, and Markdown files are shown formatted.
- The description is what people see in gist lists and search results, so make it clear.
- A useful picture: a gist is a sticky note you can hand out, with every older version kept underneath.

## Public and secret gists

When you create a gist, you choose one of two buttons: **Create secret gist** or **Create public gist**.

| | Public gist | Secret gist |
|---|---|---|
| Listed in Discover | Yes | No |
| Shows in search | Yes | No (only for the signed-in author) |
| Who can open the link | Anyone | Anyone who has the link |

Discover is the page where people browse recent public gists. A secret gist stays out of Discover and search, but **secret does not mean private**. Anyone who has the URL can open it, without signing in. Treat the link itself as the key.

This leads to two rules:

- Never put passwords, tokens, keys or personal data in any gist, public or secret.
- If only named people should see something, use a private repository instead. A private repository checks permissions; a secret gist does not.

## Every gist is a Git repository

Behind the scenes, each gist is a Git repository. That gives it the same history features as any repository:

- **Revisions.** Creating the gist makes the first commit, which GitHub shows as a revision. Every edit you save adds a new revision, and nothing is overwritten. The **Revisions** tab lists each change as a diff, so you can see what changed and when. An older version is always there to read and copy from.
- **Cloning.** You can clone a gist with Git, edit it on your own machine and push changes back.
- **Forking.** Only the owner can edit a gist. Other people can **fork** it to get their own copy to change, or they can leave a comment.

A gist holds a flat list of files. It has no folders.

## Embedding, starring and commenting

- **Embed.** The embed option on a gist page gives you a short script tag. Paste it into a blog or web page, and the gist appears there with its highlighting. It looks like this, with your username and the gist ID:

```html
<script src="https://gist.github.com/octo-user/GIST_ID.js"></script>
```

- **Star.** Star any gist you find useful. Your starred gists are listed together, so you can find them again later. Starring does not change the gist.
- **Comment.** Anyone signed in can comment on a gist. Comments support Markdown and @mentions, which suits questions about a snippet.

## When a gist beats a repository

| Need | Gist | Repository |
|---|---|---|
| One snippet or a few small files | Good fit | More than you need |
| Folders | Not supported | Yes |
| Others change the content | They fork it | Collaborators push directly |
| Discussion | Comments | Issues and pull requests |
| Privacy | Secret is link-only | Private needs permission |

Pick a gist for something small that you want to share quickly. Once you need folders, collaborators, issues, pull requests or real privacy, create a repository instead.

## Worked example

In the browser, open **+ > New gist**, type a description, a file name such as `cleanup.sh` and the content, then select **Create secret gist**. Later, select **Edit**, change the file and select **Update secret gist**. The **Revisions** tab now shows two revisions and the diff between them.

You can do the same from a terminal with the GitHub CLI (`gh`), after signing in with `gh auth login`. This creates a gist from a local file. It is secret unless you add `--public`:

```bash
gh gist create cleanup.sh --desc "Delete old log files"
```

The command prints the gist's URL. The gist ID is the last part of that URL. Replace `GIST_ID` below with your ID, then clone, edit, commit and push:

```bash
git clone https://gist.github.com/GIST_ID.git
cd GIST_ID
echo "# Keeps logs for 7 days" >> cleanup.sh
git commit -am "Document log retention"
git push
```

Git may ask you to authenticate. The same HTTPS sign-in you use for GitHub repositories works here. Refresh the gist on GitHub, and the Revisions tab shows your push as a new revision.

## Try it

1. Sign in to GitHub, open the **+** menu at the top of the page and choose **New gist**.
2. Gist description: `Practice gist`. Filename including extension: `hello.md`. Content: a heading such as `# Hello` and one sentence.
3. Select **Create secret gist**.
4. On the gist page, select **Edit**, add a second sentence and select **Update secret gist**.
5. Open the **Revisions** tab and read the diff between the two revisions.
6. Copy the gist's URL from the address bar and open it in a private browsing window where you are not signed in. The gist opens, which shows that secret does not mean private.
7. Clean up: on the gist page, select **Delete** and confirm.

## Exam tips

- A secret gist is unlisted, not private. Anyone with the URL can open it. If a question needs content restricted to specific people, the answer is a private repository, not a secret gist.
- Every gist is a Git repository, so it has revisions and can be cloned and forked.
- Only the owner edits a gist. Others fork it or comment on it.
- Choose a gist for a small snippet; choose a repository when the scenario needs folders, collaborators, issues or pull requests.

## Key terms

- **Gist**: a small set of files shared at its own URL on gist.github.com.
- **Public gist**: listed in Discover and shown in search.
- **Secret gist**: not listed or searchable, but open to anyone who has the link.
- **Revision**: one saved version of a gist, recorded as a Git commit.
- **Discover**: the page for browsing recent public gists.
- **Embed**: a script tag that shows a gist inside another web page.
- **Fork (of a gist)**: your own copy of someone else's gist that you can change.
