# What DevSecOps means: shift left, shift everywhere, shared ownership

Picture the day before a release. A security reviewer runs a full scan and finds dozens of problems. The code was written weeks ago, and the people who wrote it have moved on to other work. The team now has a hard choice: release late, or release with known risk.

DevSecOps is a way of working that avoids this situation. This page explains what it means, how "shift left" and "shift everywhere" fit together, and who owns which security control.

## What DevSecOps is

DevSecOps is short for **development, security and operations**. It is not a product and not a job title. It is the practice of building security into every stage of software delivery, with:

- many small, automated checks instead of one big review at the end
- each check run by, and acted on by, the people closest to that stage
- fast feedback, so problems are fixed while they are still small

A useful picture is a car factory. A good factory does not inspect only the finished car. It checks the parts at every station on the line, so a bad part never travels far. The workers at each station own the checks at that station.

## Security as part of every stage, not a final gate

When security is a single gate at the end, several things go wrong:

- **Problems arrive late.** Every issue shows up at once, just before release.
- **Late fixes are slow and costly.** Developers have to dig back into old work under time pressure.
- **The gate becomes a bottleneck.** Releases queue up behind one review.
- **Security looks like the team that says no.** That damages trust between teams.

DevSecOps replaces the single gate with checks at every stage.

## Shift left, then shift everywhere

Draw your pipeline from left to right, from the first commit to the running application. **Shift left** means moving checks earlier, toward the developer. Early checks are cheap, because the author still has the change in mind.

But shift left alone is not enough. Some risks only appear later: when an image is built, when it is deployed, or when it is running. **Shift everywhere** means placing the right check at each stage, not only the earliest one.

| Stage | Example control | What it catches |
|---|---|---|
| Commit (developer laptop) | Pre-commit hook that scans for secrets | A key or token before it leaves the machine |
| Pull request | Scanners for code, dependencies and infrastructure files | Unsafe code, vulnerable packages, risky settings |
| Build | Image scanning and signing | Vulnerable base images; proof of where an image came from |
| Deploy | Signature check before the cluster runs an image | Images that were not built by your pipeline |
| Runtime | Detection tools and logging | Unusual behaviour, such as a shell opening inside a container |

Later topics cover each of these controls in detail, with the tools that implement them.

## Shared ownership

In DevSecOps, ownership is shared, and each group has a clear part.

| Who | What they own |
|---|---|
| Developers | Acting on findings in their own code and pull requests. They are closest to the change, so they can fix it fastest. |
| Platform team | Building and running the pipeline itself: shared workflows, runners and default gates, so the secure way is also the easy way. |
| Security team | Deciding policy, modelling threats, tuning rules to cut noise, approving exceptions and leading incident response. It also teaches the other teams. |

No one group can do it alone. A security team that owns every finding becomes the old final gate again, just with a new name. A developer team with no tuned rules and no secure defaults drowns in noise.

## Fast feedback in the pull request

The pull request is where most of the value comes from. It is the main goal of DevSecOps to give useful feedback there. A good pull request check is:

- **Fast**: it finishes in minutes, so nobody waits.
- **Specific**: it points to the file and line.
- **Helpful**: it says how to fix the problem.
- **Selective**: it blocks only what really matters, such as new high-severity findings, and warns on the rest.

Slower, deeper scans can run on a schedule instead of on every pull request.

## Worked example: one change through the pipeline

The sample app is a small Node.js API with a Dockerfile, Terraform files and Kubernetes manifests. Follow one change:

1. A developer adds a search endpoint and a new npm package, and opens a pull request. The pre-commit secret hook ran on their laptop and found nothing.
2. Two checks fail within minutes. The code scanner spots a database query built from user input. Dependency review flags a package version with a known vulnerability.
3. Each failure points to the file and line and says how to fix it. The developer fixes both in the same pull request, and the checks pass.
4. On merge, the image is built, scanned and signed. The cluster admits it only after checking the signature.
5. If someone later opens a shell in the container, a runtime alert goes to the security team.

Who owned what: the developer fixed the findings; the platform team provided the workflows, the gates and the signing step; the security team chose the rules, set the severity thresholds and receives runtime alerts.

Compare this with a final gate:

| Final gate | Every stage |
|---|---|
| Runs once, before release | Runs on every change |
| Finds many issues at once | Finds a few issues at a time |
| Security team owns it | Each stage's owner acts on its checks |

## Try it

This is a paper exercise. You need only a pipeline you know, or the sample app.

1. Draw your pipeline from left to right: commit, pull request, build, deploy, runtime.
2. Under each stage, write one security check that exists today. Leave it blank if there is none.
3. Under each stage, write one check that is missing.
4. Next to every check, write who owns it: developers, platform team or security team.
5. Find one check that today runs only at the end, and note how it could give feedback in the pull request instead.
6. Keep the drawing. You can compare it with the threat model you build when we look at threat modeling a CI/CD pipeline.

## Common mistakes

- **Shifting only left.** Pull request checks cannot see a base image that becomes vulnerable later, or behaviour at runtime.
- **Handing developers an untuned scanner.** Hundreds of noisy findings teach people to ignore every check.
- **Renaming the security team.** Calling one team "DevSecOps" while it still owns every finding keeps the final gate.
- **Blocking on everything.** Block on new high-severity findings and warn on the rest.
- **Slow checks in the pull request.** Move deep, slow scans to a schedule.

## Key terms

- **DevSecOps**: building security into every stage of delivery, owned by the people closest to each stage.
- **Final gate**: a single security review at the end, before release.
- **Shift left**: moving checks earlier, toward the developer.
- **Shift everywhere**: placing the right check at every stage, including build, deploy and runtime.
- **Pre-commit hook**: a check that runs on the developer's machine before a commit is created.
- **Platform team**: the team that builds and runs the shared pipeline, runners and default gates.
- **Fast feedback**: quick, specific results in the pull request that say how to fix a problem.
