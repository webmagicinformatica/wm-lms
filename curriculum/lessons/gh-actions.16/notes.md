# Caching dependencies the right way

Your workflow passes, but every run spends a long time on one step: installing the same dependencies it installed on the last run. Caching lets a run reuse those downloads. Done well, the install step gets much shorter. Done badly, you get stale packages, or a cache that never hits.

## What a cache is and why it matters

A **cache** is a set of files that one workflow run saves and a later run restores, so the later run doesn't have to download them again. Each cache is stored under a **key**, a string you build. A later run looks up that key to find the files.

One rule matters most: a cache can be missing at any time. It may never have been saved, or it may have been removed. Caches that go unused for a while are removed, and each repository has a total size limit. Check the current GitHub Actions documentation for the exact period and limit. Your workflow must still work without the cache. It only makes things faster.

## How a cache step works

The `actions/cache` action does two things:

1. **Restore.** Where the step appears in the job, it looks for a cache that matches your key and restores the files into the path you gave.
2. **Save.** In a post step that runs after the job's other steps, it saves the path under the key. By default this happens only when the job succeeds and there was no exact match. A cache with a given key is never overwritten.

The main inputs and output are:

| Name | Type | What it does |
|---|---|---|
| `path` | input | The files or folders to cache |
| `key` | input | The exact key to restore and to save under |
| `restore-keys` | input | Fallback prefixes, tried in order when the exact key misses |
| `cache-hit` | output | `true` only when the exact key matched |

## Building a good key with hashFiles

A good key changes exactly when your dependencies change. Your lock file (for example `package-lock.json` for npm) records the exact versions you install, so it is the right thing to base the key on.

The `hashFiles()` expression function returns one hash for the contents of all files that match a pattern. If no file matches, it returns an empty string, so check your pattern. Add the runner's operating system, because installed files can differ between Linux, Windows and macOS:

```yaml
key: ${{ runner.os }}-npm-${{ hashFiles('**/package-lock.json') }}
```

Common key mistakes:

- A **fixed key** such as `npm-cache`. It is saved once and never updated, so the cache goes stale.
- A key that includes something that **changes every run**, such as the run number. It never hits.
- Leaving out the **operating system** in a workflow that runs on several.

## restore-keys and partial hits

When you add a package, the lock file changes, the hash changes and the exact key misses. Without a fallback, the run starts from nothing. With `restore-keys`, the action tries each prefix in order and restores the newest cache whose key starts with it. This is a **partial hit**: `cache-hit` is `false`, the install step only fetches what changed, and at the end a fresh cache is saved under the new exact key.

```yaml
restore-keys: |
  ${{ runner.os }}-npm-
```

## Built-in caching in setup-node and setup-python

You often don't need a separate cache step. `actions/setup-node` has a `cache` input that accepts `npm`, `yarn` or `pnpm`. `actions/setup-python` accepts `pip`, `pipenv` or `poetry`. Both build the key from your lock file and save the package manager's download cache for you. They do not cache `node_modules` or a virtual environment.

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 22
    cache: npm
```

```yaml
- uses: actions/setup-python@v5
  with:
    python-version: '3.12'
    cache: pip
```

Use `actions/cache` directly when you need a custom path or a custom key. Check each action's README for its latest major version.

## Cache scope and security

Caches are scoped by branch:

- A run can restore caches created on **its own branch**.
- It can also restore caches from the **default branch** (for example `main`).
- A pull request run can also restore caches from its **base branch**.
- A feature branch cannot read a cache made on a different feature branch.

Anyone with read access to a repository can open a pull request that restores caches, and forks can open pull requests against the base branch. So **never put secrets, tokens or credentials in a cached path**.

## Cache vs artifact

| | Cache | Artifact |
|---|---|---|
| Purpose | Speed up later runs | Keep what a run produced |
| Lifetime | Can be removed at any time | Kept for a retention period (default 90 days) |
| Typical content | Dependencies you could download again | Builds, test reports, logs |
| Found by | Key | Name |

## Worked example

This job caches npm's download folder (`~/.npm`), not `node_modules`. `npm ci` deletes `node_modules` before it installs, but it reads packages from the download cache instead of the network.

```yaml
name: CI
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Cache npm downloads
        id: npm-cache
        uses: actions/cache@v4
        with:
          path: ~/.npm
          key: ${{ runner.os }}-npm-${{ hashFiles('**/package-lock.json') }}
          restore-keys: |
            ${{ runner.os }}-npm-
      - run: echo "Exact cache hit: ${{ steps.npm-cache.outputs.cache-hit }}"
      - run: npm ci
      - run: npm test
```

On the first run the cache misses and the post step saves it. On the next run with the same lock file it is an exact hit. Compare the duration of the `npm ci` step in the two runs: your exact times depend on the project, but the warm run should be clearly shorter.

## Try it

1. Open a repository of your own that has a Node.js project with a `package-lock.json` and a CI workflow that uses `actions/setup-node`.
2. On the **Actions** tab, open the latest run and note how long the install step took. This is your cold run.
3. Edit the workflow and add `cache: npm` under the `with:` of the `setup-node` step. Commit to your branch.
4. Open the new run. Expand the post step of `setup-node` near the end of the job; its log says the cache was saved.
5. Choose **Re-run all jobs**. In the new attempt, the `setup-node` step log says the cache was restored. Compare the install step time with your cold run.
6. In the left sidebar of the **Actions** tab, open **Caches** and find the new entry with its key.
7. Clean up: delete the cache entry from the **Caches** page (or run `gh cache delete --all` in the repository folder), and revert the workflow change if you don't want to keep it.

## Exam tips

- Know the `actions/cache` inputs `path`, `key` and `restore-keys`, and that the `cache-hit` output is `true` only on an exact key match.
- A good key combines `runner.os` with `hashFiles()` on the lock file. A fixed key goes stale; a key that changes every run never hits.
- `restore-keys` are prefixes. The newest matching cache is restored as a partial hit, and a new cache is saved under the exact key.
- A run restores caches from its own branch and the default branch; a pull request can also use its base branch.
- Cache for speed, artifact to keep output. Never cache secrets: people with read access can reach cache contents through pull requests.

## Key terms

- **Cache**: files saved by one run and restored by later runs to save time.
- **Cache key**: the string a cache is saved under and looked up by.
- **hashFiles()**: an expression function that returns one hash for the contents of matching files.
- **restore-keys**: fallback key prefixes tried when the exact key misses.
- **Partial hit**: a restore from a `restore-keys` match rather than the exact key.
- **Lock file**: a file such as `package-lock.json` that records the exact dependency versions.
- **Artifact**: a file a run uploads to keep or share, kept for a retention period.
