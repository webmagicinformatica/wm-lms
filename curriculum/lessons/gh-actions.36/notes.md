# Versioning, releases and publishing to the Marketplace

You have written an action, and it works. A teammate now wants to use it, so their workflow will contain a line like `uses: my-org/hello-action@v1`. What sits behind that `@v1` decides two things. Do they get your bug fixes without editing anything? And can a change you make later break their builds?

An action is not installed from a package registry. A workflow finds it by repository and **Git ref**: a tag, a branch or a commit SHA. So the versions of your action are Git tags. The way you manage those tags is your promise to the people who use it.

## Semantic versions

Most action publishers follow **semantic versioning** (semver): `MAJOR.MINOR.PATCH`, for example `v1.4.2`.

| Change | Example | New version |
|---|---|---|
| Bug fix, nothing else changes | Fix a wrong default path | `v1.4.2` to `v1.4.3` (patch) |
| New feature, existing workflows still work | Add an optional input | `v1.4.3` to `v1.5.0` (minor) |
| Breaking change | Rename or remove an input, change an output, switch runtime | `v1.5.0` to `v2.0.0` (major) |

The rule is about your users: if any existing workflow could fail after the update, it is a major version.

## Full tags and the moving major tag

You keep two kinds of tag:

- **Full version tags** such as `v1.0.0`, `v1.0.1` and `v1.1.0`. Create one per release and never move it afterwards.
- A **major version tag** such as `v1`. Each time you publish a `v1.x.y` release, you move `v1` to that commit.

Users then choose how much change they accept:

- `@v1` gets every fix and feature in version 1, but never a breaking change.
- `@v1.1.0` stays on one release, as long as nobody moves that tag.
- `@<full commit SHA>` is the only reference that cannot move. It is the safest choice for third-party actions, and Dependabot can propose updates to it.

For a breaking change, publish `v2.0.0` and start a new `v2` tag. Leave `v1` where it is, so existing workflows keep working until their owners choose to upgrade.

## Worked example: cutting a release

From a clone of the action's repository, with the new code committed on the default branch:

```bash
git tag -a v1.0.0 -m "v1.0.0"
git push origin v1.0.0

gh release create v1.0.0 --title "v1.0.0" --generate-notes

git tag -fa v1 -m "Update v1 tag"
git push origin v1 --force
```

- The first block creates and pushes an annotated tag for the full version.
- `gh release create` makes a GitHub Release from that tag. `--generate-notes` writes **release notes** from the pull requests merged since the previous release. You can edit them on the release page. Good notes say what changed and, for a major release, how to upgrade.
- The last block moves `v1` to the same commit. `-f` replaces the tag if it exists, and `--force` lets the push overwrite the old `v1` on GitHub.

In the browser, the release step is **Releases > Draft a new release**: choose the tag and click **Generate release notes**.

## Publishing to GitHub Marketplace

The Marketplace is GitHub's public catalogue of actions. Listing is optional, because anyone can already use a public action by its repository name. The documented requirements include:

- The action is in a **public** repository.
- The repository holds a **single action**, with its metadata file (`action.yml` or `action.yaml`) in the **root** directory.
- The `name` in the metadata file is **unique** on the Marketplace.
- You accept the GitHub Marketplace Developer Agreement the first time you publish.

Give the action a clear `description` and `branding` (an icon and a colour). Then, on the release form, tick **Publish this Action to the GitHub Marketplace**, choose a primary category and publish. The form checks your metadata and flags anything missing. The rules change from time to time, so check the current "Publishing actions in GitHub Marketplace" documentation before your first listing.

## Public, private and internal distribution

| Where the action lives | Who can use it |
|---|---|
| Public repository | Any workflow on GitHub |
| Private repository | Private repositories of the same user or organization, once you allow it |
| Internal repository (enterprise) | Repositories in the same enterprise, once you allow it |
| `.github/actions/<name>` | Only that repository, with `uses: ./.github/actions/<name>` |

For private and internal repositories, open the action's repository, go to **Settings > Actions > General**, and choose who can use it in the **Access** section.

## Troubleshooting a failing action

Read the failing step's log first, then turn on **step debug logging**:

- Set a repository variable or secret named `ACTIONS_STEP_DEBUG` to `true` (**Settings > Secrets and variables > Actions**). Later runs write extra debug lines.
- Or, for one run, choose **Re-run jobs** and tick **Enable debug logging**.
- Messages written with `core.debug()` or the `::debug::` workflow command appear only in this mode.
- `ACTIONS_RUNNER_DEBUG` adds runner diagnostic logs.

Also check the basics. If the tag after `@` was never pushed, the run cannot resolve the action. If a JavaScript action's bundled file is not committed, the runner cannot find its code. A Docker container action runs only on Linux runners.

## Try it

1. Create a public repository named `hello-action` and add this `action.yml` at the root:

```yaml
name: 'Hello Greeting Test'
description: 'Prints a greeting'
inputs:
  who:
    description: 'Who to greet'
    required: false
    default: 'world'
runs:
  using: 'composite'
  steps:
    - run: echo "Hello, $WHO"
      shell: bash
      env:
        WHO: ${{ inputs.who }}
```

2. In a clone of it, run the commands from the worked example. The repository now shows tags `v1.0.0` and `v1` and one release.
3. In another repository, add `.github/workflows/try-hello.yml` (replace `my-user` with your user name):

```yaml
name: Try hello-action
on: workflow_dispatch
jobs:
  greet:
    runs-on: ubuntu-latest
    steps:
      - uses: my-user/hello-action@v1
        with:
          who: learner
```

4. Go to **Actions > Try hello-action > Run workflow**. The log prints `Hello, learner`.
5. In `hello-action`, change `Hello` to `Hi`, commit, then tag `v1.0.1`, push it, and move `v1` as before. Run the workflow again: it prints `Hi, learner` with no change to the calling file.
6. On that run, choose **Re-run jobs > Re-run all jobs**, tick **Enable debug logging**, and find the extra debug lines.
7. Clean up: delete `try-hello.yml`, then delete `hello-action` from **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- A bug fix is a patch release plus a moved major tag; a breaking change is a new major version with a new major tag.
- Marketplace listing needs a public repository, a single action with its metadata file at the root, and a unique name. You publish from the release form.
- Actions in private or internal repositories are shared through **Settings > Actions > General > Access**.
- `core.debug()` output appears only when `ACTIONS_STEP_DEBUG` is `true` or the run is re-run with debug logging.
- Tags can move; only a full commit SHA is fixed.

## Key terms

- **Semantic versioning**: `MAJOR.MINOR.PATCH`, where major means breaking.
- **Major version tag**: a tag such as `v1` that you move to each new `v1.x.y` release.
- **Release notes**: the description of a GitHub Release; can be generated from merged pull requests.
- **GitHub Marketplace**: GitHub's public catalogue of actions.
- **Step debug logging**: extra log lines turned on by `ACTIONS_STEP_DEBUG` or a debug re-run.
