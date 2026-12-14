# Lab: Find a transitive dependency and export an SBOM

**Goal**

Your sample repository depends on old, vulnerable packages, some of them only indirectly. In this lab you find a vulnerable transitive dependency in the dependency graph and export a software bill of materials (SBOM) that lists it.

**Where and cost**

- **Environment:** the GitHub web UI, in your own fork of the course sample repository. One optional fallback uses the GitHub CLI.
- **Time:** about 10 minutes.
- **Cost:** nothing. The dependency graph, Dependabot alerts and SBOM export are free on public repositories. Keep the repository **public**: later labs in this section use dependency review, which needs a paid licence on a private repository.

**Before you start**

1. You are signed in to GitHub and have your public fork of the course sample repository. You created it in **Lab: Fork the sample repository and turn on GHAS features**.
2. In that fork, the **dependency graph** and **Dependabot alerts** are on, and the **Security** tab shows open Dependabot alerts.
3. GitHub Actions is enabled in the fork. Open the **Actions** tab. If you see a message about workflows in a forked repository, select **I understand my workflows, go ahead and enable them**. Later labs in this section need it.
4. Find where the manifests live. Open the **Code** tab and note:
   - the folder that holds the Node.js API's `package.json` and `package-lock.json`
   - the folder that holds the Python service's `requirements.txt`

   The labs in this section assume `api/` and `service/`. If your fork uses other folders, use those paths wherever you see `api` or `service`.

> **Note on page names:** the repository settings page for security features is called **Advanced Security** on current accounts. Some accounts and older docs call it **Code security**. Both names mean the same page.

## Find a vulnerable transitive dependency

1. Open your fork and select **Insights > Dependency graph**.
2. Stay on the **Dependencies** tab. GitHub lists the packages it found in your manifests and lock files. Packages with a known vulnerability show a warning with their severity.
3. Select the **Security** tab, then **Dependabot** in the left sidebar under **Vulnerability alerts**.
4. In the filter box, replace the text with `is:open relationship:transitive` and press Enter. The list now shows only packages your project uses indirectly, through another package.
5. Open one of these alerts and note three things:
   - the package name
   - the **manifest** it came from (expect `api/package-lock.json`)
   - that the alert shows the dependency as **transitive**
6. Go back to **Insights > Dependency graph > Dependencies**. Type the package name into the search box to find it in the graph.
   - You will not find this package in `package.json`. It appears only through the lock file, which is why the dependency graph needs lock files to see transitive dependencies.

## Export the SBOM

7. On the **Dependencies** tab, select **Export SBOM**.
   - Your browser downloads a JSON file in SPDX format.
   - Open it in any text editor.
   - Near the top you will see `spdxVersion`, followed by a `packages` list.
   - Search the file for your transitive package name to confirm it is included.

**CLI fallback.** Run this from inside a clone of your fork, or in a Codespace on it, with the GitHub CLI signed in. The `{owner}` and `{repo}` placeholders are filled in by `gh` from the current repository:

```bash
gh api repos/{owner}/{repo}/dependency-graph/sbom > sbom.json
jq '.sbom.spdxVersion, (.sbom.packages | length)' sbom.json
```

You should see two lines of output:

- an SPDX version string, such as `"SPDX-2.3"`
- the number of packages in the SBOM

**Check your work**

You are done when both of these are true:

- You have noted one open Dependabot alert for a **transitive** dependency, with its package name and manifest, and found that package in the dependency graph.
- You have an SBOM file in SPDX format that includes that package.

**Clean up**

Nothing to remove in the repository. You can delete the downloaded SBOM file. Keep the fork and its open Dependabot alerts: the next lab fixes one of them.
