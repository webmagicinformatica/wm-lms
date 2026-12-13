# Anatomy of a pipeline: triggers, jobs, stages, runners and artifacts

You open a project for the first time and find a file full of words like *stages*, *jobs*, *runners* and *artifacts*. Something runs on every commit. Where does it run, and in what order? This page gives you the handful of parts that every pipeline tool uses. Once you can name them, you can read almost any pipeline file and say what runs where.

## What a pipeline is

A **pipeline** is the whole automated process, from a change in your code to a tested build or a deployment. It is usually described in a text file, often YAML, that lives in the repository next to the code. It is made of a few parts that fit inside each other:

| Part | What it is | Example |
|---|---|---|
| Trigger | The event that starts a run | A push to `main`, a pull request, a schedule, a button |
| Stage | A group of jobs; stages run one after another | `test`, `build`, `deploy` |
| Job | A set of steps that runs on one machine | `unit-tests` |
| Step | A single command or action inside a job | `npm ci`, `npm test` |
| Runner | The machine or container that runs a job | A hosted Linux machine |
| Artifact | A file or folder a job keeps after it finishes | A test report, a packaged build |

## How a run flows

1. A **trigger** fires. For example, someone pushes a commit to the main branch, and a new pipeline run starts.
2. The pipeline runs its **stages in order**: first test, then build.
3. Inside a stage, the **jobs usually run in parallel**, on separate runners, if enough runners are free. A test stage might run unit tests and a lint check side by side.
4. If any job in a stage fails, the **later stages do not start** by default. This is the gate that stops broken code moving forward, and it protects production.
5. If everything passes, the build stage runs a package job, and that job saves its output as an **artifact**.

## Runners: where jobs run

A **runner** is the machine, or container, that picks up a job and carries out its steps. Some tools call it an **agent**. Same idea: a worker that waits for jobs.

- **Hosted runners** are provided and maintained by the service. You usually get a fresh machine for each job, and you have nothing to patch.
- **Self-hosted runners** are machines you run yourself. You choose them when you need special hardware, access to a private network, or software the hosted machines don't have. You also take on patching and security.

One detail surprises many people: each job usually starts on a **clean environment**. Files created in one job are not there in the next job, even in the same run. If a later job needs a file, you must pass it on as an artifact.

## Artifacts: what a run leaves behind

An **artifact** is a file or folder that a job saves after it runs, so it outlives the machine.

- **Later jobs** can download it. A deploy job can take the exact package the build job made, instead of building it again.
- **People** can download it too, for example a test report you want to read after a failed run.
- Artifacts are kept for a **retention period**, then deleted. You can usually change it. The default differs between tools, so check your tool's documentation.

Artifacts are often confused with a **cache**:

| Artifact | Cache |
|---|---|
| A result you want to keep, like a build or a report | Things you could rebuild, like downloaded dependencies |
| Later jobs depend on it | Only makes the next run faster |
| People can download it | If it's missing, the job still works, just more slowly |

## The same parts in different tools

The words change between tools, but the parts are the same.

| Part | GitHub Actions | GitLab CI/CD | Azure Pipelines |
|---|---|---|---|
| File | `.github/workflows/*.yml` | `.gitlab-ci.yml` | `azure-pipelines.yml` |
| Trigger | `on:` | `workflow: rules` | `trigger:`, `pr:`, `schedules:` |
| Stage | No stages keyword; order comes from `needs:` | `stages:` | `stages:` |
| Job | `jobs:` | each top-level job name | `jobs:` |
| Runner | `runs-on:` | runner chosen by `tags:` | agent chosen by `pool:` |
| Artifact | the `upload-artifact` action | `artifacts:` | pipeline artifacts |

Jenkins uses a `Jenkinsfile` with `agent` and `stages` in the same way.

## Worked example

Here is a real pipeline file. It is written for GitLab CI, but read it for the parts. It assumes a Node.js project with a `package-lock.json` and a `test` script.

```yaml
workflow:
  rules:
    - if: $CI_COMMIT_BRANCH == "main"

stages: [test, build]

unit-tests:
  stage: test
  image: node:22
  script: [npm ci, npm test]

package:
  stage: build
  image: node:22
  script: [npm ci, npm pack]
  artifacts:
    paths: ["*.tgz"]
```

Read it block by block:

- **Trigger:** `workflow: rules` runs the pipeline only for commits on the `main` branch.
- **Order:** `stages` says test first, then build.
- **Job and steps:** `unit-tests` belongs to the test stage. It runs in a Node container image on a runner, and its steps are two commands: `npm ci`, then `npm test`.
- **Artifact:** `package` belongs to the build stage. `npm pack` builds a `.tgz` package, and `artifacts` tells the runner to keep that file.

Now you can answer the key questions: what starts it, what runs, in what order, on what, and what it leaves behind.

## Try it

1. Open the repository of a public open-source project you know, in your browser.
2. Find its pipeline file: the `.github/workflows/` folder, or `.gitlab-ci.yml`, `azure-pipelines.yml` or `Jenkinsfile` at the root.
3. Find the trigger. Which events start a run?
4. Find the order. Look for `stages`, or for `needs:` if there are no stages.
5. Pick one job. Note its runner (`runs-on:`, `tags:`, `pool:` or `agent`) and list its steps.
6. Find any artifacts. What does the run leave behind?
7. Write one sentence: "On this event, it runs these jobs in this order, on these runners, and keeps these files."

Nothing to clean up: you only read files.

## Common mistakes

- Expecting a file from one job to be there in the next job. Each job usually starts clean; pass it as an artifact.
- Assuming every tool has stages. Some order jobs with dependencies such as `needs:` instead.
- Using a cache to hand a build to a deploy job. A cache can be missing; an artifact is the reliable hand-off.
- Putting slow jobs in one long stage instead of splitting independent jobs so they run in parallel.
- Forgetting that artifacts are deleted after the retention period.

## Key terms

- **Pipeline:** the whole automated process for a change, described in a file in the repository.
- **Trigger:** the event that starts a pipeline run.
- **Stage:** an ordered group of jobs; a failure stops later stages by default.
- **Job:** a set of steps that runs on one runner.
- **Step:** one command or action inside a job.
- **Runner (agent):** the machine or container that runs a job; hosted or self-hosted.
- **Artifact:** a file or folder a job saves so later jobs and people can use it.
- **Cache:** reusable files, such as dependencies, kept only to make runs faster.
