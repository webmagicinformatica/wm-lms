# action.yml metadata and folder structure

You have the same few setup steps in several workflows, and you want to package them as one action. Before you write any code, GitHub needs to know four things: what the action is called, what it takes in, what it gives back and how to start it. All of that lives in one metadata file, `action.yml`.

## What the metadata file does

Every action has a metadata file named `action.yml` or `action.yaml`, written in YAML. This is true for all three action types. When a workflow step says `uses:`, the runner finds this file and reads it. From the file, the runner learns:

- what the action is called and what it does
- which inputs it accepts and which outputs it sets
- what type of action it is, and how to start it
- how it should look on GitHub Marketplace

If the file is missing or invalid, the runner can't run the action.

## The fields

| Key | Required | What it holds |
|---|---|---|
| `name` | Yes | The action's name, shown in the UI and on Marketplace |
| `description` | Yes | A short sentence on what the action does |
| `author` | No | Who wrote the action |
| `inputs` | No | Values a workflow passes in with `with:` |
| `outputs` | No | Values the action returns to later steps |
| `runs` | Yes | The action type and how to start it |
| `branding` | No | Icon and colour for the Marketplace listing |

## The runs block for each type

The `using` key under `runs` decides the action type. Each type then needs one more key.

```yaml
# JavaScript action
runs:
  using: node24
  main: dist/index.js
```

```yaml
# Docker container action
runs:
  using: docker
  image: Dockerfile
```

```yaml
# Composite action
runs:
  using: composite
  steps:
    - run: echo "Hello"
      shell: bash
```

- **JavaScript**: `using` names a Node runtime, such as `node20` or `node24`. The `main` key points to the file to run. Optional `pre` and `post` keys run scripts before and after it. Node runtimes are retired over time, so check the current GitHub documentation for the supported values.
- **Docker container**: `using: docker`, plus `image`. The image is either a path to a `Dockerfile` in the action or a published image written as `docker://<image>`. Optional `args`, `env` and `entrypoint` keys customise the container.
- **Composite**: `using: composite`, plus a `steps` list of ordinary workflow steps. Every `run` step in that list needs a `shell` key.

## Inputs and outputs

Each input has an ID (its key) and a `description`. Two keys are optional: `required`, which tells callers whether they must supply the input, and `default`, the value used when a caller leaves it out.

How the action reads an input depends on its type:

- **JavaScript**: `core.getInput()` from the `@actions/core` toolkit.
- **Docker container**: an environment variable named `INPUT_` followed by the input ID in upper case, or a value passed in through `args`.
- **Composite**: the `inputs` context, for example `${{ inputs.who-to-greet }}`.

Outputs are declared with an ID and a `description`. A JavaScript or Docker action sets the output from its code while it runs. A composite action has one extra rule: each output also needs a `value` that maps it to the output of one of its steps.

## Worked example

Here is a complete metadata file for a small composite action. It greets someone and returns the time of the greeting.

```yaml
name: Hello greeter
description: Greets someone and returns the time
inputs:
  who-to-greet:
    description: Who to greet
    required: false
    default: World
outputs:
  time:
    description: Time of the greeting
    value: ${{ steps.greet.outputs.time }}
runs:
  using: composite
  steps:
    - id: greet
      shell: bash
      env:
        WHO: ${{ inputs.who-to-greet }}
      run: |
        echo "Hello $WHO"
        echo "time=$(date -u +%T)" >> "$GITHUB_OUTPUT"
branding:
  icon: check-circle
  color: green
```

Walk through it from the top:

1. `name` and `description` are the two required text fields.
2. `who-to-greet` is an optional input with a default of `World`.
3. The `time` output has a `value` that reads the `time` output of the step whose `id` is `greet`.
4. `runs` sets `using: composite`. The one step has `shell: bash`, passes the input through an environment variable rather than placing it straight into the script, prints the greeting and writes `time` to the `GITHUB_OUTPUT` file.
5. `branding` picks an icon and a colour. Icons come from the Feather icon set, and colours come from a small fixed list; check the documentation for the allowed values.

## Where the action lives

| | Its own repository | Same repository |
|---|---|---|
| Location of `action.yml` | The repository root | By convention `.github/actions/<name>/action.yml` |
| How a step calls it | `uses: owner/repo@v1` (owner, repo and a ref) | `uses: ./.github/actions/<name>` (a path) |
| Best for | Sharing and versioning with tags; the form GitHub Marketplace expects | Steps only this repository needs |
| Watch out for | Choosing and maintaining version tags | The repository must be checked out first |

A local action is read from the runner's workspace. If the job has no checkout step before it, the runner can't find the action file and the step fails.

This workflow calls the local action from the worked example:

```yaml
name: Hello local action
on: workflow_dispatch
jobs:
  greet:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - id: hello
        uses: ./.github/actions/hello
        with:
          who-to-greet: Asha
      - run: echo "Greeted at ${{ steps.hello.outputs.time }}"
```

The last step reads the action's output through the `steps` context, the same way you read any other step's output.

## Try it

1. In a test repository you own on a free GitHub account, select **Add file > Create new file**.
2. Name the file `.github/actions/hello/action.yml`, paste the worked example, and commit to `main`.
3. Create another file named `.github/workflows/hello.yml`, paste the caller workflow, and commit to `main`.
4. Open the **Actions** tab, select **Hello local action**, then **Run workflow**.
5. Open the run and expand the steps. You should see `Hello Asha` and then a line starting `Greeted at` followed by a time.
6. Edit the workflow, delete the checkout step, and run it again. The step that uses the local action fails because the action file can't be found. Put the checkout step back.
7. Clean up: delete both files, or delete the test repository if you created it for this.

## Exam tips

- `name`, `description` and `runs` are the required top-level keys. `inputs`, `outputs`, `author` and `branding` are optional.
- Know the `using` values: a Node runtime such as `node20` or `node24` with `main`, `docker` with `image`, and `composite` with `steps`.
- In a composite action, every `run` step needs `shell`, and every output needs a `value`.
- A local action is called with a path starting `./` and needs a checkout step earlier in the job.
- `branding` only changes how the action looks on Marketplace; it doesn't change how it runs.

## Key terms

- **Metadata file**: `action.yml` or `action.yaml`, the file that describes an action to the runner.
- **`runs.using`**: the key that sets the action type and its runtime.
- **Local action**: an action stored in the same repository as the workflow that uses it, called by path.
- **Input ID**: the key under `inputs`, which callers set with `with:`.
- **Branding**: the icon and colour shown for an action on GitHub Marketplace.
