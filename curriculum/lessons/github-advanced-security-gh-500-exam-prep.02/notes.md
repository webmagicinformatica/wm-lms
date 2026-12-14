# Exam drill: reading CodeQL workflows, config files and queries

Many GH-500 questions show you a short snippet and ask what will happen. It might be a workflow, a CodeQL config file or a small query. The options all sound reasonable, and you have about a minute. This drill gives you a reading order and five snippets that contain the traps the exam likes most. For each snippet, decide on your answer before you read the explanation.

## A reading order that works

Read every snippet in the same order. Each step rules out some options.

1. **Triggers.** When does the workflow run at all? Look for `push`, `pull_request` and `schedule`.
2. **Permissions.** Can the job upload results? Look for `security-events: write`.
3. **Languages and build mode.** Compiled and interpreted languages behave differently. Look at `languages` and `build-mode` (`none`, `autobuild` or `manual`).
4. **Config.** Which query suites run, which paths are included or ignored, and which extra queries or packs are added.
5. **What the file can't show.** Some answers depend on repository settings, such as whether default setup is still on.

## Snippet one: the permissions block

```yaml
name: "CodeQL"

on:
  push:
    branches: [ "main" ]
  pull_request:
    branches: [ "main" ]

jobs:
  analyze:
    name: Analyze (python)
    runs-on: ubuntu-latest
    permissions:
      contents: read
      actions: read
    steps:
      - name: Checkout
        uses: actions/checkout@v5
      - name: Initialize CodeQL
        uses: github/codeql-action/init@v4
        with:
          languages: python
          build-mode: none
      - name: Perform CodeQL Analysis
        uses: github/codeql-action/analyze@v4
        with:
          category: "/language:python"
```

**Question:** what happens on a push to `main`?

**Answer:** the analysis runs, but the upload at the end of the analyze step fails with a permissions error. No new alerts reach the Security tab. The job is missing `security-events: write`. Once a job sets a `permissions` block, every permission it leaves out gets no access, so you must list `security-events: write` yourself. Check the generated workflow for the current major versions of the actions.

## Snippet two: a query suite name

```yaml
name: "API config"
queries:
  - uses: security_extended
```

**Question:** the team wants more security queries than the default suite. What happens on the next run?

**Answer:** the run fails early, in the `init` step, because CodeQL can't find a suite with that name. The underscore is the problem. The built-in suite names use hyphens:

```yaml
name: "API config"
queries:
  - uses: security-extended
```

The other built-in option is `security-and-quality`. If you name no suite at all, you get the default suite.

## Snippet three: paths-ignore with a compiled language

The workflow's init step:

```yaml
- uses: github/codeql-action/init@v4
  with:
    languages: java-kotlin
    build-mode: autobuild
    config-file: ./.github/codeql/codeql-config.yml
```

The config file:

```yaml
name: "Java config"
paths-ignore:
  - "legacy/**"
```

**Question:** will this stop alerts from the `legacy/` folder?

**Answer:** no. For compiled languages analysed with a build, CodeQL analyses the code the build compiles, and `paths-ignore` does not remove it. To leave legacy code out, change the build so it isn't compiled. For interpreted languages such as Python and JavaScript, `paths-ignore` works as you'd expect. For how other build modes treat paths, check the current CodeQL documentation.

Don't confuse this with `paths-ignore` under a `push` trigger. That one only decides whether the workflow runs at all; it doesn't change what CodeQL analyses.

## Snippet four: default setup still on

This one is a situation, not a file. Default setup is on, and a developer commits a new, valid `codeql.yml` advanced workflow with the right permissions to the default branch.

**Question:** what happens to its results?

**Answer:** the run fails and its results are not processed. The error explains that analyses from advanced configurations can't be processed while default setup is enabled. The fix is in the repository settings, not the file: switch CodeQL to advanced setup in the code security settings, which turns default setup off.

## Snippet five: a custom query

```ql
/**
 * @name Hard-coded admin flag
 * @description Finds code that sets is_admin to True directly.
 * @kind problem
 * @id py/hardcoded-admin-flag
 * @problem.severity warning
 */

import python

from Assign a, Name n
where n = a.getATarget() and n.getId() = "is_admin"
  and a.getValue() instanceof True
select a, "Admin flag is hard-coded to True."
```

**Question:** what will code scanning show?

**Answer:** one alert for each assignment where the target is a name called `is_admin` and the value is `True`, at the assignment's location, with the message from the `select` clause. Because `@kind` is `problem`, not `path-problem`, there is no data-flow path to step through. With no `@security-severity` in the metadata, the alert gets no security severity rating.

## The traps at a glance

| Trap | What you see | Fix |
|---|---|---|
| No `security-events: write` | Analysis runs, upload fails | Add it to the job's `permissions` |
| Wrong suite name | `init` step fails | Use `security-extended` or `security-and-quality` |
| `paths-ignore` with a compiled build | Ignored folder still has alerts | Leave the folder out of the build |
| Default setup still on | Advanced results not processed | Switch to advanced setup in settings |

## Try it

Use the lab repository where you already switched CodeQL to advanced setup.

1. Open `.github/workflows/codeql.yml` and select the pencil icon to edit it.
2. Delete the line `security-events: write` from the job's `permissions` block.
3. Select **Commit changes...**, choose **Create a new branch**, name it `drill-permissions`, and select **Propose changes**, then **Create pull request**.
4. Open the **Checks** tab of the pull request, open the CodeQL run and expand the analyze step. You should see the analysis finish and the upload fail with a permissions error.
5. On the same branch, put the line back and change the suite in your config file (or the `queries` input) to `security_extended`. Commit and watch the `init` step fail.
6. Clean up: close the pull request without merging and delete the `drill-permissions` branch.

## Exam tips

- If a workflow sets `permissions` and an upload fails, look for a missing `security-events: write` first.
- Suite names use hyphens: `security-extended` and `security-and-quality`. Naming no suite gives you the default suite.
- `paths-ignore` in a config file does not shrink what a compiled build includes; the trigger's `paths-ignore` only controls when the workflow runs.
- When a valid advanced workflow produces no results, ask whether default setup is still on.
- In a query, `@kind problem` means no data-flow path; `path-problem` shows the steps.

## Key terms

- **`security-events: write`**: the permission a job needs to upload code scanning results.
- **Query suite**: a named set of queries, such as `security-extended`.
- **`paths-ignore`**: config file key that excludes paths from analysis where the language allows it.
- **Build mode**: how CodeQL extracts code: `none`, `autobuild` or `manual`.
- **Default setup**: CodeQL scanning that GitHub configures for you, with no workflow file.
- **`@kind`**: query metadata that decides whether results are simple problems or data-flow paths.
