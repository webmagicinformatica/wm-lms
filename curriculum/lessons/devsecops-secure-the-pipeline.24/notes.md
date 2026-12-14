# Generating SBOMs: SPDX vs CycloneDX, Syft and the dependency graph export

A security advisory arrives on a Monday morning for a widely used open source package. Your manager asks one question: are we affected? Without a record of what is inside each image you run, you start pulling images and reading lockfiles by hand. With a software bill of materials for every image, the answer takes a minute.

## What an SBOM is and why it matters

An **SBOM** (software bill of materials) is a machine-readable list of every component inside a piece of software. For each component it records:

- the **name** and **version**
- usually a **package URL (purl)**, a standard way to identify a package in any ecosystem, for example `pkg:npm/express@4.19.2`
- often the license and the supplier

Think of it as the ingredients label on food. It does not tell you the food is safe, but it tells you exactly what went in. Because it is machine-readable, tools can search it, compare two versions and match it against vulnerability data.

## SPDX vs CycloneDX in one minute

Two formats dominate.

| | SPDX | CycloneDX |
|---|---|---|
| Home | Linux Foundation | OWASP (Open Worldwide Application Security Project) |
| Grew out of | License compliance | Security tooling |
| Standardised as | ISO/IEC 5962 | ECMA-424 (Ecma International) |
| Common encodings | JSON, tag-value and others | JSON, XML |

Which one should you hand over? The one the receiver asks for: a customer, an auditor or another team's tool. Most tools read and write both, so the choice is rarely technical. Check each project's site for the current specification version.

## Two sources: your repository and your image

You can generate an SBOM from two places, and they answer different questions.

### The dependency graph export

GitHub's **dependency graph** reads the manifests and lockfiles in your repository, such as `package.json` and `package-lock.json`. To export it, open the repository and go to **Insights > Dependency graph > Export SBOM**. The download is an SPDX JSON file. The same data is available from the REST API:

```bash
gh api repos/my-org/octo-app/dependency-graph/sbom --jq '.sbom' > sbom.spdx.json
```

This shows what your code **declares**. It does not see the operating system packages in your base image.

### Syft for images

**Syft** is an open source tool from Anchore that catalogs a container image, a directory or an archive. Pointed at a built image, it finds both the operating system packages (for example `apk` or `deb` packages) and the application packages. It writes SPDX or CycloneDX:

```bash
syft octo-app:dev -o cyclonedx-json=sbom.cdx.json -o spdx-json=sbom.spdx.json
```

The `-o format=file` form writes to a file, and you can repeat `-o` to get several formats in one run.

## SBOMs in a workflow with anchore/sbom-action

`anchore/sbom-action` runs Syft inside GitHub Actions. If you leave out `format`, it writes `spdx-json`. By default it also uploads the SBOM as a workflow artifact.

```yaml
name: image-sbom

on:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  sbom:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false

      - name: Build the image
        run: docker build -t octo-app:${{ github.sha }} .

      - name: Generate SBOM
        uses: anchore/sbom-action@v0
        with:
          image: octo-app:${{ github.sha }}
          format: cyclonedx-json
          output-file: sbom.cdx.json
```

The tags are shown for readability. In your own workflows, pin each action to a full commit SHA with a version comment.

## Where to keep SBOMs

An SBOM only helps if you can find it later.

- **With the release.** When the workflow runs on a `release` event, `anchore/sbom-action` can attach the SBOM as a release asset. That job needs `contents: write`.
- **As an attestation.** GitHub's SBOM attestation action (`actions/attest-sbom`, or the general `actions/attest`) signs the SBOM and binds it to the image digest. Anyone can then check where it came from. Check the current documentation for inputs and required permissions. How signing works is covered when we look at keyless signing with Sigstore.
- **One per digest.** Keep an SBOM for every image digest you deploy, for as long as that image runs.

## Worked example: are we affected?

The advisory names `express`. You generate an SBOM for the sample image, then search it:

```bash
syft octo-app:dev -o cyclonedx-json=sbom.cdx.json
jq '.components[] | select(.name == "express") | {name, version}' sbom.cdx.json
```

`jq` prints the name and the exact version inside the image. You compare that version with the affected range in the advisory. To check every component at once, give the same file to **Grype**, Anchore's vulnerability scanner:

```bash
grype sbom:./sbom.cdx.json
```

Grype matches each component against vulnerability data and lists the matches, without needing the image. Old SBOMs matter too: search the SBOM of every version still running.

In the SPDX export from the dependency graph, packages sit under `.packages` and the version field is `versionInfo`. Package names may carry an ecosystem prefix, so match loosely:

```bash
jq '.packages[] | select(.name | test("express")) | {name, versionInfo}' sbom.spdx.json
```

## Try it

1. Open your fork of the sample app in a Codespace.
2. Install Syft and Grype with their install scripts (check each project's README if these change):
   ```bash
   curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sudo sh -s -- -b /usr/local/bin
   curl -sSfL https://raw.githubusercontent.com/anchore/grype/main/install.sh | sudo sh -s -- -b /usr/local/bin
   ```
3. Build the image: `docker build -t octo-app:dev .`
4. Generate both formats: `syft octo-app:dev -o cyclonedx-json=sbom.cdx.json -o spdx-json=sbom.spdx.json`. You should see a package count, then two new files.
5. Search the CycloneDX file for `express` with the `jq` command above. If `jq` is missing, run `sudo apt-get install -y jq`.
6. Run `grype sbom:./sbom.cdx.json`. The first run downloads the vulnerability database, then prints a table of matches.
7. In the browser, open **Insights > Dependency graph > Export SBOM** on your fork. Compare its package list with the Syft SBOM and notice which operating system packages only Syft found.
8. Clean up: run `rm sbom.cdx.json sbom.spdx.json` and `docker image rm octo-app:dev`, delete the downloaded export file, and stop the Codespace.

## Common mistakes

- Treating the dependency graph export as the full picture of a container. It misses the base image packages.
- Generating an SBOM and throwing it away. Without one stored per digest, you cannot answer questions about older versions.
- Producing an SBOM for a tag instead of the digest you deploy. Tags can move.
- Arguing about formats. Ask the receiver which one they need, then generate it.
- Reading an SBOM as proof of safety. It lists ingredients. A scanner such as Grype tells you which are vulnerable.

## Key terms

- **SBOM**: a machine-readable list of the components in a piece of software.
- **SPDX**: an SBOM format from the Linux Foundation, standardised as ISO/IEC 5962.
- **CycloneDX**: an SBOM format from OWASP, standardised as ECMA-424.
- **Package URL (purl)**: a standard string that identifies a package, its ecosystem and version.
- **Syft**: Anchore's open source tool that generates SBOMs from images, directories and archives.
- **Grype**: Anchore's open source vulnerability scanner, which can scan an SBOM directly.
- **Dependency graph**: GitHub's view of the dependencies declared in a repository's manifests and lockfiles.
