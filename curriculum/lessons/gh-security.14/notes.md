# The dependency graph: manifests, lock files, submission API and SBOM export

A security advisory is published for a small logging package. Your manager asks one question: do any of our repositories use it, even indirectly? You cannot answer that by reading source code. You need an accurate list of every package each repository depends on. On GitHub, that list is the **dependency graph**.

## What the dependency graph is

The dependency graph is GitHub's record of the packages a repository uses, and the versions it uses. GitHub builds most of it by reading files that already sit in your repository, so for many projects there is nothing extra to write. It also reads your GitHub Actions workflow files, so the actions your workflows call appear as dependencies too.

The graph matters because other features read it:

- **Dependabot alerts** compare the packages in the graph with the GitHub Advisory Database.
- **Dependency review** compares the graph of a pull request's branch with the base branch.
- **SBOM export** turns the graph into a standard document you can share.

If a package is missing from the graph, none of these features can warn you about it.

On public repositories the dependency graph is on by default. On private repositories an admin turns it on in the repository's security settings, or an organization applies it with a security configuration. The name of the settings page has changed over time, so check the current GitHub Docs if you cannot find it.

## How GitHub learns your dependencies

### Manifests and lock files

Two kinds of file feed the graph:

- A **manifest** lists what you asked for, often as a version range. In npm, a caret or a tilde in `package.json` is a range.
- A **lock file** records exactly what was installed: every package, each at one exact version, including the packages your packages pull in.

A package you list yourself is a **direct dependency**. A package pulled in by one of your dependencies is a **transitive dependency**. Many vulnerable packages are transitive, so they matter just as much.

If a repository has only a manifest, GitHub may see your direct dependencies but miss many transitive ones. Commit your lock file and the graph becomes much more complete.

Some common ecosystems and their files:

| Ecosystem | Manifest | Lock file |
|---|---|---|
| npm | `package.json` | `package-lock.json` |
| pip and Poetry | `requirements.txt`, `pyproject.toml` | `poetry.lock`, `Pipfile.lock` |
| Go | `go.mod` | `go.sum` |
| Maven | `pom.xml` | none (resolved at build time) |
| GitHub Actions | workflow files in `.github/workflows/` | none |

The list of supported ecosystems and file names changes, so check the GitHub Docs page on dependency graph supported ecosystems for the current list.

### Build-time dependencies: automatic dependency submission

Some ecosystems do not keep a full lock file. With Maven and Gradle, the real list of versions is only worked out when the project builds. Reading `pom.xml` alone can miss transitive dependencies.

For these, you can turn on **automatic dependency submission** in the repository's security settings, next to the dependency graph setting. It runs a build-time job on GitHub Actions runners, like any other workflow, and sends the resolved dependencies to the graph. Because it runs on Actions, it follows your Actions settings and usage. Check the current documentation for the ecosystems it supports and for runner options.

### Other build tools: the dependency submission API

For any other build tool, use the **dependency submission API**. Your own pipeline resolves the dependencies and sends a **snapshot** to this REST endpoint:

```text
POST /repos/{owner}/{repo}/dependency-graph/snapshots
```

A snapshot describes the commit and ref it belongs to, the tool that detected the dependencies, and the resolved packages, each identified by a package URL. Ready-made actions that call this API exist for several ecosystems; check the GitHub Marketplace and the docs.

Either way, submitted packages join the ones GitHub found in your files, and Dependabot alerts can then cover them.

| | Found in files | Submitted at build time |
|---|---|---|
| Source | Manifests and lock files | What the build resolved |
| Setup | Nothing beyond the graph | An Actions job or an API call |
| Stays current | When the files change | Only while the job keeps running |

## Exporting an SBOM

A **software bill of materials (SBOM)** is a list of the components in a piece of software. You can export the dependency graph as an SBOM in the **SPDX** format, as a JSON file.

- **In the browser:** open the repository, then **Insights > Dependency graph**, and select **Export SBOM**.
- **With the REST API:** call `GET /repos/{owner}/{repo}/dependency-graph/sbom`.

## Worked example

A customer asks for an SBOM of the Node.js repository `my-org/octo-app`, which has a committed `package-lock.json`. You want it in a script, so you use the GitHub CLI and `jq`:

```bash
# Export the SBOM for one repository
gh api repos/my-org/octo-app/dependency-graph/sbom > sbom.json

# Count the packages it lists
jq '.sbom.packages | length' sbom.json
```

The first command saves the API response. The SPDX document sits under the `sbom` key. The second command prints one number: the count of packages in the document. Open the file and you will see one entry per package, each with a name, a version and a package URL that tools can match against advisories, plus details about when and how the document was created.

## The dependents view

The graph also looks the other way. On **Insights > Dependency graph**, next to the **Dependencies** tab, a **Dependents** tab lists repositories and packages that use yours. It is most useful when you publish a library from a public repository: it shows who is affected when you ship a fix or a breaking change.

## Try it

1. Open a public repository you own that has a manifest and a lock file. If you have none, fork any small public Node.js project.
2. Go to **Insights > Dependency graph > Dependencies** and browse the list. Find a package that is not in `package.json`: that is a transitive dependency.
3. Select **Export SBOM** and open the downloaded JSON file.
4. In a terminal where `gh auth login` has been run, run the two commands from the worked example with your own owner and repository name. Expect a single number.
5. Open the **Dependents** tab and read what it shows.
6. Clean up: delete the downloaded SBOM file and `sbom.json`, and delete the fork if you created one.

## Exam tips

- The graph comes from manifests and lock files. Lock files are what reveal transitive dependencies.
- Dependencies resolved at build time with Maven or Gradle: choose automatic dependency submission. Any other build tool: choose the dependency submission API.
- SBOM export uses the SPDX format, from **Insights > Dependency graph** or the REST API.
- Dependabot alerts and dependency review both depend on the dependency graph.
- The Dependents tab shows who depends on your repository, not what you depend on.

## Key terms

- **Dependency graph:** GitHub's record of a repository's packages and versions.
- **Manifest:** a file listing the dependencies you asked for, often as ranges.
- **Lock file:** a file recording the exact versions installed, including transitive ones.
- **Direct dependency:** a package you list yourself.
- **Transitive dependency:** a package brought in by one of your dependencies.
- **Dependency submission API:** a REST endpoint for sending build-time dependency snapshots.
- **SBOM:** a software bill of materials, a list of software components.
- **SPDX:** a standard format for SBOMs.
