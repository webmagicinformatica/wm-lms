# Submodules, subtrees and monorepos

Your team keeps a set of shared styles in its own repository, `shared-styles`. Your website, `my-site`, needs those files too. You could copy them across by hand. But after a few weeks the two copies no longer match, and nobody knows which version the site uses.

Git offers three cleaner answers: submodules, subtrees and a single monorepo. Each one answers the same question in a different way: which version of the shared code is my project using?

## Three ways to combine code

- **Submodule**: your repository stores a pointer to one exact commit in another repository. The other repository stays separate.
- **Subtree**: the other repository's files are copied into a folder of your repository. They become part of your own history.
- **Monorepo**: all the projects live in one repository, so there is nothing to combine.

Which one fits depends mostly on how often the shared code changes, and who changes it.

## How a submodule works

When you add a submodule, Git does two things:

1. It writes a file called `.gitmodules` at the top of your repository. It records the folder path and the URL of the other repository.
2. In the folder itself, it stores a special entry called a **gitlink**. A gitlink holds one commit hash. It holds no branch name and no files.

This pins the shared code to an exact commit. New commits in `shared-styles` change nothing in `my-site` until you deliberately update the pointer and commit.

The submodule folder is a full repository of its own. After an update it is on a detached HEAD, so switch to a branch there before you edit the shared code.

### Add, clone and update

```bash
# Add a submodule (stages .gitmodules and the gitlink together)
git submodule add https://github.com/my-org/shared-styles.git vendor/shared-styles
git commit -m "Add shared-styles submodule"

# Clone a project and its submodules in one step
git clone --recurse-submodules https://github.com/my-org/my-site.git

# Already cloned without the flag? Fill in the submodule folders
git submodule update --init --recursive

# Move the pointer to the latest commit of the submodule's branch
git submodule update --remote vendor/shared-styles
git add vendor/shared-styles
git commit -m "Update shared-styles"
```

After `git submodule add`, the `.gitmodules` file looks like this:

```ini
[submodule "vendor/shared-styles"]
	path = vendor/shared-styles
	url = https://github.com/my-org/shared-styles.git
```

A plain `git clone` without `--recurse-submodules` leaves `vendor/shared-styles` empty, because Git does not fetch submodules unless you ask. This surprises many people the first time.

## Subtrees: copy the code in

A subtree takes the opposite approach. `git subtree add` copies another repository's files into a folder. With `--squash`, that repository's history arrives as one commit.

```bash
git subtree add --prefix=vendor/shared-styles \
  https://github.com/my-org/shared-styles.git main --squash

# Later: take in new upstream commits
git subtree pull --prefix=vendor/shared-styles \
  https://github.com/my-org/shared-styles.git main --squash
```

The files are part of your history, so anyone who clones your project gets them straight away. There is no extra command and no empty folder, and teammates don't need to know a subtree exists.

`git subtree push` can send your own fixes back to the other repository, but that is more manual than with a submodule. Subtree commands need a clean working tree. `git subtree` ships with most Git installs; if yours reports that it is missing, check your system's Git packages and the official Git documentation.

## When one monorepo is simpler

Sometimes the best answer is to stop splitting. If the same small team changes the site and the shared styles together, one repository is often simpler:

- A change that touches several projects lands in **one commit and one pull request**, so nothing gets out of step.
- There is one place to run CI and review code.
- Path filters in your workflows run only the checks a folder needs, and CODEOWNERS sends each folder to its own reviewers.
- As the repository grows, sparse checkout and partial clones keep everyday work fast.

The main limit: access is set per repository. Code that needs different permissions belongs in its own repository.

## Submodule, subtree or monorepo?

| | Submodule | Subtree | Monorepo |
|---|---|---|---|
| What your repo stores | A pointer to one commit | A copy of the files | All the code |
| Plain `git clone` | Empty folder; needs `--recurse-submodules` | Just works | Just works |
| Sending fixes back | Easy: it is a full repository | More manual (`subtree push`) | Nothing to send |
| Good fit | Separately versioned code that several projects pin | Code you take in and rarely change | One team changing everything together |

## Try it

Practise with local folders in a Codespace or any terminal. The `-c protocol.file.allow=always` option is needed only because these are local folders: recent Git versions block local paths for submodules by default. With a GitHub URL you leave it out.

1. Create the shared repository:
   ```bash
   mkdir -p /tmp/sub-demo && cd /tmp/sub-demo
   git init -b main shared-styles
   cd shared-styles
   echo "body { margin: 0; }" > styles.css
   git add styles.css && git commit -m "Add base styles"
   cd ..
   ```
2. Create the project and add the submodule:
   ```bash
   git init -b main site && cd site
   echo "<h1>Hello</h1>" > index.html
   git add index.html && git commit -m "Add home page"
   git -c protocol.file.allow=always submodule add /tmp/sub-demo/shared-styles vendor/shared-styles
   git commit -m "Add shared-styles submodule"
   cat .gitmodules
   git ls-tree HEAD vendor/
   ```
   `ls-tree` prints one line with mode `160000`, type `commit` and a hash: that line is the gitlink.
3. Add a commit to the shared repository, then move the pointer:
   ```bash
   cd /tmp/sub-demo/shared-styles
   echo "h1 { color: navy; }" >> styles.css
   git commit -am "Style headings"
   cd /tmp/sub-demo/site
   git -c protocol.file.allow=always submodule update --remote vendor/shared-styles
   git status
   git add vendor/shared-styles
   git commit -m "Update shared-styles"
   ```
   Before the `git add`, `git status` reports `vendor/shared-styles` as modified with new commits.
4. Clone with and without the flag and compare:
   ```bash
   cd /tmp/sub-demo
   git clone site plain-copy
   ls plain-copy/vendor/shared-styles
   git -c protocol.file.allow=always clone --recurse-submodules site full-copy
   ls full-copy/vendor/shared-styles
   ```
   The first `ls` prints nothing; the second lists `styles.css`.
5. Clean up: run `rm -rf /tmp/sub-demo`.

## Common mistakes

- Cloning without `--recurse-submodules` and wondering why a folder is empty. Run `git submodule update --init --recursive`.
- Running `git pull` in the parent, then `git add .` without updating the submodule. The submodule folder is still on the old commit, so you commit the old pointer back. Run `git submodule update` after pulling, or set `git config --global submodule.recurse true` so commands such as pull and switch update submodules for you.
- Expecting a submodule to follow a branch by itself. It stays on its pinned commit until you update it and commit.
- Editing inside a submodule on a detached HEAD and losing track of the commits. Switch to a branch first.
- Choosing submodules for code that one team always changes together. A monorepo is usually simpler.

## Key terms

- **Submodule**: a repository inside another, recorded as a pointer to one commit.
- **Gitlink**: the tree entry that stores a submodule's commit hash.
- **`.gitmodules`**: the file that records each submodule's path and URL.
- **Subtree**: another repository's files copied into a folder of your repository.
- **Monorepo**: one repository that holds several projects.
- **`--recurse-submodules`**: the clone option that also fetches and checks out submodules.
