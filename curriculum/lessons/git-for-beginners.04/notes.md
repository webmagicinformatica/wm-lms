# Writing good commits: size, messages and Conventional Commits

Imagine you open a project's history a year from now. You want to find the moment a bug appeared. You run `git log --oneline` and see `wip`, `fix`, `stuff` and `more changes`. None of that helps. The commits exist, but the story behind them is lost.

Good commits fix this. Each one is small enough to understand on its own, and its message says what changed and why. That helps you later. It helps teammates who review your work today. It also helps tools that read your history.

## One logical change per commit

A commit should hold **one logical change**: one idea you could describe in a single short sentence. For example:

- Add the contact page.
- Fix the broken link in the footer.
- Explain local preview in the README.

Each of these is its own commit. You would not put all three in one commit.

Why this helps:

- **Review is easier.** A reviewer can follow one idea at a time.
- **Undo is safer.** If one commit turns out to be wrong, you can undo it without losing unrelated work.
- **Search works.** When `git log` or `git blame` points you to a commit, that commit explains itself.

You may have already mixed two changes in one file. You don't have to start again. Stage the parts separately with `git add -p`, and commit each part on its own.

A good habit is to leave the project working after each commit. Then it is safe to go back to any point in the history.

## The anatomy of a commit message

Git treats the first line of a message as the **subject**. Many views show only that line, for example `git log --oneline` and the commit list on GitHub.

| Part | What goes there | Guideline |
|---|---|---|
| Subject | A short summary of the change | About 50 characters, imperative mood, no full stop at the end |
| Blank line | Nothing | Separates the subject from the body |
| Body | Why you made the change, and any context | Wrap onto short lines (many teams use about 72 characters) |
| Footer | Issue references and notes | For example `Fixes #12` |

Git's own documentation suggests the same shape: a short first line, a blank line, then a fuller description.

**Imperative mood** means you write the subject as an instruction: `Add contact page`, not `Added contact page` or `Adding contact page`. A simple test is to finish this sentence: "If applied, this commit will ...". "Add contact page" fits. "Added contact page" does not.

The **body explains why**. The diff already shows what changed, so use the body for the reason. Small, obvious changes may need only a subject.

## Referencing issues

On GitHub, you can link a commit to an issue by writing its number, such as `#12`. If you put a **closing keyword** in front of it, GitHub closes the issue when the commit reaches the default branch. The keywords are `close`, `closes`, `closed`, `fix`, `fixes`, `fixed`, `resolve`, `resolves` and `resolved`.

- `Refs #12` or `See #12`: links the issue only.
- `Fixes #12`: links it and closes it once the commit is on the default branch.

Pull requests use the same keywords, which you will see when we look at issues and pull requests.

## Conventional Commits, as an option

Some teams add structure with a convention called **Conventional Commits**. Each subject starts with a type, an optional scope in brackets, a colon and a short description:

```text
feat: add contact page
fix(nav): correct broken link in footer
docs: explain local preview
```

| Type | Use it for |
|---|---|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | A change to documentation only |
| `refactor`, `test` and others | Types each team agrees on |

A breaking change is marked with `!` after the type (`feat!: ...`) or a `BREAKING CHANGE:` footer. This convention is optional. It helps when tools read your history, for example to build release notes. Plain, clear messages work well too. Being consistent matters more than which style you choose.

## Writing in the editor vs `-m`

You can write a message in two ways.

With `-m`, you type the message on the command line. This is quick for a one-line subject. If you pass `-m` twice, the second one becomes the body as a separate paragraph:

```bash
git commit -m "docs: explain local preview"
git commit -m "fix: correct broken link in footer" -m "The footer linked to contact.htm, but the page is contact.html."
```

If you run `git commit` with no message, Git opens your editor, the one set in `core.editor`. You get room for a subject, a blank line and a body. This is easier when you need to explain why. To use VS Code and make Git wait until you close the file:

```bash
git config --global core.editor "code --wait"
```

Save and close the file to finish the commit. If you close it with an empty message, Git stops and makes no commit.

## Worked example: the same work, two histories

Here is one afternoon of work on the sample website, recorded two ways.

Messy:

```text
9c1e4b7 more changes
5a2d8f0 fix
3f9c2ab wip
```

Clean:

```text
b7e3a91 docs: explain local preview
4d0c6e2 fix: correct broken link in footer
1a8f5c3 feat: add contact page
```

The code is the same in both. Only the commits and messages differ, and that is what makes the history useful. Here is the full message of the fix commit:

```text
fix: correct broken link in footer

The footer linked to contact.htm, but the page
is contact.html, so visitors saw a 404 error.

Fixes #12
```

The subject is short and imperative, with no full stop. The body gives the reason, wrapped onto short lines so it reads well in a terminal. The footer closes issue 12 once the commit is on the default branch.

## Try it

1. Open your `my-site` repository in a Codespace or a local terminal.
2. Make two unrelated changes: change a heading in `index.html` and add a line to `README.md`.
3. If you use VS Code, run `git config --global core.editor "code --wait"`.
4. Run `git add index.html`, then `git commit`. In the editor, write a subject such as `Update homepage heading`, a blank line and one sentence on why. Save and close the file.
5. Run `git add README.md`, then `git commit -m "docs: describe the site" -m "New visitors need to know what the site is for."`.
6. Run `git log --oneline -2` to see the two subjects, then `git log -1` to see the full message with its body.
7. Clean up: the two commits can stay in your practice history. If you used a Codespace, stop it at github.com/codespaces.

## Common mistakes

- **Mixing unrelated changes** in one commit. Split them with `git add -p`.
- **Vague or past-tense subjects** such as `fixed stuff`. Write `Fix broken footer link`.
- **Explaining only what changed.** The diff shows what. The body should say why.
- **Forgetting the blank line** between subject and body.
- **Using a closing keyword too early.** `Fixes #12` on a partial fix closes the issue anyway. Use `Refs #12` instead.
- **Not rereading the message.** Read it once before you save. You are writing for someone who wasn't there.

## Key terms

- **Logical change**: one idea you can describe in a single sentence. It is the right size for a commit.
- **Subject line**: the first line of a commit message, shown by `git log --oneline`.
- **Imperative mood**: writing as an instruction, such as "Add", "Fix" or "Remove".
- **Body**: the text after the blank line. It explains why.
- **Closing keyword**: a word such as `Fixes` before an issue number. It closes the issue when the commit reaches the default branch.
- **Conventional Commits**: an optional convention of typed subjects, such as `feat:`, `fix:` and `docs:`.
- **`core.editor`**: the Git setting that chooses which editor opens for commit messages.
