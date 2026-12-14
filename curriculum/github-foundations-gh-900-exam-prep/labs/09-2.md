# Lab: Protect main with a branch ruleset

**Goal**

You add a tiny Python file for a later code scanning lab, then protect `main` in `gh900-portfolio` with an active branch ruleset: no deletion, no force pushes, and every change through a pull request. Finally you try to commit straight to `main` and see GitHub send you to a pull request instead.

**Where and cost**

- **Environment:** the GitHub web UI. Optional fallbacks use `gh` and `git` on your own computer.
- **Time:** about 10 minutes.
- **Cost:** free on a **public** repository. Rulesets on **private** repositories need a paid plan, so keep `gh900-portfolio` public.

**Before you start**

Continue from **Lab: Check 2FA and set up a small organization**. You need the **public** repository `gh900-portfolio` with a README. If you don't have it: **+** > **New repository**, `gh900-portfolio`, **Public**, **Add README** on, **Create repository**.

## Add code for scanning first

CodeQL, which you turn on in a later lab, needs code in a language it supports. `gh900-portfolio` may contain only Markdown, so add a small Python file now, while you can still commit straight to `main`.

1. Open `gh900-portfolio` > **Code** > **Add file** > **Create new file**. Name it `hello.py` and paste:

```python
"""A tiny script so CodeQL has code to analyse."""


def greet(name: str) -> str:
    return f"Hello, {name}"


if __name__ == "__main__":
    print(greet("GH-900"))
```

2. Click **Commit changes...**, select **Commit directly to the `main` branch**, enter `Add hello.py for code scanning`, and click **Commit changes**.

## Create the ruleset

3. Click **Settings**, then **Rules** > **Rulesets** under **Code and automation**. Click **New ruleset** > **New branch ruleset**.
4. Fill in:
   - **Ruleset Name:** `protect-main`
   - **Enforcement status:** **Active**. The default is **Disabled**, which does nothing.
   - **Bypass list:** leave empty. If you added yourself, you could skip the rules, and the lab would prove nothing.
5. Under **Target branches**, click **Add target** > **Include default branch**.
6. Under **Branch rules**, check **Restrict deletions**, **Block force pushes** and **Require a pull request before merging** (some may already be checked). Set **Required approvals** to `0`: you cannot approve your own pull request, so 0 lets you merge alone. Leave the other pull request options unchecked.
7. Click **Create**. `protect-main` appears in the **Rulesets** list as **Active**.

<details>
<summary>CLI fallback (optional)</summary>

```bash
OWNER=$(gh api user --jq .login)
gh api --method POST "repos/$OWNER/gh900-portfolio/rulesets" --input - <<'EOF'
{
  "name": "protect-main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false } }
  ]
}
EOF
```

It prints the ruleset as JSON with an `id` and `"enforcement": "active"`. `non_fast_forward` is the API name for **Block force pushes**.

</details>

## Try to commit straight to main

8. On the **Code** tab, open `README.md` and click the pencil icon (**Edit this file**). Add a line such as `Protected by a ruleset.`
9. Click **Commit changes...**. The option to commit directly to `main` is unavailable, and GitHub notes that the branch is protected by a rule. The only option is a new branch and pull request.
10. Click **Cancel**, then **Cancel changes**, and discard the edit.

**Optional: from the command line**, in a clone of `gh900-portfolio`:

```bash
git switch main
git pull
echo "Direct push test" >> README.md
git commit -am "Test direct push to main"
git push origin main
```

The push is rejected with `GH013: Repository rule violations found for refs/heads/main` and a line saying changes must be made through a pull request. Undo the local commit with `git reset --hard origin/main`.

**Check your work**

- **Settings** > **Rules** > **Rulesets** shows `protect-main` as **Active**.
- In the web editor, **Commit changes...** on `main` offers only a new branch and pull request.

**Clean up**

Keep the ruleset and `hello.py`: the next labs use them, and from now on you change `main` through pull requests. If you used the command-line test, run `git status` in your clone; it should report nothing to commit.
