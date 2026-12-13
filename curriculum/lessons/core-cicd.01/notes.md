# What CI and CD really mean

Picture three developers who each work on their own copy of the code for two weeks. On Friday they merge everything together, and nothing builds. The team then spends hours finding out which change broke what, and the release slips.

Continuous integration (CI) and continuous delivery or deployment (CD) are the practices that stop this. They are often written together as CI/CD, and the automated process that carries them out is called a **pipeline**. This page explains what each term means, what each one automates, and where a person still makes a decision.

## Continuous integration

Continuous integration is first a team habit, and only then a tool:

- Everyone merges **small changes** into the shared main branch often, at least once a day.
- Every push or pull request triggers an **automated build and test run** on a separate machine, not on someone's laptop.
- Within minutes, the author knows whether the change works with everyone else's code. A problem is found while the change is small and still fresh in their mind.
- When the build breaks (goes "red"), fixing it comes before any new work.

CI does not release anything. It answers one question: does the main branch still build and pass its tests? A build that runs once a night is not really CI, because the point is fast feedback on each change.

If everything passes, the pipeline saves the result as an **artifact**. An artifact is the build output, such as a package or a container image.

## Continuous delivery

Continuous delivery extends CI. The pipeline takes the same artifact and deploys it automatically to a **staging** environment, a copy of production used for final checks.

Every change that gets this far is ready to release. Going to production is a business decision, made by a person with one approval. The release itself is still automated; only the decision of when is human.

## Continuous deployment

Continuous deployment removes that last human step. Every change that passes the pipeline goes to production on its own.

Because there is no human check, a team needs other safety nets first:

- **Automated tests the team trusts.**
- **Monitoring** to spot problems quickly in production.
- **A fast rollback** to the previous version.
- **Feature flags**, which let you ship code that is switched off, so unfinished work can reach production without users seeing it.

Without these, a team is usually better off with continuous delivery and a human approval.

## Side by side

| | Continuous integration | Continuous delivery | Continuous deployment |
|---|---|---|---|
| What is automated | Build and tests on every change | CI, plus deploy to staging and a ready release | Everything, up to production |
| Human decision | Review and merge | A person approves production | None in the pipeline |
| Result | A main branch that works | Every change is releasable | Every passing change is released |

The letters "CD" can mean either delivery or deployment. When someone says CD, ask which one they mean.

## One principle for both: build once

Build the artifact once, and deploy that same artifact to every environment. Then what you tested in staging is exactly what you release to production. Rebuilding for each environment means you release something you never tested.

## Worked example

A team works on a small web application written for Node.js. A developer opens a pull request.

1. CI starts on a separate machine and runs a few commands.
2. The result appears on the pull request within minutes, green or red.
3. After review, the change is merged, and the pipeline builds the artifact once.
4. The artifact is deployed to staging automatically.
5. With continuous delivery, a team lead approves the release to production. With continuous deployment, the same artifact goes to production with no approval.

The CI step for a Node.js project is often just these commands:

```bash
npm ci          # clean install from the lock file
npm run lint    # style and common error checks
npm test        # automated tests
npm run build   # produce the build output
```

The `lint` and `build` commands assume the project defines those scripts in its `package.json`. If any command fails, the run fails and the change is marked red.

## Try it

You can do this on paper, with no tools.

1. Pick a project you know, at work or an open-source repository.
2. Write down every step between a developer's commit and users seeing the change.
3. Mark each step as automated or manual.
4. Decide which practices are present: CI, continuous delivery, continuous deployment, or none.
5. Find the one step where a person decides to release. That step tells you whether it is delivery or deployment.
6. Pick one manual step that could be automated next.

You created nothing, so there is nothing to clean up.

## Common mistakes

- Calling a nightly build "CI". CI means fast feedback on each change.
- Using "continuous delivery" and "continuous deployment" as if they were the same thing.
- Rebuilding the application for each environment instead of deploying the same artifact.
- Leaving a red build for later while new work is merged on top of it.
- Moving to continuous deployment before you have trusted tests, monitoring and a fast rollback.

## Key terms

- **Continuous integration (CI)**: merging small changes often, with an automated build and tests on every change.
- **Pipeline**: the automated sequence of steps that builds, tests and deploys a change.
- **Artifact**: the output of a build, such as a package or a container image.
- **Staging**: a copy of production used for final checks before release.
- **Continuous delivery**: every passing change is releasable; a person approves production.
- **Continuous deployment**: every passing change goes to production automatically.
- **Feature flag**: a switch that keeps shipped code turned off until you enable it.
- **Rollback**: returning production to the previous version.
