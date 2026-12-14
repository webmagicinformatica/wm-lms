# SLSA build levels and provenance, explained

An image is running in production and a security advisory has just been published. Someone asks two questions. Was this image built by our pipeline, from our code? Or did it come from somewhere else, such as a laptop or a compromised runner? Provenance is the record that answers these questions. SLSA build levels tell you how far you can trust that record.

## What provenance is and why it matters

Think of a food label that shows the farm, the factory and the date the food was packed. **Provenance** is that label for software. It is a record, usually signed, that describes how an artifact was built:

- **Who** built it: the build platform, for example a GitHub-hosted runner, not a person.
- **What** was built: the artifact's name and its **digest**, a hash of its exact contents.
- **From which source**: the repository, the Git ref and the commit.
- **With which workflow**: the build definition and its parameters.

An SBOM, covered in the software supply chain overview, lists what is *inside* an artifact. Provenance describes *how and where* it was made. You need both. A consumer, or a deploy step, can read the provenance and refuse an image that did not come from the expected repository and workflow.

## The SLSA build track

SLSA (Supply-chain Levels for Software Artifacts, pronounced "salsa") is an OpenSSF framework. Version 1 of the specification defines a **build track** with four levels. Newer versions add other tracks, so check slsa.dev for the current specification.

| Level | Name | What is required | What it gives you |
|---|---|---|---|
| Build L0 | No guarantees | Nothing | Nothing to check |
| Build L1 | Provenance exists | Provenance describing how the artifact was built is produced and shared | Catches mistakes and documents the build. It is easy to forge. |
| Build L2 | Hosted build platform | The build runs on a hosted platform that generates and signs the provenance itself | Detects tampering after the build. Consumers can check who signed the provenance. |
| Build L3 | Hardened builds | The platform stops runs from influencing each other, and build steps cannot reach the signing secrets | Makes forging provenance hard, even from inside a build |

Each level includes everything below it.

## Hosted and isolated builds

If you build on your own machine, the provenance can only be as trustworthy as that machine and the person using it. A **hosted** build platform moves the build to a shared service that you and your consumers can name and check.

**Isolation** goes further. GitHub-hosted runners give each job a fresh virtual machine, so nothing left over from an earlier job can change your build. For Build L3, a malicious step inside the build must also be unable to sign a false provenance record. That means the identity that signs must be out of reach of the steps you write.

A long-lived self-hosted runner shared by many jobs weakens these guarantees, because one job can leave something behind for the next one.

## Worked example: reading a provenance record

GitHub writes provenance as an in-toto statement (a standard envelope for signed claims about software). The `predicateType` is the SLSA provenance v1 format. Below is a record for the sample image. Values are shortened, and the exact values GitHub writes can change, so compare with a real record from your own run.

```json
{
  "_type": "https://in-toto.io/Statement/v1",
  "subject": [
    { "name": "ghcr.io/my-org/octo-app", "digest": { "sha256": "4f1d..." } }
  ],
  "predicateType": "https://slsa.dev/provenance/v1",
  "predicate": {
    "buildDefinition": {
      "buildType": "https://actions.github.io/buildtypes/workflow/v1",
      "externalParameters": {
        "workflow": {
          "repository": "https://github.com/my-org/octo-app",
          "path": ".github/workflows/build.yml",
          "ref": "refs/heads/main"
        }
      },
      "resolvedDependencies": [
        { "uri": "git+https://github.com/my-org/octo-app@refs/heads/main", "digest": { "gitCommit": "a1b2..." } }
      ]
    },
    "runDetails": {
      "builder": { "id": "https://github.com/actions/runner/github-hosted" },
      "metadata": { "invocationId": "https://github.com/my-org/octo-app/actions/runs/123/attempts/1" }
    }
  }
}
```

- `subject`: the exact artifact the record vouches for, identified by digest.
- `buildDefinition`: what was run. This is the workflow file, the ref and the source commit.
- `runDetails.builder.id`: who ran it, here GitHub's hosted runner platform.
- `runDetails.metadata.invocationId`: a link back to the one workflow run that produced the artifact.

