# Welcome: what you will automate, and how this course maps to GH-200

Picture a small change to a web API. You push it, and a few minutes later it has been tested, packaged as a container image and deployed to the cloud. The only thing you did by hand was click **Approve**. That is the pipeline you will build with GitHub Actions, one piece at a time.

This page is your map. It shows what you will automate, how the labs are set up, what a free GitHub account covers, and how the topics line up with GH-200, the GitHub Actions certification exam.

## What you will build

Everything starts from a sample app. It is a small Node.js API that already has tests. You fork it, which means you make your own copy on GitHub, and then you grow its pipeline step by step:

1. **Test.** Every push and pull request runs lint and tests automatically. Later, the tests run against a real Postgres database and across a small matrix of Node.js versions and operating systems.
2. **Build.** When a change is merged, the workflow builds the app.
3. **Image.** The workflow packages the app as a container image and pushes it to GitHub Container Registry (GHCR). Each image is tagged with the commit SHA, so you always know which commit it came from.
4. **Deploy.** The pipeline waits for a required reviewer to approve. Then it deploys to Azure App Service. It signs in with OpenID Connect (OIDC), which uses a short-lived token instead of a stored cloud password.

Along the way, you also add three things:

- a Terraform plan that comments on pull requests
- an artifact attestation, which is a signed record of where the build came from
- a release created from a version tag

## Worked example: the shape of the finished pipeline

The final pipeline has many details. Its skeleton, though, is just jobs that wait for each other with `needs`. This placeholder workflow shows that order. Each job only prints a message, so it is safe to run in any repository:

```yaml
name: Pipeline preview
on: workflow_dispatch
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Lint and tests run here"
  build-image:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - run: echo "Build the image and push it to GHCR here"
  deploy:
    needs: build-image
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deploy after approval here"
```

If you run it from the Actions tab, the run page draws three boxes in a line: `test`, then `build-image`, then `deploy`. If `test` fails, the later jobs are skipped. You don't need to run it now. As you learn each topic, you replace each `echo` with real steps.

## The route through the topics

| Topic | What you will be able to do |
|---|---|
| Your first workflow | Explain events, workflows, jobs, steps and runners, and create a workflow in the browser |
| Triggers and events | Run workflows on the right branches, paths and schedules, or from a button |
| Workflow structure | Order jobs, write conditions and expressions, and use service containers |
| Passing data | Use outputs, artifacts, caching and job summaries |
| Matrix builds and runners | Test across versions and operating systems, and choose hosted or self-hosted runners |
| Reuse | Pin Marketplace actions, call reusable workflows and share templates |
| Building actions | Write, version and publish your own actions |
| Secrets and security | Scope secrets and tokens, deploy with OIDC and avoid script injection |
| Real pipelines | Push images to GHCR, run Terraform and create releases |
| Troubleshooting and cost | Diagnose failed runs and cut wasted minutes |
| Organization and enterprise | Set policies, rulesets and runner groups, and audit activity |
| Capstone | Ship the sample app end to end |

## How the labs work

Most topics end with a guided lab. All labs fit a free GitHub account.

- **GitHub web UI.** Most labs happen in the browser. They give exact menu paths and the values to type.
- **GitHub Codespaces.** A few labs use Codespaces, a development environment that runs in your browser. The free monthly hours for a personal account are enough for these labs.
- **Azure.** The deployment lab needs a free Azure account and uses the free F1 tier of App Service.
- **Clean up.** Every lab ends with a clean-up step, so nothing keeps running after you finish.

## Actions minutes on a free account

GitHub Actions runs your jobs on machines called **runners**. GitHub-hosted runners are measured in minutes, and the rules depend on the repository:

- **Public repository:** standard GitHub-hosted runners are free. This is why the labs keep your fork public.
- **Private repository:** jobs use the minutes included with your plan each month. Windows and macOS runners use those minutes faster than Linux runners.
- **Larger runners**, with more CPU and memory, are billed even for public repositories. The labs don't use them.
- **Artifact storage** for private repositories also counts against an included amount.

The exact included minutes and storage change over time, so check the current GitHub Actions billing documentation and pricing page. You can see your own usage in the billing area of your account settings.

## How the topics map to GH-200

The official GH-200 study guide on Microsoft Learn groups the skills into five domains:

| Domain | Weight in the study guide | Where you meet it |
|---|---|---|
| Author and manage workflows | 20-25% | Triggers, structure, expressions, outputs |
| Consume and troubleshoot workflows | 15-20% | Reading runs and logs, re-runs, diagnosing failures |
| Author and maintain actions | 15-20% | Building, versioning and publishing actions |
| Manage GitHub Actions for the enterprise | 20-25% | Runners, organization secrets, policies, auditing |
| Secure and optimize automation | 10-15% | Tokens, OIDC, script injection, cost |

GitHub updates this guide often. Check the current version on Microsoft Learn before you book the exam.

## Try it

1. Sign in to GitHub. If you don't have an account, create a free personal account.
2. Open your profile picture menu, choose **Settings**, then open the billing section of the sidebar. Find the usage for **Actions** and note what your plan includes. If the menu has moved, search the GitHub docs for "GitHub Actions billing".
3. In the same area, find the usage for **Codespaces**.
4. Open the GH-200 study guide on Microsoft Learn and read the list of skills measured.
5. If you plan to do the deployment lab, check that you can sign in to a free Azure account.

Nothing to clean up: you only looked at settings and pages.

## Common mistakes

- Making the lab fork private, and then using up included minutes without noticing.
- Choosing Windows or macOS runners when Linux would do. In private repositories, they use included minutes faster.
- Leaving a Codespace running or skipping the Azure clean-up step after a lab.
- Studying from an old copy of the GH-200 skills list instead of the current study guide.

## Key terms

- **Workflow:** an automated process defined in a YAML file in your repository.
- **Runner:** the machine that runs a job in a workflow.
- **Pipeline:** the chain of stages from a code change to a running deployment, here test, build, image and deploy.
- **GHCR:** GitHub Container Registry, where your container images are stored.
- **OIDC:** OpenID Connect, a way for a workflow to sign in to a cloud with a short-lived token instead of a stored password.
- **GH-200:** the GitHub Actions certification exam.
