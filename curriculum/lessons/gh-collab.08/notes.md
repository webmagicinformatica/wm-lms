# Tags and GitHub Releases

A user reports a bug in the version they downloaded last month. Which commit were they running? If nobody marked it, you are left guessing from dates and commit messages. Tags solve this. A tag gives one commit a permanent, readable name such as `v1.2.0`. A GitHub Release turns that tag into a page where people can read what changed and download files.

## What a tag is

A tag is a name that points at one commit. A branch moves forward every time you commit. A tag does not move. That makes a tag the natural way to mark a version: anyone can check out `v1.2.0` later and get exactly the code that shipped.

Git has two kinds of tag. They look the same in `git tag` output, but they store different things.

| | Lightweight tag | Annotated tag |
|---|---|---|
| What it is | Just a name for a commit (a ref, a small file that holds a commit hash) | A full object in Git's database |
| Extra details | None: no tagger, date or message | Tagger name and email, date and a message; can be signed |
| How you make it | `git tag v1.2.0` | `git tag -a v1.2.0 -m "Release 1.2.0"` |
| Good for | Private bookmarks | Anything you release |

Use annotated tags for releases. The extra details tell people who made the version, when and why.

## Pushing tags

A plain `git push` does not send tags. You push them on purpose:

```bash
git push origin v1.2.0     # one tag
git push origin --tags     # every local tag
```

`--tags` sends every tag in your local repository, including old experiments you never meant to share. Pushing one tag at a time is safer.

## Semantic versioning

Most projects name versions with **semantic versioning**: three numbers, `MAJOR.MINOR.PATCH`.

- **Patch**: you only fix bugs. `1.4.2` becomes `1.4.3`.
- **Minor**: you add a feature and nothing that already works breaks. `1.4.3` becomes `1.5.0` (patch resets to zero).
- **Major**: a change breaks something users rely on. `1.5.0` becomes `2.0.0`. Users know to read the notes before upgrading.
- **Pre-release label**: a label after a hyphen, such as `2.0.0-beta.1`, marks an early version that is not final yet.

Tags usually add a `v` in front (`v2.0.0`), which is a common convention.

## From tag to GitHub Release

On GitHub, a release is built on a tag. Open the repository, select **Releases** in the right sidebar, then **Draft a new release**. On the release form you:

1. **Choose a tag**: pick an existing tag, or type a new name and GitHub creates the tag when you publish (you also pick the target branch or commit).
2. Type a **release title**.
3. Select **Generate release notes**. GitHub lists the pull requests merged and the contributors since the previous release, with a link to the full changelog. You can edit the text before publishing, and you can group the generated notes into categories with a `.github/release.yml` file (see the GitHub documentation on automatically generated release notes).
4. Attach **assets**: files such as a zip of the build or compiled programs. GitHub also adds the source code as zip and tar.gz archives by itself. For size limits on assets, check the current documentation.
5. Select **Publish release**, or **Save draft** to finish later.

The published release appears on the Releases page and in the repository sidebar, where users find and download it.

## Pre-releases and the latest release

Two checkboxes on the form matter:

- **Set as a pre-release** marks a beta or release candidate, so people know it is not ready for everyone.
- **Set as the latest release** controls which release gets the **Latest** badge, the one most people should download. A pre-release does not get this badge.

## Deleting or moving a tag, and why to avoid it

You can delete a tag (`git tag -d v1.2.0` locally, `git push origin --delete v1.2.0` on GitHub) or force it to point at another commit (`git tag -f`, then a forced push). But anyone who already fetched the old tag keeps it. One version name now means two different pieces of code, and bug reports stop making sense.

So treat a pushed tag as permanent. If a release is broken, fix it and publish the next patch version instead. A tag ruleset can block deleting or updating version tags, if your plan supports it.

## Worked example

You are releasing version 1.2.0 of `octo-app`, which adds a search page. Nothing breaks, so it is a minor release.

```bash
git switch main
git pull
git tag -a v1.2.0 -m "Release 1.2.0: add search page"
git show v1.2.0
git push origin v1.2.0
```

`git show` prints the tagger, the date and your message, followed by the commit the tag points to. After the push, `v1.2.0` appears in the tag list on GitHub. Then draft a release from that tag, generate the notes, attach `dist.zip` and publish.

If you use the GitHub CLI, one command does the release step:

```bash
gh release create v1.2.0 dist.zip --title "v1.2.0" --generate-notes
```

## Try it

Use a practice repository you own on GitHub, cloned locally or opened in a Codespace.

1. Make sure your local `main` is up to date: `git switch main` then `git pull`.
2. Create an annotated tag: `git tag -a v0.1.0 -m "First practice release"`.
3. Run `git show v0.1.0` and find the tagger, date and message.
4. Push it: `git push origin v0.1.0`. Check that it appears under the tags on GitHub.
5. On GitHub, select **Releases**, then **Draft a new release**. Choose the tag `v0.1.0`, select **Generate release notes**, tick **Set as a pre-release** and select **Publish release**.
6. Open the Releases page and look at what a user sees: the notes, the Pre-release label and the source code archives.
7. Clean up: open the release, delete it, then delete the tag with `git push origin --delete v0.1.0` and `git tag -d v0.1.0`. Deleting a release does not delete its tag, so both steps are needed.

## Common mistakes

- Running `git push` and expecting the tag to go with it. Push the tag by name.
- Using `--tags` and publishing old, half-finished tags along with the release.
- Moving or recreating a tag after others fetched it, instead of releasing a new patch version.
- Making lightweight tags for releases, so nobody can see who tagged the version or why.
- Raising the patch number for a breaking change, which tells users an upgrade is safe when it is not.

## Key terms

- **Tag**: a name that points at one commit and does not move.
- **Lightweight tag**: a tag that is only a name for a commit, with no extra details.
- **Annotated tag**: a tag stored as a full Git object with tagger, date and message.
- **Semantic versioning**: the `MAJOR.MINOR.PATCH` scheme for version numbers.
- **Release**: a GitHub page built on a tag, with notes and downloadable files.
- **Asset**: a file attached to a release.
- **Pre-release**: a release marked as not ready for everyone.
- **Latest release**: the release with the Latest badge, the one most users should download.
