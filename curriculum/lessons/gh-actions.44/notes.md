# Automated releases: tags, changelogs and GitHub Releases

Your team has merged a dozen pull requests since the last version. Now someone has to pick a version number, write down what changed, build the package and put it where users can download it. When you do this by hand, it is slow, and it is easy to forget a step or a file. A release workflow does the same steps the same way every time. You start it with one action: pushing a tag.

## What a GitHub Release is

A release has four parts:

- A **tag** is a Git name that points at one commit, such as `v1.2.0`. Tags usually follow semantic versioning: major, minor and patch.
- A **release** is a GitHub page built on a tag. It has a title, release notes and downloadable files.
- **Release notes** describe what changed since the last version. GitHub can generate them for you.
- **Assets** are files attached to the release, such as a zipped build or a binary. GitHub also adds the source code as zip and tar.gz archives automatically.

Users can download assets from the release page without any access to your build system.

## How an automated release works

1. You push a version tag, for example `git tag v1.2.0` and then `git push origin v1.2.0`.
2. A workflow with a `push` trigger filtered on `tags` starts. If the trigger lists only `tags`, ordinary branch pushes do not start it.
3. The job checks out the tagged commit and builds the files you want to ship.
4. A step runs `gh release create`. This command creates the release, generates the notes and uploads the assets.

The GitHub CLI, `gh`, is preinstalled on GitHub-hosted runners. It reads a token from the `GH_TOKEN` environment variable, so you pass it the workflow's `GITHUB_TOKEN` (written `${{ github.token }}` or `${{ secrets.GITHUB_TOKEN }}`). Creating a release writes to the repository, so the job needs the `contents: write` permission.

## Key options of gh release create

| Option | What it does |
|---|---|
| `<tag>` (first argument) | The tag the release is built on |
| File paths after the tag | Uploaded as release assets |
| `--generate-notes` | GitHub writes the notes from merged pull requests |
| `--notes` or `--notes-file` | Your own notes text, or a Markdown file |
| `--title` | The release title |
| `--draft` | Creates a draft that only people with write access can see, until you publish it |
| `--prerelease` | Marks the release as a pre-release |
| `--verify-tag` | Stops if the tag does not exist on GitHub, instead of creating it |

If you give both `--notes` and `--generate-notes`, your text is placed above the generated notes. To add files to a release that already exists, use `gh release upload <tag> <files>`. Add `--clobber` to replace an asset that has the same name. Run `gh release create --help` or see the GitHub CLI manual for the full list.

## Generated release notes

Generated notes list the pull requests merged since the previous release and any new contributors. They also include a "Full Changelog" link that compares the two tags. You get the same notes when you click **Generate release notes** while you draft a release in the web interface.

You can shape the notes with a `.github/release.yml` file in the repository:

```yaml
changelog:
  exclude:
    labels:
      - ignore-for-release
  categories:
    - title: New features
      labels:
        - enhancement
    - title: Bug fixes
      labels:
        - bug
    - title: Other changes
      labels:
        - "*"
```

Pull requests with an excluded label are left out. Categories group the rest by their labels. The `"*"` entry catches anything that no earlier category matched. When your pull requests have clear labels, the notes are readable with no extra work.

## Worked example

Save this as `.github/workflows/release.yml`:

```yaml
name: Release

on:
  push:
    tags: ['v*']

permissions:
  contents: write

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: mkdir -p dist && git archive -o dist/app.tar.gz HEAD

      - run: gh release create "$TAG" dist/app.tar.gz --generate-notes
        env:
          GH_TOKEN: ${{ github.token }}
          TAG: ${{ github.ref_name }}
```

Here is what each part does:

- The trigger runs the workflow for any pushed tag that starts with `v`.
- `contents: write` lets the token create the release.
- `git archive` packs the tagged commit into `dist/app.tar.gz`. In a real project, you would replace this with your own build.
- `gh release create` creates the release for the tag, uploads the file and generates the notes.
- `github.ref_name` is the short tag name, such as `v1.2.0`. The full ref, `github.ref`, is `refs/tags/v1.2.0`. The tag goes into the script through an environment variable, not straight into the command. That is the safe habit for any value that comes from an event.

One more detail: events caused by `GITHUB_TOKEN` do not start new workflow runs, apart from `workflow_dispatch` and `repository_dispatch`. A release created this way will not trigger a second workflow that listens for `release` events. Do that work in the same workflow, or use a GitHub App token.

## Artifacts vs release assets

| Workflow artifacts | Release assets |
|---|---|
| Belong to one workflow run | Belong to a release |
| Pass files between jobs, help with debugging | Files for your users to download |
| Expire after the retention period (90 days by default) | Stay until you delete them |

## Try it

1. In a test repository you own, create `.github/workflows/release.yml` with the worked example and commit it to the default branch.
2. In a local clone or a Codespace, run `git pull`, then `git tag v0.1.0` and `git push origin v0.1.0`.
3. Open the **Actions** tab and watch the **Release** run finish.
4. On the repository home page, select **Releases**. Check that `v0.1.0` has notes and an `app.tar.gz` asset next to the two source code archives.
5. Clean up: run `gh release delete v0.1.0 --cleanup-tag --yes` to delete the release and its tag. Then delete the workflow file if you no longer need it.

## Exam tips

- A tag-triggered workflow uses `on: push: tags:` with a pattern such as `'v*'`. When only `tags` is set, branch pushes do not trigger it.
- `github.ref_name` gives the tag name (`v1.2.0`), and `github.ref` gives the full ref (`refs/tags/v1.2.0`).
- Creating a release with `GITHUB_TOKEN` needs `contents: write`. An error like "HTTP 403: Resource not accessible by integration" usually means this permission is missing.
- Events created with `GITHUB_TOKEN` do not start new workflow runs, so they will not trigger `on: release` workflows.
- `.github/release.yml` controls the categories and exclusions in generated release notes.

## Key terms

- **Tag**: a Git name for one commit, often a version such as `v1.2.0`.
- **Release**: a GitHub page built on a tag, with notes and assets.
- **Release notes**: a description of what changed; GitHub can generate them from merged pull requests.
- **Asset**: a file attached to a release for users to download.
- **`gh release create`**: the GitHub CLI command that creates a release, its notes and its assets.
- **`.github/release.yml`**: the file that configures generated release notes.