## How GitHub artifact attestations map to SLSA levels

The `actions/attest-build-provenance` action creates this record. It signs the record with Sigstore, using the workflow's OIDC identity, and stores it as an artifact attestation.

- GitHub's documentation states that artifact attestations on their own provide **SLSA v1 Build Level 2**. The hosted platform generates and signs the provenance.
- For **Build Level 3**, GitHub describes running the build in a **reusable workflow**, so the calling workflow cannot change how the build happens. When you verify, you then also check the signer workflow (for example with `gh attestation verify --signer-workflow`).

Check the current GitHub documentation for the exact steps and for plan availability on private repositories.

## Saying which level a pipeline reaches

Start from where the pipeline is now and ask what is missing for the next level:

1. Built on a laptop, no record: **L0**. Missing: provenance.
2. A script writes a provenance file: **L1**. Missing: a hosted platform that signs it.
3. GitHub-hosted runner with `attest-build-provenance`: **L2**. Missing: isolation between the build steps and the signing identity.
4. Build in a shared reusable workflow, verified by signer workflow: **L3**, as described in GitHub's documentation.

## Try it

Use a new **public** test repository with nothing sensitive in it. Signed attestations for public repositories are recorded in Sigstore's public transparency log, and those entries stay after you delete the repository.

1. Create a public repository named `provenance-demo`.
2. Choose **Add file > Create new file**, name it `.github/workflows/provenance-demo.yml` and commit this content:

```yaml
name: provenance-demo
on: workflow_dispatch
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
      attestations: write
    steps:
      - run: echo "built from $GITHUB_SHA" > hello.txt
      - uses: actions/attest-build-provenance@v2
        with:
          subject-path: hello.txt
      - uses: actions/upload-artifact@v4
        with:
          name: hello
          path: hello.txt
```

3. Open **Actions > provenance-demo > Run workflow** and wait for the run to go green. The attest step's log prints a link to the attestation.
4. In a Codespace or any terminal with the GitHub CLI signed in, replace `my-org` with your account name and run:

```bash
RUN_ID=$(gh run list --repo my-org/provenance-demo --workflow provenance-demo.yml --limit 1 --json databaseId --jq '.[0].databaseId')
gh run download "$RUN_ID" --repo my-org/provenance-demo --name hello
gh attestation verify hello.txt --repo my-org/provenance-demo
```

The last command should report that verification succeeded and show the repository and workflow that built the file.

5. Save the full result and look for `subject`, `buildDefinition` and `runDetails`:

```bash
gh attestation verify hello.txt --repo my-org/provenance-demo --format json > result.json
```

6. Decide which SLSA build level this workflow reaches, and what is missing for the next one.
7. Clean up: delete the local files (`rm hello.txt result.json`). Then delete the repository in **Settings > General > Danger Zone > Delete this repository**.

## Common mistakes

- Treating an unsigned provenance file written by your own script as proof. That is Build L1 and is easy to forge.
- Generating provenance but never verifying it before deploy. Unchecked provenance protects nobody.
- Identifying the artifact by tag instead of digest. A tag can be moved to different content.
- Building on long-lived, shared self-hosted runners and still claiming isolated builds.
- Assuming attestations alone reach Build L3. Per GitHub's documentation, that needs the reusable workflow pattern.

## Key terms

- **Provenance**: a record of who built an artifact, from which source, with which workflow.
- **SLSA**: Supply-chain Levels for Software Artifacts, a framework of levels for build integrity.
- **Build track**: the SLSA levels L0 to L3 that measure how trustworthy a build and its provenance are.
- **Digest**: a hash that identifies an artifact's exact contents.
- **in-toto statement**: a standard envelope that binds a claim (the predicate) to one or more artifacts (the subject).
- **Artifact attestation**: GitHub's signed provenance (or other claim) about an artifact, created in a workflow.
