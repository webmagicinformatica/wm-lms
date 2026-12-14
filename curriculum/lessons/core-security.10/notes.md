# Software supply chain: dependencies, SBOMs and signing

It is Monday morning, and a new vulnerability has been announced in a popular library. Your manager asks one question: are we affected? To answer quickly, you need three things:

- a list of what is inside your software
- a way to match that list against known vulnerabilities
- proof that what you run is what you built

SBOMs, CVEs and signing do these three jobs.

## What a software supply chain is

Your software supply chain is everything that goes into the thing you ship. It also includes everything that handles it on the way to production.

- **Your own code.** This is usually the smallest part.
- **Dependencies.** Direct dependencies are the libraries you chose. Transitive dependencies are the libraries those libraries pull in. You never chose them directly. Most of a typical application is dependencies.
- **Build tools and base images.** This means compilers, package managers, the CI system that runs them, and the base images your containers start from.
- **Registries.** Package registries and container registries store artifacts, and your servers pull from them.

An attacker who changes any link in this chain can change what you run, without touching your own code. That is why supply chain security looks at the whole path, not only at the source.

## CVEs: names for known vulnerabilities

When a vulnerability is made public, it gets a CVE identifier. CVE is short for Common Vulnerabilities and Exposures. The id has the form `CVE-<year>-<number>`. It lets vendors, researchers and scanners talk about the same flaw without confusion.

Advisory databases add the details:

- which versions are affected
- which version fixes the flaw
- usually a severity score

A vulnerability scanner compares the components and versions it finds in your software with those records. A scanner can only match what it can see, so it needs an accurate list of your components.

## SBOMs: the list of what is inside

A software bill of materials (SBOM) is a machine-readable list of the components in one artifact, such as a container image or a release package. Think of it as the ingredients label on a food packet.

For each component, an SBOM typically records:

- the name and the exact version
- the supplier
- the license
- often a hash of the component
- relationships, such as which component depends on which

Two formats are common: **SPDX** and **CycloneDX**. Most tools can write both, so choose the one that the people receiving your SBOM ask for.

The main everyday use is simple. When a new CVE appears, you search your SBOMs for the affected package and version. You do not have to open every project by hand.

An SBOM only describes the build it was made from. Generate it from the artifact you actually ship, at build time, and keep it with that artifact.

## Signing: who made it, and has it changed

An SBOM tells you what is inside an artifact. It does not prove that the image you pull is the one your pipeline built. Signing does that.

1. **Digest.** The artifact is hashed. The digest is a fingerprint of its exact bytes, written as `sha256:` followed by a long string of letters and digits.
2. **Sign.** The publisher signs the digest with a private key that only they hold.
3. **Verify.** Anyone with the matching public key can verify the signature. If even one byte of the artifact changed, the digest changes and verification fails.
4. **Decide.** Your deploy step refuses anything without a valid signature from the identity you expect.

Sign the digest, not the tag. A tag such as `latest` is a label that can be moved to a different image. A digest cannot be moved.

Keeping private keys safe is hard, so **keyless signing** is now common. Tools such as Sigstore's cosign use the pipeline's own identity and a short-lived certificate instead of a long-lived key. They also record the signature in a public transparency log. Flags and defaults change between versions, so check the current cosign documentation.

## SBOM vs signature

| | SBOM | Signature |
|---|---|---|
| Answers | What is inside? | Who published it, and is it unchanged? |
| Helps with | Finding known CVEs | Detecting tampering between build and deploy |
| Does not tell you | Where the artifact came from | Whether the code is safe |

Neither one does the other's job. A signed image can still contain a vulnerable library. An accurate SBOM says nothing about where the image came from.

## Worked example: are we affected?

Say an advisory names a vulnerable version of an SSL library. You can generate an SBOM for an image with Syft, an open source SBOM tool. Then you search it with `jq`:

```bash
syft alpine:3.20 -o cyclonedx-json > sbom.json
jq -r '.components[] | "\(.name) \(.version)"' sbom.json | grep -i ssl
```

The first command does three things. It pulls the image, catalogs its packages and writes an SBOM in CycloneDX JSON format.

The second command prints each component's name and version. It keeps only the lines that mention `ssl`.

- If a line shows an affected version, you know where to act.
- If nothing comes back, you have evidence that this image does not contain the package.

A key-based signing flow with cosign looks like this. Use an image you have already pushed to a registry you control:

```bash
cosign generate-key-pair
REF=$(docker image inspect --format '{{index .RepoDigests 0}}' registry.example.com/my-org/octo-app:1.0)
cosign sign --key cosign.key "$REF"
cosign verify --key cosign.pub "$REF"
```

Here is what each command does:

- `generate-key-pair` asks for a password and writes `cosign.key` and `cosign.pub`.
- `REF` holds the image reference by digest, not by tag.
- `sign` attaches a signature to that digest. Depending on the version, cosign may ask you to confirm before it records the signature in a public log.
- `verify` reports success only if the signature matches the public key.

## Try it

1. Open a terminal that has Docker and `jq` installed, for example a GitHub Codespace.
2. Install Syft by following the install instructions in its official README.
3. Run `syft alpine:3.20 -o cyclonedx-json > sbom.json`. You should see progress messages, and a new file named `sbom.json`.
4. Run `jq '.components | length' sbom.json`. The output is the number of components Syft found.
5. Run `jq -r '.components[] | "\(.name) \(.version)"' sbom.json | grep -i ssl`. You should see one or more package names containing `ssl`, each with its version.
6. Run `docker pull alpine:3.20`, then `docker image inspect --format '{{index .RepoDigests 0}}' alpine:3.20`. The output is `alpine@sha256:` followed by a long string of letters and digits. This is the digest a signature would cover.
7. Clean up: run `rm sbom.json` and `docker image rm alpine:3.20`. If you used a Codespace, stop it.

## Common mistakes

- **Treating a signature as proof of safety.** A signature proves origin and integrity. It says nothing about vulnerabilities in the code.
- **Signing or deploying by tag.** Tags can be moved to a different image. Use the digest.
- **Making the SBOM from the wrong thing.** An SBOM made from a different build, or from source only, may miss what is really in the shipped image.
- **Ignoring transitive dependencies.** They are most of your code, and they are where many CVEs appear.
- **Storing long-lived signing keys carelessly.** A key in a repository lets anyone sign as you. Prefer keyless signing where you can.

## Key terms

- **Software supply chain**: everything that goes into, builds, stores and delivers your software.
- **Transitive dependency**: a library pulled in by another library, not chosen by you directly.
- **CVE**: a public identifier for one known vulnerability.
- **SBOM**: a machine-readable list of the components in an artifact. Common formats are SPDX and CycloneDX.
- **Digest**: a hash of an artifact's exact bytes, such as `sha256:...`.
- **Signature**: proof, checked with a public key, that a known publisher signed a specific digest.
- **Keyless signing**: signing with a short-lived certificate tied to an identity, instead of a long-lived private key.
