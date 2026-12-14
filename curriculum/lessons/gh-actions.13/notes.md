# YAML anchors and aliases, and editor tooling

You open a workflow with four jobs. Each one starts with the same checkout step, the same Node.js setup step and the same set of environment variables. When the Node.js version changes, you have to edit four places. If you miss one, your jobs quietly test different things.

YAML is the format that workflow files are written in. It has a built-in way to write a block once and reuse it: **anchors** and **aliases**. Below you'll see how they work, how to read a workflow that uses them, and which editor tools catch mistakes before you push.

## What anchors and aliases are

- An **anchor** gives a YAML node a name. A node can be a mapping, a list or a single value. You write `&` followed by the name, for example `&shared-env`.
- An **alias** refers back to an anchor. You write `*` followed by the same name, for example `*shared-env`. When the file is parsed, the alias is replaced with a full copy of the anchored node.
- A **merge key**, written `<<`, copies the keys of an anchored mapping into another mapping and lets you override some of them.

These are standard YAML features, not GitHub-specific syntax. GitHub's workflow syntax documentation describes support for anchors and aliases in workflow files.

## The rules that matter

- **Anchor first.** The anchor must appear earlier in the file than any alias that uses it. An alias to a name that is not defined yet makes the workflow file invalid.
- **Exact names.** Names are case sensitive, so `*shared-env` and `*Shared-env` are different.
- **One file only.** Anchors do not reach across files or repositories.
- **Copied at parse time.** The copy is made before GitHub reads the jobs and steps. Expressions such as `${{ matrix.node }}` inside an anchored block are copied as text. Each job then evaluates them in its own context.
- **An exact copy.** An alias can't change one value inside the block it copies.
- **Still valid where it lands.** If you anchor a whole list of steps and use the alias as one step item, you get a list inside a list, which is not a valid step. Anchor individual steps instead.

A small example with environment variables:

```yaml
jobs:
  lint:
    runs-on: ubuntu-latest
    env: &shared-env
      APP_ENV: test
      LOG_LEVEL: info
    steps:
      - run: echo "Lint in $APP_ENV"
  test:
    runs-on: ubuntu-latest
    env: *shared-env
    steps:
      - run: echo "Test in $APP_ENV"
```

The `test` job ends up with the same two variables as `lint`.

## Worked example: one setup step, two jobs

This fragment is for a Node.js project with `lint` and `test` scripts in its `package.json`:

```yaml
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - &setup-node
        name: Set up Node.js
        uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm run lint

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - *setup-node
      - run: npm test
```

The anchor sits on the list item, so it names the whole step: its `name`, `uses` and `with`. In the `test` job, `*setup-node` stands in for that step. The Node.js version now lives in one place.

## Reading a workflow that uses aliases

To read a file like this, expand it in your head. Replace each alias with the block its anchor names, keeping the indentation of the place where the alias sits. Expanded, the `test` job above is:

```yaml
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Set up Node.js
        uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm test
```

If you have the `yq` command line tool (the Go version) installed, it can expand a file for you. The `explode` operator replaces every alias with its content:

```bash
yq 'explode(.)' .github/workflows/ci.yml
```

The output is the same workflow with no `&` or `*` left in it.

## Merge keys: a copy with changes

Sometimes you want a copy with one value changed. The merge key does that. This is generic YAML of the kind you often see in Docker Compose files:

```yaml
defaults: &defaults
  runs-on: ubuntu-latest
  timeout-minutes: 10

build:
  <<: *defaults
  timeout-minutes: 20
```

`build` gets every key from `defaults`, but keys written locally win. So `build` has `runs-on: ubuntu-latest` and `timeout-minutes: 20`.

Support for merge keys in workflow files has been more limited than support for plain anchors and aliases. Check the current workflow syntax documentation before you use `<<` in a workflow. If the parser does not accept it, the run fails with an invalid workflow file error.

## Anchors compared with other kinds of reuse

| Technique | Scope | Good for |
|---|---|---|
| Anchors and aliases | One file | Repeated steps, `env` blocks or settings inside one workflow |
| Reusable workflows | Across files and repositories | Whole jobs shared by many workflows |
| Composite actions | Across files and repositories | A group of steps packaged as one action |

Anchors tidy up a single file. When many repositories need the same logic, look at reusable workflows and composite actions.

## Editor tooling

A single wrong indent can still break a workflow. An editor that understands workflow files catches problems before you commit.

In VS Code, install the **GitHub Actions** extension published by GitHub (open the Extensions view and search for "GitHub Actions"), then sign in with your GitHub account. It gives you:

- **Schema completion**: suggestions for keys, events and context names as you type.
- **Validation**: unknown keys, missing required keys and values of the wrong type are underlined.
- **Run view**: a panel listing the repository's workflows and runs, where you can open a run's logs without leaving the editor.

If you edit in the browser, the GitHub web editor gives similar schema help for files under `.github/workflows/`.

## Try it

1. In a repository you own, choose **Add file > Create new file** and name it `.github/workflows/anchors-demo.yml`.
2. Paste this workflow and commit it to the default branch:

```yaml
name: Anchors demo

on:
  workflow_dispatch:

jobs:
  lint:
    runs-on: ubuntu-latest
    env: &shared-env
      APP_ENV: test
      LOG_LEVEL: info
    steps:
      - &setup-node
        name: Set up Node.js
        uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: node --version
      - run: echo "Lint with LOG_LEVEL=$LOG_LEVEL"

  test:
    runs-on: ubuntu-latest
    env: *shared-env
    steps:
      - *setup-node
      - run: node --version
      - run: echo "Test in $APP_ENV"
```

3. Open **Actions > Anchors demo > Run workflow**, then select **Run workflow**.
4. Open each job. Both show a **Set up Node.js** step, `node --version` prints a version 22 release, and the echo lines show the shared variables.
5. Edit the file, change `*shared-env` to `*Shared-env` and commit. GitHub reports that the workflow file is invalid. Change it back.
6. Clean up: delete `.github/workflows/anchors-demo.yml` and commit.

## Exam tips

- `&name` defines an anchor and `*name` inserts a copy. The anchor must come earlier in the same file.
- Expect questions that show a workflow with aliases and ask what a job ends up with. Expand each alias before you answer.
- An alias is an exact copy. Overriding one value needs a merge key, and workflow support for `<<` should be checked in the documentation.
- Anchors don't share anything across files. For that, use reusable workflows or composite actions.
- The VS Code GitHub Actions extension provides schema completion, validation and a view of runs and logs.

## Key terms

- **Anchor**: a name attached to a YAML node with `&`.
- **Alias**: a reference to an anchor with `*`, replaced by a copy of the node at parse time.
- **Merge key**: `<<`, which merges an anchored mapping's keys into another mapping, with local keys taking priority.
- **Expanding**: replacing every alias with its anchored content to see the workflow GitHub actually runs.
- **Schema completion**: editor suggestions based on the published structure of workflow files.
