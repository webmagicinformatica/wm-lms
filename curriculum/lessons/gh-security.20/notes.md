# The CodeQL CLI and troubleshooting CodeQL analysis

Your company builds its software on Jenkins, not GitHub Actions. The security team still wants CodeQL results in the GitHub Security tab. Or your nightly code scanning run has failed with a message you have never seen before. Both situations need the same two skills. You need to run CodeQL yourself with its command line tool, and you need to read what a failed analysis is telling you.

## What the CodeQL CLI is

The CodeQL CLI (command line interface) is the same analysis engine that the CodeQL action runs inside GitHub Actions. You usually download it as the **CodeQL bundle** from the `github/codeql-action` releases on GitHub. The bundle contains the CLI and the standard query packs, so it can analyse code without downloading anything else.

You use the CLI when:

- your builds run in another CI system, such as Jenkins, Azure Pipelines or GitLab CI;
- you want to test a query or a configuration on your own machine or in a Codespace;
- you need to investigate an analysis step by step.

## Three commands: create, analyze, upload

```bash
codeql database create codeql-db \
  --language=python --source-root=.

codeql database analyze codeql-db \
  codeql/python-queries:codeql-suites/python-security-extended.qls \
  --format=sarif-latest --output=results.sarif \
  --sarif-category=python

codeql github upload-results --sarif=results.sarif \
  --repository=my-org/octo-app --ref=refs/heads/main \
  --commit="$(git rev-parse HEAD)"
```

- `codeql database create` extracts the source into a CodeQL database. For an interpreted language such as Python, you name the language and the source root. For a compiled language, you also say how to build: `--build-mode=none`, `--build-mode=autobuild`, or `--command` with your own build command (manual build).
- `codeql database analyze` runs queries or a query suite against the database. `--format=sarif-latest` writes SARIF, and `--sarif-category` labels the analysis so it does not replace other analyses of the same commit.
- `codeql github upload-results` sends the SARIF file to a repository for one branch (`--ref`) and one commit (`--commit`). It reads a token from the `GITHUB_TOKEN` environment variable, or from standard input with `--github-auth-stdin`. The token must be allowed to write code scanning alerts: the `security_events` scope for a classic personal access token, or code scanning alerts write permission for a fine-grained token.

If CodeQL default setup is turned on for the repository, turn it off before you upload CodeQL results from the CLI. GitHub does not accept CodeQL results from another configuration while default setup is enabled.

## The licence for private code

The CodeQL CLI is free for open source code in public repositories on GitHub.com. To analyse private code, wherever the analysis runs, the organization needs a licence: **GitHub Code Security**, or GitHub Advanced Security where that name is still used. Licence terms change, so check the current GitHub documentation and pricing page.

## The VS Code CodeQL extension and variant analysis

The **CodeQL extension for Visual Studio Code** is the tool for writing and testing queries. You add a database (one you created, or one downloaded from GitHub for a repository where it has already been built), run a query and click through each result to the source line.

**Variant analysis** runs one query across many repositories at once. The extension sends the query to a controller repository, GitHub Actions runs it against each target repository's database, and the results come back to VS Code. Security teams use it to check whether a bug found in one project has variants in others. Limits and availability change, so check the documentation.

## Why analyses fail

| Symptom | Likely cause | Fix |
|---|---|---|
| "No source code was seen during the build" | Nothing was compiled while CodeQL watched: the build was skipped or cached, the build command was wrong, or the language is not really in the repository | Run a clean build, use manual build mode with your real commands, use build mode `none` where the language supports it, or remove the language |
| Autobuild error | Autobuild could not work out how to build the project, often because of a custom build script | Switch to manual build mode, or build mode `none` |
| Unsupported language | CodeQL has no extractor for that language | Check `codeql resolve languages`; scan that code with another tool and upload SARIF |
| Timeout or out of memory | Very large code base or a heavy query suite | Use a larger runner, raise `timeout-minutes`, tune `--threads` and `--ram` on the CLI |

## Finding the cause

- **Debug logging.** On the failed run in the Actions tab, choose **Re-run jobs** and tick **Enable debug logging**. This works for default setup as well as advanced setup.
- **The debug artifact.** With debug logging on, the CodeQL action uploads an artifact (named `debug-artifacts` by default) that holds the CodeQL databases and logs. In advanced setup you can also add `debug: true` to the `init` step. On the CLI, the logs are in the database's `log` folder.
- **The tool status page.** In the repository, go to **Security > Code scanning** and select **Tool status**. It shows each code scanning tool, its last run, its configurations, how many files were scanned per language, and any errors or warnings.

## Worked example: a failed autobuild

A Java project's CodeQL run fails with "No source code was seen during the build". You re-run the job with debug logging and open the debug artifact. The logs show that autobuild ran, but the project's own `build.sh` script was never called, so no Java files were compiled. You switch to manual build mode and add the real build command between `init` and `analyze`:

```yaml
      - uses: github/codeql-action/init@v4
        with:
          languages: java-kotlin
          build-mode: manual
      - name: Build
        run: ./build.sh
      - uses: github/codeql-action/analyze@v4
```

Replace `./build.sh` with your project's own build command. The next run extracts the Java files, alerts appear, and the tool status page shows Java files as scanned.

## Try it

1. Open a small public Python project you own in a Codespace or on your machine.
2. Download the CodeQL bundle for your operating system from the `github/codeql-action` releases page, extract it and add the `codeql` folder to your `PATH`.
3. Run `codeql resolve languages` and read the list of supported languages.
4. Run the `database create` and `database analyze` commands above. You should get a `results.sarif` file.
5. Open `results.sarif` in VS Code with a SARIF viewer extension, or read it as JSON.
6. Optional: if the repository is public and default setup is off, set `GITHUB_TOKEN` and run `upload-results`, then check **Security > Code scanning**.
7. Clean up: delete the `codeql-db` folder and `results.sarif`, delete any token you created, and stop the Codespace if you used one.

## Exam tips

- Know the order: `codeql database create`, then `codeql database analyze`, then `codeql github upload-results`.
- "No source code was seen" points at the build, not the queries. Fix it with manual build steps or build mode `none`.
- Debug logging produces a debug artifact; the tool status page shows what each tool scanned.
- Uploading needs a token that can write code scanning alerts, and private code needs a licence.
- For an unsupported language, use a third-party tool and upload SARIF.

## Key terms

- **CodeQL bundle**: the CLI packaged with the standard query packs.
- **SARIF**: the standard file format for static analysis results that code scanning reads.
- **Build mode**: how CodeQL handles a compiled language: `none`, `autobuild` or `manual`.
- **Debug artifact**: the databases and logs uploaded when debug logging is on.
- **Tool status page**: the code scanning page that shows each tool's runs, files scanned and errors.
- **Variant analysis**: running one query across many repositories from VS Code.
