# What next: the GH-200 exam, AZ-400, and DevSecOps

You now have a pipeline that tests every pull request, pushes a container image and deploys to the cloud without a stored key. That is a real, useful skill. The next question is where to take it. There are three common paths: go **deeper** with the GH-200 exam, go **wider** with AZ-400, or go **safer** with DevSecOps. These notes explain what each path covers, how it builds on what you have done, and how to choose.

## Where you are now

Your capstone pipeline already proves a lot:

- **Pull request checks:** lint, tests against a Postgres service container, and a small matrix.
- **Image build:** on merge, an image goes to GitHub Container Registry (GHCR), tagged with the commit SHA.
- **Infrastructure:** a Terraform plan appears as a pull request comment, and the apply waits behind an environment.
- **Deployment:** production deploys use OIDC (OpenID Connect, short-lived tokens instead of stored cloud keys) behind a required reviewer.
- **Supply chain:** the build is attested, and a version tag cuts a GitHub Release with generated notes.

All three paths build on these skills. None of them starts from zero.

## Three paths at a glance

| Path | Direction | What it focuses on | Good fit if |
|---|---|---|---|
| GH-200 | Deeper | GitHub Actions in full, including enterprise management | Your work is mostly on GitHub |
| AZ-400 | Wider | DevOps across Azure DevOps and GitHub | Your team runs on Azure |
| DevSecOps | Safer | Security built into every pipeline stage | You work under audits or handle sensitive data |

## Path 1: the GH-200 exam

GH-200 is the GitHub Actions certification exam. It is delivered through Microsoft Learn, and its official study guide lists five skill domains:

1. Author and manage workflows
2. Consume and troubleshoot workflows
3. Author and maintain actions
4. Manage GitHub Actions for the enterprise
5. Secure and optimize automation

Each domain maps to topics you have already worked through: triggers, contexts and expressions for authoring; logs, debug re-runs and the REST API for troubleshooting; composite, JavaScript and Docker actions for building actions; policies, runner groups and the audit log for the enterprise; and least-privilege permissions, OIDC and caching for security and optimisation.

The **GH-200 prep course** builds on these lessons. It walks through the domains one at a time, revisits the areas learners tend to use least (often the enterprise domain, because personal accounts don't need it), and gives you timed, scenario-style practice questions.

Before you book the exam, read the current study guide on Microsoft Learn. GitHub updates it often, and the domain weights, the skills listed and the exam details can change. The guide is the only reliable source for what is tested.

## Path 2: the AZ-400 exam

AZ-400 is Microsoft's exam for the **DevOps Engineer Expert** certification. It is wider than one tool. Along with GitHub Actions it covers Azure Pipelines, source control strategy, work tracking and collaboration, package management, security and compliance, and monitoring.

The expert certification also expects you to hold an associate-level Azure certification. Check the current requirements on Microsoft Learn before you plan your study.

AZ-400 is a good fit if your team deploys to Azure, or uses Azure DevOps and GitHub side by side.

## Path 3: DevSecOps

DevSecOps means security is part of every stage of delivery, not a check at the end. You already practise some of it:

- least-privilege `permissions` blocks and a short-lived `GITHUB_TOKEN`
- OIDC instead of stored cloud keys
- third-party actions pinned to a full commit SHA
- passing untrusted input through `env:` to avoid script injection
- artifact attestations you can verify

The next layer adds:

- **code scanning:** static analysis that finds risky patterns in your source code
- **dependency review:** flagging vulnerable packages before they merge
- **secret scanning:** catching keys and tokens committed by mistake
- **container image scanning:** checking the image for known vulnerabilities
- **a software bill of materials (SBOM):** a list of everything inside each build

Some GitHub security features for private repositories need a paid licence. Check the current pricing page before you plan a rollout.

## A worked example: three learners choose

- **Asha** is applying for roles where the next employer runs everything on GitHub. GH-200 first proves exactly what she has built.
- **Ravi**'s team deploys to Azure with Azure Pipelines and some GitHub repositories. AZ-400 matches his daily work.
- **Mei** works on a payments team that must pass security audits. DevSecOps comes first for her.

The paths also stack. Many people take GH-200 first, because what it tests also appears in part of AZ-400, and then add security practices. There is no wrong order. Pick the path that matches the work in front of you, and the others become easier afterwards.

## Try it

1. Open the official GH-200 study guide on Microsoft Learn.
2. Go through each listed skill and mark it **confident**, **needs review** or **new**.
3. For each "needs review" item, write down the topic name to revisit (for example "runner groups" or "reusable workflows").
4. In your capstone repository, create a file named `NEXT-STEPS.md` with your chosen path, your review list and a target date.
5. Commit it to a branch and open a pull request, so your CI runs one more time.
6. Clean up: close the pull request and delete the branch if you don't want to keep the file.

## Common mistakes

- Booking an exam before reading the current study guide, then studying an old skills list.
- Memorising limits and numbers instead of practising "what happens if" scenarios.
- Skipping the enterprise topics because a personal account never needed them.
- Treating DevSecOps as one tool to install rather than a habit at every stage.
- Expecting AZ-400 to be about GitHub only. It also covers Azure DevOps and wider practices.

## Key terms

- **GH-200:** the GitHub Actions certification exam, with five skill domains.
- **AZ-400:** Microsoft's exam for the DevOps Engineer Expert certification.
- **DevSecOps:** building security into every stage of software delivery.
- **Study guide:** the official, regularly updated list of skills an exam measures.
- **Code scanning:** automated static analysis of source code for vulnerabilities.
- **SBOM:** a software bill of materials, listing the components inside a build.
