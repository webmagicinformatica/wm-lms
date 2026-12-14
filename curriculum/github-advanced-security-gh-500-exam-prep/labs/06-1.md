# Lab: Build a CodeQL database in a Codespace

**Goal**

You open your lab repository in a Codespace that has the CodeQL CLI, and you build a CodeQL database for the sample app's Python service. This is the step every CodeQL analysis starts with: an extractor reads the source and stores it as a database that queries can run against.

**Where and cost**

- **Environment:** GitHub Codespaces, a cloud development environment that runs VS Code in your browser.
- **Time:** about 12 minutes, most of it waiting for the Codespace and the extractor.
- **Cost:**
  - Personal accounts include a monthly amount of free Codespaces compute and storage. A 2-core machine is enough. Check the current Codespaces billing documentation for the included amounts, and check your billing settings to see what happens when they run out.
  - A codespace uses your free amount while it runs. A stopped codespace still uses storage. That is why the last lab in this section deletes it.
  - The CodeQL CLI is free for public repositories. Running it on private code needs a licence (GitHub Code Security). This lab uses only your public fork.

**Before you start**

- You need your public fork of the course sample repository (the deliberately vulnerable Node.js API and Python service).
- It should already use CodeQL **advanced setup**: a committed workflow with a language matrix of `javascript-typescript` and `python` and `build-mode: none`. You built this in **Lab: Switch CodeQL to advanced setup**. If you skipped it, open **Settings > Advanced Security** (or **Code security**), find **CodeQL analysis** under **Code scanning**, select **...**, choose **Switch to advanced**, and commit the generated workflow to `main`.
- CodeQL **default setup** must be off. If it is still on, results from your advanced workflow are rejected.
- The labs in this section use the folder names in the table below. Your fork may use different names. If it does, use your names in every command.

| What | Path used in these labs |
|---|---|
| Python service | `python-service/` |
| Custom query | `codeql/queries/python/hardcoded-admin-flag.ql` |
| Query pack file | `codeql/queries/python/qlpack.yml` |
| CodeQL workflow | `.github/workflows/codeql.yml` |
| Config file (you create it) | `.github/codeql/codeql-config.yml` |

## Open the repository in a Codespace

1. Go to your fork on GitHub.
2. Select the green **Code** button.
3. Open the **Codespaces** tab.
4. Select **Create codespace on main**. To choose the machine size yourself, select **...** then **New with options**, and set **Machine type** to **2-core**.
5. Wait for the dev container to build. This takes a few minutes the first time. You are ready when VS Code shows the file Explorer and a terminal at the bottom.
6. In the terminal, check that the CLI and the extensions are installed:

   ```bash
   codeql version
   code --list-extensions | grep -i -e codeql -e sarif
   ```

   The first command prints a line that starts with `CodeQL command-line toolchain release` followed by a version number. The second command lists `github.vscode-codeql`, and possibly `ms-sarifvscode.sarif-viewer`.

7. If `codeql` is not found, install the CLI into your home folder:

   ```bash
   cd ~
   gh release download --repo github/codeql-cli-binaries --pattern 'codeql-linux64.zip'
   unzip -q codeql-linux64.zip
   echo 'export PATH="$HOME/codeql:$PATH"' >> ~/.bashrc
   export PATH="$HOME/codeql:$PATH"
   cd /workspaces/$(basename "$GITHUB_REPOSITORY")
   codeql version
   ```

   The last command should now print the release line.

8. If an extension is missing, open the **Extensions** view in the left Activity Bar.
   - Search for `CodeQL` and select **Install** on the one published by **GitHub**.
   - Search for `SARIF Viewer` and select **Install** on the one published by **Microsoft**.

## Create a database for the Python service

9. Check that the code the custom query in the next lab looks for is present. That query finds an assignment to a name containing "admin" with the value `True`.

   ```bash
   grep -rniE "admin\w*\s*=\s*True" python-service --include=*.py
   ```

   You should see at least one line, for example a flag such as `IS_ADMIN = True`. If nothing is printed, add one to a new file so that the query has something to find:

   ```bash
   echo 'IS_ADMIN = True' > python-service/feature_flags.py
   ```

10. Keep the database and the results out of Git. The file `.git/info/exclude` works like `.gitignore`, but it stays on this machine and is never committed:

    ```bash
    printf 'codeql-dbs/\nresults/\n' >> .git/info/exclude
    ```

11. Create the database. Python is an interpreted language, so CodeQL needs no build. It extracts the source files directly.

    ```bash
    codeql database create codeql-dbs/python-db --language=python --source-root=python-service
    ```

    CodeQL prints extraction progress. It ends with `Successfully created database at` followed by the path. If you run the command again later, add `--overwrite`.

| What you see | What to do |
|---|---|
| `codeql: command not found` | Install the CLI as in step 7, then open a new terminal. |
| The database create command says no source code was found | Check the `--source-root` folder name with `ls`. |
| The database folder already exists | Run the database create command again with `--overwrite`. |

**Check your work**

You are done when `codeql version` prints a release line and the database create command ended with `Successfully created database at` and the path `codeql-dbs/python-db`.

**Clean up**

Do not delete the codespace: the database exists only inside it, and the next lab analyzes it. Stop it to save your free compute time: open `https://github.com/codespaces`, select **...** next to it, then **Stop codespace**. A stopped codespace keeps its files. If you created `python-service/feature_flags.py`, keep it; you commit it later.
