# Build a Docker container action

Some steps need a tool that the runner does not have, at an exact version, with its own system libraries. You could install it in a `run:` step on every run. That is slow, and the versions drift over time. A Docker container action packages your code and its whole toolchain into an image, so every run gets the same environment.

## What a Docker container action is

An action is a reusable step that a workflow calls with `uses:`. There are three types: JavaScript, composite and Docker container. A Docker container action:

- packages your code together with its **toolchain**: operating system libraries, a language runtime and tools;
- is declared with `runs.using: 'docker'` in its metadata file, `action.yml`;
- gets its image from a `Dockerfile` in the action's folder, which the runner builds, or from a prebuilt image in a registry, which the runner pulls;
- runs **only on runners with a Linux operating system**. A self-hosted runner must also have Docker installed.

Because your code runs inside the image, you can write it in any language you can put in an image: shell, Python, Go and so on.

## How it works

When a job reaches a step that uses a container action, the runner:

1. builds the image from the Dockerfile, or pulls the prebuilt image;
2. starts a container from that image;
3. mounts the job's workspace into the container, so the action can read the files the job checked out;
4. runs the image's **entrypoint** (the program that runs when the container starts) and passes it the `args` from `action.yml`;
5. reads any outputs the script wrote as `name=value` lines to the file named in `GITHUB_OUTPUT`, exactly as for a `run:` step.

Inputs are also passed as environment variables named `INPUT_` plus the input name in capitals. A hyphen in the name stays a hyphen, which most shells cannot read as a variable name, so passing inputs through `args` is often simpler.

## The runs keys for a container action

| Key | What it does |
|---|---|
| `using` | Must be `'docker'` |
| `image` | A path to a Dockerfile, relative to `action.yml`, or a prebuilt image written as `docker://<image>` |
| `args` | A list of arguments passed to the entrypoint; they replace any `CMD` in the Dockerfile |
| `entrypoint` | Optional; replaces the Dockerfile's `ENTRYPOINT`, useful when one image serves several actions |
| `env` | Optional environment variables for the container |
| `pre-entrypoint`, `post-entrypoint` | Optional scripts that run before and after the main entrypoint |

Check the official GitHub documentation on metadata syntax for actions for the full list.

## Worked example

This small action greets someone and returns the time of the greeting. It lives in `.github/actions/hello-docker/` in the same repository as the workflow.

`action.yml`:

```yaml
name: 'Hello Docker'
description: 'Greets someone and records the time'
inputs:
  who-to-greet:
    description: 'Who to greet'
    required: true
    default: 'World'
outputs:
  time:
    description: 'The time of the greeting'
runs:
  using: 'docker'
  image: 'Dockerfile'
  args:
    - ${{ inputs.who-to-greet }}
```

`Dockerfile`:

```dockerfile
FROM alpine:3.20
COPY entrypoint.sh /entrypoint.sh
ENTRYPOINT ["sh", "/entrypoint.sh"]
```

`entrypoint.sh`:

```sh
echo "Hello $1"
echo "time=$(date)" >> "$GITHUB_OUTPUT"
```

The Dockerfile starts from a small Linux base image, copies the script in and sets the entrypoint to run it with `sh`. The `args` list passes the input as the script's first argument, `$1`. The script prints the greeting and writes the time to the output file.

A workflow that uses it checks out the repository first, so the action's files are present, then points `uses:` at the action's folder:

```yaml
name: Hello Docker action
on:
  push:
  workflow_dispatch:
jobs:
  hello:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - id: hello
        uses: ./.github/actions/hello-docker
        with:
          who-to-greet: 'Asha'
      - run: echo "Greeted at ${{ steps.hello.outputs.time }}"
```

## Limits and trade-offs

| | Docker container action | JavaScript action |
|---|---|---|
| Runner OS | Linux only | Linux, Windows and macOS |
| Start-up | Builds or pulls an image first | Starts straight away |
| Language | Anything in the image | JavaScript (or TypeScript compiled to JavaScript) |
| Toolchain | Brings its own, versions you control | Uses the Node runtime on the runner |

- **Speed.** A Dockerfile is built on every run, which takes time. A prebuilt image, for example `image: 'docker://ghcr.io/my-org/hello-docker:v1'`, skips the build and usually starts faster.
- **User.** GitHub's documentation says not to use a `USER` instruction: the action must run as the default Docker user (root) to access the workspace.
- **Working directory.** GitHub recommends avoiding `WORKDIR`; the runner sets the working directory to the workspace.
- **Execute permission.** If the entrypoint calls the script directly, the file needs execute permission, and a missing permission is a common reason container actions fail. Calling it through `sh`, as above, avoids this.

## Try it

1. In GitHub, create a new repository named `docker-action-lab` with a README.
2. Choose **Add file > Create new file**, name it `.github/actions/hello-docker/action.yml`, paste the `action.yml` above and commit to `main`.
3. In the same way, create `.github/actions/hello-docker/Dockerfile` and `.github/actions/hello-docker/entrypoint.sh` with the contents above.
4. Create `.github/workflows/hello.yml` with the workflow above and commit.
5. Open the **Actions** tab and the newest run. Expand the action step: you should see the image being built, then `Hello Asha`. The last step prints the time.
6. Edit the workflow, change `runs-on` to `windows-latest` and commit. The action step fails with an error saying container actions need a Linux runner.
7. Clean up: in the repository, go to **Settings > General**, scroll to the bottom and delete the repository.

## Exam tips

- `runs.using: 'docker'` with `image` set to a Dockerfile path or a `docker://` image marks a Docker container action.
- Container actions run on Linux runners only. For Windows or macOS jobs, choose a JavaScript or composite action.
- `args` are passed to the entrypoint and replace `CMD`; `runs.entrypoint` replaces the Dockerfile's `ENTRYPOINT`.
- A prebuilt image avoids building on every run, so it usually starts faster than a Dockerfile.
- Do not use `USER` in the Dockerfile, and avoid `WORKDIR`.

## Key terms

- **Docker container action**: an action whose code runs inside a container started from an image.
- **Image**: a packaged file system with an operating system, runtime and tools, built from a Dockerfile.
- **Dockerfile**: a text file of instructions for building an image.
- **Entrypoint**: the program that runs when a container starts.
- **args**: the list of arguments in `action.yml` that the runner passes to the entrypoint.
- **Workspace**: the job's working folder, mounted into the container.
