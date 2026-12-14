# Branch protection rules and rulesets

A teammate pushes a quick fix straight to `main` late in the evening. Nobody reviewed it, no tests ran, and the next morning the site is broken. Branch protection stops this from happening. It turns your team's habits, such as "always open a pull request", into rules that GitHub enforces for everyone.

## What it is and why it matters

Your `main` branch is usually the code you ship, or the code you deploy next. Most teams agree that changes should be reviewed and tested first, but an agreement is only a habit. A protection rule makes it a guarantee. With the right rules, every change reaches `main` through a pull request that someone reviewed and that passed its checks.

GitHub gives you two ways to do this:

- **Classic branch protection rules**: the older way, one rule per branch name pattern.
- **Rulesets**: the newer way, with layering, enforcement statuses and bypass lists. Rulesets can protect branches and tags.

Both live under your repository's **Settings**. Prefer rulesets for new work.

## The rules you will use most

| Rule | What it does |
|---|---|
| Require a pull request before merging | Nobody can push to the branch directly. You set how many approvals a pull request needs. |
| Require status checks to pass | Named checks, such as a test job in your CI pipeline, must pass before the merge button works. |
| Require linear history | Only squash or rebase merges are allowed, so the branch has no merge commits. |
| Require signed commits | Only commits with a verified signature are accepted. |
| Block force pushes | Nobody can rewrite the branch's history. |
| Restrict deletions | Nobody can delete the branch. |

A status check usually needs to have run at least once in the repository before you can pick its name in the list.

## Rulesets vs classic branch protection

| | Classic rules | Rulesets |
|---|---|---|
| How many apply | One rule per branch pattern | Many rulesets can apply at once |
| When they overlap | The most specific pattern wins | Rules layer; the most restrictive setting wins |
| Exceptions | Limited bypass options | A named bypass list of roles, teams or apps |
| What they protect | Branches | Branches and tags |

**Layering** means that if two active rulesets target `main`, and one requires one approval while the other requires two, a pull request needs two. Rulesets also work alongside any classic rules you already have, and the same "strictest wins" idea applies.

**Bypass list.** Each ruleset can name the roles, teams or apps that may skip it, either **always** or **for pull requests only**. "For pull requests only" means they can merge a pull request that does not meet the rules, but they still cannot push directly.

**Enforcement status.** Every ruleset has one of three statuses:

- **Active**: the rules are enforced.
- **Evaluate**: violations are recorded in **Rule insights**, but nothing is blocked. Use it to test a ruleset before you enforce it. It is only available on some plans, so check the current documentation.
- **Disabled**: the ruleset is kept but switched off.

## Tag rulesets and org-level rulesets

A **tag ruleset** protects tags in the same way, for example to stop anyone deleting or moving release tags such as `v1.0.0`. Organizations can also create **org-level rulesets** that cover many repositories at once. Which ruleset features you get, including org-level rulesets, depends on your plan, so check the current GitHub documentation.

## Worked example: a ruleset for main

1. In the repository, open **Settings > Rules > Rulesets**.
2. Select **New ruleset > New branch ruleset**.
3. **Ruleset Name**: `protect-main`. **Enforcement status**: Active.
4. Under **Target branches**, select **Add target > Include default branch**. The ruleset follows the default branch, even if it is renamed later.
5. Under **Rules**, tick:
   - **Require a pull request before merging**, with **Required approvals** set to 1
   - **Require status checks to pass**, then add your CI check by name
   - **Require linear history**
   - Keep **Restrict deletions** and **Block force pushes** ticked (they are usually ticked by default; check them)
6. Select **Create**.

If you work alone, remember that you cannot approve your own pull request. Add yourself to the bypass list with **For pull requests only**, or set required approvals to 0, so you can still merge.

## What a blocked push looks like

Someone tries to push straight to `main`:

```bash
git push origin main
```

GitHub rejects it. The output is trimmed here to the key lines:

```text
remote: error: GH013: Repository rule violations found for refs/heads/main.
remote: - Changes must be made through a pull request.

error: failed to push some refs to 'https://github.com/my-org/octo-app.git'
```

The remote lines name the rule that failed. Git then reports that the push failed, and nothing reached `main`. The fix is to push a branch and open a pull request. In the GitHub web editor you will not see this error: GitHub offers to commit to a new branch and start a pull request instead.

## Try it

1. Create a test repository: **New repository**, Name: `ruleset-test`, tick **Add a README file**, then **Create repository**.
2. Open **Settings > Rules > Rulesets > New ruleset > New branch ruleset**. Name: `protect-main`. Enforcement status: Active. **Add target > Include default branch**.
3. Tick **Require a pull request before merging** and set **Required approvals** to 0. Keep **Restrict deletions** and **Block force pushes** ticked. Select **Create**.
4. On the repository page, select **Code > Codespaces > Create codespace on main**. In its terminal, run:

```bash
echo "test line" >> README.md
git commit -am "Test a direct push"
git push origin main
```

You should see the push rejected with a message about repository rule violations and a pull request being required.

5. Push the same commit on a branch instead:

```bash
git switch -c test-branch
git push -u origin test-branch
```

The push succeeds, and GitHub prints a link to open a pull request.

6. Clean up: stop and delete the Codespace at github.com/codespaces, then delete the repository from **Settings > General > Danger Zone > Delete this repository**.

## Common mistakes

- Requiring approvals on a solo repository with no bypass, then being unable to merge anything.
- Adding someone to the bypass list with **Always** when **For pull requests only** was enough.
- Typing a status check name that has never run, so it never reports and the merge stays blocked.
- Forgetting that rulesets layer: a stricter second ruleset silently raises the requirement.
- Turning on a new ruleset as Active without testing, when Evaluate was available on your plan.

## Key terms

- **Branch protection rule**: the classic way to apply rules to branches matching a name pattern.
- **Ruleset**: a named set of rules that targets branches or tags, with an enforcement status and a bypass list.
- **Enforcement status**: Active, Evaluate or Disabled.
- **Bypass list**: the roles, teams or apps allowed to skip a ruleset.
- **Status check**: a named result, usually from CI, reported on a commit or pull request.
- **Linear history**: a branch history with no merge commits.
- **Force push**: a push that overwrites the remote branch's history.
