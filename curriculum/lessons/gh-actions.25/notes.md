# Using Marketplace actions safely: verified creators, versions, SHA pinning

You need a workflow to upload a build file to cloud storage. You search the GitHub Marketplace, find an action that looks popular, and add one line: `uses: some-org/upload-action@v2`. That line downloads someone else's code and runs it inside your job. This lesson shows you how to decide whether to trust an action, and how to pin it so the code you checked is the code that runs.

## Why a `uses:` line is a trust decision

When a step says `uses:`, the runner downloads the action's repository at the version you name and runs it in your job. That code can:

- read the files you checked out
- call the GitHub API with the job's `GITHUB_TOKEN`
- see any secret you pass to it as an input or environment variable

So adding an action is like adding a library to your application. Three habits keep you safe: **check who made it**, **read what it does**, and **pin exactly which code runs**.

## Check who made it: the verified creator badge

In the Marketplace, some actions show a **verified creator** badge. It means GitHub has verified the identity of the organization that publishes the action.

The badge is about *who* published the action. It does not mean GitHub reviewed the code. A verified action can still have bugs, and an unverified one can be perfectly fine. Treat the badge as one signal, then look inside.

## Read what it does: `action.yml` and the source

Every action has a metadata file, `action.yml` (or `action.yaml`), at the root of its repository. Read it before you adopt the action.

| What to check | What it tells you |
|---|---|
| `inputs` | What you must pass in, and whether it asks for a token or secret |
| `outputs` | What the action gives back to later steps |
| `runs.using` | The type: a JavaScript runtime such as `node20` or `node24`, `docker`, or `composite` |
| `runs.main` or `runs.image` | The file or container image that actually runs |

Then skim the source. Look for:

- scripts downloaded at run time (for example with `curl`)
- a Docker image referenced by a moving tag such as `latest`
- requests to hosts you don't recognise

Pinning the action does not freeze these. If the action fetches something at run time, that part can still change.

## Choose how to pin: branch, tag or commit SHA

The part after `@` decides which code runs.

| Reference | Example | Can it change? |
|---|---|---|
| Branch | `@main` | Yes, with every commit |
| Major tag | `@v4` | Yes, the owner can move it |
| Full commit SHA | `@` plus 40 hex characters | No, it names one snapshot |

A tag is only a pointer. That is convenient: when the owner fixes a bug and moves `v4`, you get the fix without editing your workflow. But if the owner's account or repository is compromised, an attacker can move the tag to harmful code, and every workflow using that tag runs it next time. This has been used in real supply-chain attacks.

A **full-length commit SHA** cannot be pointed somewhere else, so it is the way to make sure the reviewed code is the code that runs. Two rules:

- Use the full SHA, not a shortened one.
- Take the SHA from the action's own repository, not from a fork.

Keep the readable version in a comment after the SHA, for example `uses: actions/checkout@<full-sha> # v4`. People can read it, and update tools use it.

## Immutable releases and immutable actions

GitHub has also been adding immutability on its own side. With **immutable releases**, a published release's tag and files cannot be changed afterwards. **Immutable actions** go further: the action is published as a package, so a version always resolves to the same code, starting with GitHub-hosted runners.

These features are still evolving, including which runners and repositories use them. Check the current GitHub documentation before you rely on them. A full commit SHA works today on every runner, so it remains the safe default.

## Keep pins current with Dependabot

The cost of SHA pinning is that fixes stop arriving on their own. **Dependabot**, GitHub's dependency update tool, fixes that. Add this file to the repository:

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
```

Dependabot scans the actions used in `.github/workflows`. On the schedule you set, it opens a pull request that moves each pin to the newer SHA and updates the version comment. You read the release notes, let your checks run, and merge.

## Worked example

You want to pin `actions/checkout` at `v4`. With the GitHub CLI signed in (`gh auth login`, or a Codespace where it already is), run:

```bash
SHA=$(gh api repos/actions/checkout/commits/v4 --jq .sha)
echo "      - uses: actions/checkout@${SHA} # v4"
```

The first command asks the REST API for the commit behind the `v4` tag and stores its SHA. The second prints a line starting with `- uses: actions/checkout@`, followed by 40 hexadecimal characters and `# v4`. Paste it over your existing `uses: actions/checkout@v4` line, keeping the indentation of your workflow.

In the web UI you can get the same SHA by opening the action's repository, choosing the tag from the branch menu, opening its latest commit and copying the full SHA.

## Try it

1. Open the GitHub Marketplace, filter by **Actions**, and search for `checkout`. Open the **Checkout** action and note whether the publisher shows the verified creator badge.
2. Open the action's repository and read `action.yml`. Find `runs.using` and `runs.main`.
3. In a test repository of your own that has a workflow using `actions/checkout@v4`, open a Codespace or a terminal with `gh` signed in, and run the two commands from the worked example.
4. Edit the workflow in the web editor, replace the `uses:` line with the printed line, commit, and confirm the run still passes.
5. Add `.github/dependabot.yml` with the YAML above and commit it. Open **Insights > Dependency graph > Dependabot** to see its check.
6. Clean up: delete `.github/dependabot.yml` if you don't want update pull requests, close any Dependabot pull requests it opened, and stop the Codespace if you used one.

## Exam tips

- If a question asks how to make sure exactly the reviewed code runs, the answer is a **full-length commit SHA**. Tags and branches can move.
- The verified creator badge confirms the **publisher's identity**, not the quality or safety of the code.
- Dependabot with the `github-actions` ecosystem updates SHA pins and their version comments through pull requests.
- Know where to look in `action.yml`: `runs.using` is `node20`, `node24`, `docker` or `composite`.
- A SHA should come from the action's own repository, not a fork.

## Key terms

- **Marketplace action**: a published action you call with `uses: owner/repo@ref`.
- **Verified creator**: a badge showing GitHub has verified the publishing organization.
- **`action.yml`**: the metadata file that defines an action's inputs, outputs and how it runs.
- **Major tag**: a movable tag such as `v4` that points at the latest release in that major version.
- **Commit SHA**: the 40-character hash that identifies one exact commit.
- **Immutable release**: a release whose tag and files cannot change after publishing.
- **Dependabot**: GitHub's tool that opens pull requests to update dependencies, including pinned actions.
