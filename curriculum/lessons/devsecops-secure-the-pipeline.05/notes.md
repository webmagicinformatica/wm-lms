# Frameworks in one picture: NIST SSDF, SLSA and OpenSSF Scorecard

A customer's security questionnaire asks whether your company follows NIST SSDF. Your platform team says it wants to reach SLSA Build Level 3. An open source library you depend on shows an OpenSSF Scorecard badge in its README. All three names are about secure software. Are they the same thing? Which one do you need?

They are not the same, and they do not compete. Each answers a different question. Once you know the question, you know when to use each one.

## Three frameworks, three questions

- **NIST SSDF** asks: which practices should an organization follow to build software securely?
- **SLSA** asks: can you trust that this artifact came from the source and the build you expect, with no tampering?
- **OpenSSF Scorecard** asks: how well does this repository follow good security habits right now?

## NIST SSDF: a list of practices

SSDF stands for **Secure Software Development Framework**. It is published by NIST, the US standards body, as Special Publication 800-218. Check the NIST website for the current revision.

SSDF describes **outcomes, not tools**. It says what you should achieve, such as protecting your code from tampering, and leaves the how to you. Its practices sit in four groups:

| Group | Short name | What it covers |
|---|---|---|
| Prepare the Organization | PO | Roles, training, security requirements, tooling |
| Protect the Software | PS | Protecting code and releases from tampering and unauthorized access |
| Produce Well-Secured Software | PW | Secure design, review, testing and safe configuration |
| Respond to Vulnerabilities | RV | Finding, fixing and learning from vulnerabilities |

There is no score and nothing to install. You read the practices, compare them with how your team works, and collect **evidence**. A threat table like the one you build when threat modeling a pipeline is the kind of evidence an SSDF review asks for.

## SLSA: levels for build integrity

SLSA, pronounced "salsa", stands for **Supply-chain Levels for Software Artifacts**. It is a project of the OpenSSF (Open Source Security Foundation). It is a specification, and its build track focuses on one stage: the build.

The central idea is **provenance**: a record of who built what, from which source, with which build process. The build track has these levels:

| Level | What it means |
|---|---|
| Build L0 | No guarantees |
| Build L1 | Provenance exists and describes how the artifact was built |
| Build L2 | A hosted build platform generates and signs the provenance, so a developer cannot simply edit it |
| Build L3 | The build platform is hardened: builds are isolated from each other, and build steps cannot reach the signing material |

The build levels target tampering during the build, the kind of attack seen in SolarWinds. A level describes an artifact and the build that made it, not a whole company. The specification also defines or is developing tracks beyond the build track, so check slsa.dev for the current version.

## OpenSSF Scorecard: automated repository checks

Scorecard is a **tool**. It runs automated checks against a repository and gives each check a score from 0 to 10, plus an overall score. Examples of checks:

- **Token-Permissions**: are workflow token permissions kept small?
- **Pinned-Dependencies**: are actions and other dependencies pinned, for example to a full commit SHA?
- **Dangerous-Workflow**: does a workflow use risky patterns, such as running untrusted pull request code with secrets?
- **Branch-Protection**, **Code-Review**, **Security-Policy**, **Dependency-Update-Tool** and more.

Workflows that use actions by tag, the weakness behind the tj-actions incident, lower the Pinned-Dependencies score.

Scorecard needs a GitHub token to read a repository through the API. You can run it from the command line, from its official container, or as a GitHub Action that uploads results to code scanning. OpenSSF also publishes results for many public projects. The checks are heuristics, so treat the score as a **signal, not a guarantee**.

```bash
export GITHUB_AUTH_TOKEN=$(gh auth token)

docker run --rm -e GITHUB_AUTH_TOKEN \
  gcr.io/openssf/scorecard:stable \
  --show-details \
  --repo=https://github.com/ossf/scorecard
```

The output lists each check with its score, a short reason and, with `--show-details`, the files or settings behind the result.

## Who uses which

| | NIST SSDF | SLSA | OpenSSF Scorecard |
|---|---|---|---|
| What it is | A list of practices | A specification with levels | An automated tool |
| Scope | The whole development lifecycle | One artifact's build | One repository |
| Result | Evidence that practices are in place | A build level, backed by provenance | A score of 0 to 10 per check |
| Typical user | An auditor or a customer's security team | A platform team | A maintainer, or someone choosing a dependency |

SSDF is the umbrella. SLSA gives measurable levels for the build slice of it, and Scorecard measures the day-to-day repository habits that support it.

## Worked example: the sample app

Apply the map to the course sample app.

- **Scorecard**: a run on your fork will likely flag actions used by tag and broad token permissions. You fix those when you harden the workflows.
- **SLSA**: if the image is built with no provenance at all, it sits at Build L0, however good the code is. Signed provenance from a hosted build platform comes later, when we look at SBOMs, signing and provenance.
- **SSDF**: your threat table, your review rules and your plan for leaked secrets are evidence for the Protect, Produce and Respond groups.

## Try it

1. Open a terminal where Docker and the GitHub CLI are available and signed in. A Codespace on your fork of the sample app works.
2. Run the Scorecard command above. To scan your fork instead, replace the `--repo` value with your fork's URL.
3. Read the output and write down the three checks with the lowest scores.
4. For each one, note which SSDF group it supports: PO, PS, PW or RV.
5. Ask one SLSA question: does this repository's build produce provenance? If not, its artifacts are at Build L0.
6. Clean up: remove the image with `docker rmi gcr.io/openssf/scorecard:stable` and stop the Codespace.

## Common mistakes

- Treating a high Scorecard score as proof that a project is secure. It measures habits, not the absence of vulnerabilities.
- Saying "we are SLSA compliant" without naming the track and level, and the artifact it applies to.
- Reading SSDF as a list of tools to buy. It describes outcomes; you choose how to meet them.
- Picking one framework and ignoring the others. They answer different questions.
- Chasing 10 out of 10 on a check that does not apply to your project instead of fixing the checks that matter.

## Key terms

- **SSDF**: NIST's Secure Software Development Framework, a list of secure development practices in four groups.
- **SLSA**: Supply-chain Levels for Software Artifacts, an OpenSSF specification with levels for build integrity.
- **Provenance**: a record of who built an artifact, from which source, with which build process.
- **OpenSSF Scorecard**: a tool that runs automated security checks on a repository and scores each one from 0 to 10.
- **OpenSSF**: the Open Source Security Foundation, home of SLSA and Scorecard.
