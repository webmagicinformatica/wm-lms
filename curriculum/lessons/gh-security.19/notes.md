# CodeQL configuration files, query packs and custom queries

Your CodeQL scans pass, but your project uses an in-house web framework, and you suspect some risky patterns are being missed. Or the opposite happens: a `tests` folder fills the Security tab with alerts that nobody will fix. Both problems have the same fix. You change **what CodeQL scans** and **which queries it runs**. You do this with a configuration file, query packs and, sometimes, a query of your own.

## Query suites

CodeQL groups its queries into **suites**. There are three built-in suites, and you should know them by name.

| Suite | What it runs | Trade-off |
|---|---|---|
| `default` | High-precision security queries | Few false positives. This is what code scanning runs if you change nothing. |
| `security-extended` | `default` plus more security queries, some with slightly lower precision or severity | Wider coverage, a little more noise |
| `security-and-quality` | `security-extended` plus maintainability and reliability queries | The most results |

With **default setup**, you choose between **Default** and **Extended** in the repository's code scanning settings. Default setup does not read a configuration file. For anything finer, you need **advanced setup**, which uses a workflow file that you own.

## The configuration file

A CodeQL configuration file is a short YAML file. It is usually stored at `.github/codeql/codeql-config.yml`.

```yaml
name: "Custom CodeQL config"
queries:
  - uses: security-and-quality

packs:
  - my-org/shared-python-queries

paths:
  - src
paths-ignore:
  - src/tests

query-filters:
  - exclude:
      id: py/unused-import
```

Each key does one job:

- `queries`: adds a suite, or single queries, with `uses:`. A local query or folder starts with `./`.
- `packs`: adds CodeQL packs by `scope/name`. You can add `@version` to pin a version. When a repository has several languages, you can also list packs per language.
- `paths`: limits the scan to these folders.
- `paths-ignore`: skips these folders.
- `query-filters`: removes (`exclude`) or keeps (`include`) queries that match a property, such as their `id`.
- `disable-default-queries`: by default, the queries you add run **on top of** the default suite. Set this to `true` to run only what you list.

`paths` and `paths-ignore` work for interpreted languages such as Python and JavaScript/TypeScript. For compiled languages that are built during the analysis, these keys do not limit what is extracted. You control that through the build steps instead. Check the code scanning documentation for how they behave with each build mode.

## `config-file` vs inline `config`

You connect the configuration to the workflow through the `init` step of the CodeQL action:

```yaml
      - name: Initialize CodeQL
        uses: github/codeql-action/init@v4
        with:
          languages: python
          build-mode: none
          config-file: ./.github/codeql/codeql-config.yml
```

- `config-file` takes a path to a YAML file. The file can be in the same repository or, with the right access, in another repository. This lets many repositories share one file.
- `config` takes the same YAML written inline in the workflow. It suits a small change that you want to keep next to the `init` step:

```yaml
          config: |
            queries:
              - uses: security-extended
            paths-ignore:
              - tests
```

Use the action major version that your generated workflow already uses. Check the action's README for the current version.

## CodeQL packs and model packs

A **CodeQL pack** is a folder with a `qlpack.yml` file. That file gives the pack a scope, a name, a version and its dependencies.

- A **query pack** holds queries. You publish it with the CodeQL CLI (`codeql pack publish`) to the GitHub Container registry. Other repositories then add it by name under `packs`. For a private pack, the workflow needs read access to the package.
- A **model pack** holds no queries. It describes sources, sinks and flow steps in a library that CodeQL does not already know, such as an in-house framework. The existing queries can then follow data through that library. Model packs also go under `packs`. Which languages support them changes over time, so check the CodeQL documentation.

## Reading a query

Here is a complete custom query. It flags calls to Python's `eval` function:

```ql
/**
 * @name Call to eval
 * @kind problem
 * @id py/custom-eval-call
 * @problem.severity warning
 * @security-severity 6.0
 * @tags security
 */

import python

from Call call, Name name
where call.getFunc() = name and name.getId() = "eval"
select call, "This call to eval runs a string as code."
```

**Metadata** (the comment block):

- `@kind`: `problem` means each result is one location. `path-problem` means each result shows the data-flow steps from a source to a sink.
- `@id`: a unique identifier, usually `language/name`.
- `@problem.severity`: `error`, `warning` or `recommendation`.
- `@security-severity`: a score from 0 to 10. GitHub maps it to critical, high, medium or low. It applies to queries tagged `security`.

**Body**:

- `import` loads a language library.
- `from` declares variables and their types.
- `where` sets the conditions.
- `select` returns the result and the message shown in the alert.

To run a custom query, it must sit in a pack. Here is a minimal `qlpack.yml` stored next to the query:

```yaml
name: my-org/python-custom-queries
version: 0.0.1
dependencies:
  codeql/python-all: "*"
```

## Try it

You need a repository with Python code where CodeQL **advanced setup** already runs (default setup turned off).

1. Create `.github/codeql/codeql-config.yml` with `queries: - uses: security-extended` and `paths-ignore: - tests`. Use the same layout as the configuration file example above.
2. In `.github/workflows/codeql.yml`, add `config-file: ./.github/codeql/codeql-config.yml` under `with:` in the `init` step.
3. Optional: create `queries/qlpack.yml` and `queries/eval-call.ql` from the examples above. Then add `- uses: ./queries/eval-call.ql` under `queries`.
4. Commit to the default branch and watch the run in the **Actions** tab.
5. Open **Security > Code scanning** and compare the alert count with the previous run. Open **Tool status** to see the configuration that the last run used.
6. If the run cannot resolve `codeql/python-all`, run `codeql pack install` in the `queries` folder with the CodeQL CLI. Then commit the `codeql-pack.lock.yml` file it creates.
7. Clean up: delete the files you added, remove the `config-file` line and commit.

## Exam tips

- Learn the three suite names exactly: `default`, `security-extended`, `security-and-quality`. Each one includes everything in the suite before it.
- To skip a folder, use `paths-ignore` in the configuration file. Changing the suite changes which queries run, not which files are scanned.
- `paths` and `paths-ignore` do not limit extraction for compiled languages that are built during the analysis.
- A configuration file needs advanced setup. Default setup only offers Default or Extended.
- `@kind problem` gives single-location alerts. `@kind path-problem` gives data-flow paths. `@security-severity` drives the critical, high, medium and low labels.

## Key terms

- **Query suite**: a named set of queries, such as `security-extended`.
- **Configuration file**: YAML that sets queries, packs, paths and filters for CodeQL.
- **CodeQL pack**: a folder with `qlpack.yml`. It can be shared through the GitHub Container registry.
- **Model pack**: a pack that describes a library's sources, sinks and flow steps so that existing queries can understand it.
- **Query metadata**: the comment block that sets a query's name, kind, id and severity.
