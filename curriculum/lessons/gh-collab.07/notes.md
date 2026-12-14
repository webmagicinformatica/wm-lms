# CODEOWNERS and required reviews

A pull request changes the payment code in a shared repository. Someone approves it, it merges, and the person who knows that code best never saw it. A `CODEOWNERS` file prevents this. It tells GitHub who owns which files, so the right people are asked to review automatically. When you add a ruleset, their approval becomes a requirement, not only a request.

## What a CODEOWNERS file does

`CODEOWNERS` is a plain text file in your repository. Each line pairs a path pattern with one or more owners. When someone opens a pull request, GitHub checks which files changed. Then it requests a review from the owners of those files.

- For a draft pull request, the review request waits until the author marks it ready for review.
- On its own, the file only *requests* reviews. It does not block a merge. To make an owner's approval required, you add a rule to the branch (see below).

## Where the file can live

The file is always named `CODEOWNERS`, in capital letters. It can be in one of three places. GitHub uses the first one it finds, in this order:

1. `.github/CODEOWNERS`
2. `CODEOWNERS` at the root of the repository
3. `docs/CODEOWNERS`

The file must be on the **base branch** of the pull request. This is the branch the pull request will merge into. A `CODEOWNERS` file that exists only on a feature branch has no effect until it is merged into `main`.

## Pattern syntax

Each line has a pattern, a space, and one or more owners. Lines that start with `#` are comments. An owner can be:

- a user, such as `@octo-dev`
- a team, such as `@my-org/api-team`
- the email address of a GitHub account

Patterns follow most of the rules of `.gitignore` files, with some exceptions. Negation with `!` does not work. Character ranges in square brackets do not work. Escaping a leading `#` with a backslash does not work.

| Pattern | Matches |
|---|---|
| `*` | every file in the repository |
| `*.js` | any `.js` file, anywhere |
| `/docs/` | the `docs` folder at the repository root, and everything in it |
| `docs/` | any folder called `docs`, at any depth |
| `/api/payments/` | the `payments` folder inside the root `api` folder |

A leading slash anchors the pattern to the repository root.

## Last match wins

When several lines match the same file, the **last matching line wins**. So order matters. Put general rules at the top and specific rules below them. If you reverse the order, the general rule takes over silently, and the specific owners are never requested.

## Teams as owners

In an organization, a team is usually a better owner than a person. People change roles, but the team name stays the same.

- Users and teams must have **write** access to the repository. Otherwise GitHub ignores them as owners.
- A team must be **visible**.
- When a team owns a path, its members see the review request. An approval from any one member counts as the code owner's approval.

If a line has invalid syntax, GitHub skips that line. Open the file on github.com and any errors are highlighted.

## Requiring code owner review in a ruleset

To turn the request into a requirement:

1. Go to **Settings > Rules > Rulesets** and open (or create) the branch ruleset that targets your default branch.
2. Turn on **Require a pull request before merging** and expand its options.
3. Tick **Require review from Code Owners**.
4. Tick **Dismiss stale pull request approvals when new commits are pushed**.
5. Save the ruleset.

Now a pull request that changes owned files cannot merge until an owner of those files approves. If it changes files with different owners, it needs an approval from an owner of each. Classic branch protection rules offer the same two options.

## Dismissing stale approvals

An approval is **stale** when new commits arrive after it. Without this option, someone can get an approval and then push a different change on top. The old approval still counts. With the option on, a new push clears earlier approvals, and the owners review again.

## Worked example

An organization called `my-org` keeps this `.github/CODEOWNERS` file on `main`:

```text
# Default owners for everything
*                @my-org/web-team

# Folders at the repository root
/docs/           @my-org/docs-team
/api/            @my-org/api-team

# A more specific path, listed last
/api/payments/   @my-org/security-team
```

A pull request changes `api/payments/charge.js` and `docs/setup.md`:

- `charge.js` matches `*`, `/api/` and `/api/payments/`. The last match wins, so `@my-org/security-team` owns it.
- `setup.md` matches `*` and `/docs/`, so `@my-org/docs-team` owns it.

GitHub requests both teams. With **Require review from Code Owners** on, the pull request needs an approval from a security team member and one from a docs team member. If the `/api/payments/` line were above the `/api/` line, the API team would own `charge.js` instead.

## Try it

You need a free GitHub account. In a personal repository, owners can only be users, so you will use your own username. GitHub does not request a review from the pull request author, and you cannot approve your own pull request. So you will see the requirement hold the merge.

1. Create a new public repository named `codeowners-demo` and tick **Add a README file**.
2. Select **Add file > Create new file**. Name it `.github/CODEOWNERS` and add the line `*.md @your-username`, using your real username. Commit directly to `main`.
3. Open the file on github.com and check that no error is shown.
4. Go to **Settings > Rules > Rulesets > New ruleset > New branch ruleset**. Ruleset name: `protect-main`. Enforcement status: **Active**. Under **Target branches**, select **Add target > Include default branch**.
5. Tick **Require a pull request before merging**, then **Require review from Code Owners** and **Dismiss stale pull request approvals when new commits are pushed**. Select **Create**.
6. Edit `README.md` in the browser. When you commit, choose **Create a new branch for this commit and start a pull request**, then open the pull request.
7. Read the merge box. It reports that a review is required, so the pull request cannot be merged yet.
8. Clean up: close the pull request, then go to **Settings > General**, scroll to **Danger Zone** and select **Delete this repository**.

## Common mistakes

- Adding the file on a feature branch and expecting it to apply. It must be on the base branch.
- Listing a broad rule below a specific one, so the broad rule wins.
- Naming a user or team without write access. GitHub ignores that owner.
- Expecting `CODEOWNERS` alone to block merges. You also need **Require review from Code Owners** in a ruleset or branch protection rule.
- Using `!` to exclude paths. Negation does not work in `CODEOWNERS`.

## Key terms

- **Code owner**: a user or team listed in `CODEOWNERS` as responsible for matching paths.
- **Base branch**: the branch a pull request will merge into.
- **Last match wins**: when several patterns match a file, the lowest matching line decides the owner.
- **Stale approval**: an approval given before newer commits were pushed.
- **Ruleset**: a named set of rules that GitHub enforces on branches or tags.
