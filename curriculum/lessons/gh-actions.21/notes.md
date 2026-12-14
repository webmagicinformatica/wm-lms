# GitHub-hosted runners: images, preinstalled tools and setup-* actions

Your workflow passed yesterday. Today it fails, and nobody changed the code. The log says a tool is a different version than before. Very often the cause is not your code but the machine your job ran on. This lesson shows what a GitHub-hosted runner contains, how its image changes over time, and how you pin the things that matter.

## What a GitHub-hosted runner is

A **GitHub-hosted runner** is a fresh virtual machine that GitHub creates for one job and deletes when the job ends. It starts from an **image**: a prepared operating system with many tools already installed, such as Git, Docker, compilers, cloud CLIs and several language runtimes.

The images are built in the public `actions/runner-images` repository and are updated regularly. Because every job gets a new machine, nothing you install in one job is still there in the next.

## Image labels and what "latest" means

You choose the image with the `runs-on` label.

| Label | What it gives you |
|---|---|
| `ubuntu-latest` | The Ubuntu image GitHub currently treats as the default |
| `ubuntu-24.04` | One specific Ubuntu version, pinned |
| `windows-latest` | The default Windows image (it moved to Windows Server 2025) |
| `windows-2022` | One specific Windows version, pinned |
| `macos-latest` | The default macOS image |

The `-latest` labels **move**. When GitHub points a label at a newer image, your next run gets a new operating system and new tool versions, with no change to your files. GitHub announces these moves in advance and rolls them out over a period of time, so during a migration some runs may land on the old image and some on the new one.

Images are also **retired**. The Ubuntu 20.04 image was retired, so jobs that still asked for `ubuntu-20.04` could no longer run. Pinning a version label gives you stability, but a pinned image will retire one day too.

Which image each label points to right now is listed in the README of the `actions/runner-images` repository. Check it there rather than relying on memory.

## Finding what is installed

There are three places to look:

- **The Set up job step** at the top of every job log. Expand it and find the *Runner Image* section: the image name, its version, and links to the included software and the image release notes.
- **The `actions/runner-images` repository**, which has a software list for each image and release notes for each image version.
- **Your own step**, for example `run: node --version`, when you need proof inside the run.

Hosted runners also set the environment variables `ImageOS` and `ImageVersion`, which you can print in a step.

## The toolcache

Language runtimes such as Node.js, Python, Go and Java are stored in a folder called the **toolcache**. Its path is in the `RUNNER_TOOL_CACHE` environment variable. The toolcache holds a few versions of each language, and one of them is on the `PATH` by default. That default can change when the image changes.

## setup-* actions

The `setup-*` actions (`actions/setup-node`, `actions/setup-python`, `actions/setup-java`, `actions/setup-go`, `actions/setup-dotnet`) let you choose a language version on purpose instead of taking the default.

How they work:

1. You ask for a version, for example `node-version: 22`, or point to a file with `node-version-file: .nvmrc`.
2. The action looks for that version in the toolcache. If it is there, it uses it straight away.
3. If it is not there, the action downloads it.
4. Either way, it adds that version to the `PATH`, so every later step in the job uses it.

Many setup actions can also cache dependencies. With `setup-node` you set `cache: npm`.

## Installing extra software at runtime

If the image lacks something you need, install it in a step:

- **Linux**: hosted runners give you `sudo` without a password, so `sudo apt-get install -y <package>` works.
- **Windows**: `choco install <package>` (Chocolatey is preinstalled).
- **macOS**: `brew install <package>`.

Each job starts on a fresh machine, so a runtime install costs time on **every run**. Keep these installs small. For a heavy toolchain, consider running the job in a container image that already has it.

## Larger runners

**Larger runners** are GitHub-hosted runners with more CPU and memory, and options such as GPU machines, Arm machines and static IP address ranges.

- They are available on the GitHub Team and GitHub Enterprise Cloud plans.
- An organization or enterprise admin creates them under **Settings > Actions > Runners** and controls which repositories can use them with **runner groups**.
- You target one in `runs-on` by the name the admin gave it.
- They are billed per minute, even for public repositories, and included free minutes do not apply. Check the current pricing page for rates and the documentation for current sizes.

## Worked example

This job pins the image, pins Node.js, caches npm downloads and installs one extra system package:

```yaml
name: CI
on: push
jobs:
  test:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
          cache: npm
      - run: sudo apt-get update && sudo apt-get install -y graphviz
      - run: npm ci
      - run: npm test
```

- `runs-on: ubuntu-24.04` stays on one Ubuntu version until it retires, instead of following `ubuntu-latest`.
- `setup-node` takes Node.js 22 from the toolcache or downloads it, and puts it on the `PATH`.
- `cache: npm` needs a lock file (`package-lock.json`) in the repository.
- The `apt-get` step installs a system package your tests need. If the image already has it, apt simply reports that it is already installed.

## Try it

1. In a repository you own, create `.github/workflows/runner-info.yml`:

```yaml
name: Runner info
on: workflow_dispatch
jobs:
  info:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Image: $ImageOS $ImageVersion"
      - run: node --version
      - run: ls "$RUNNER_TOOL_CACHE"
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: node --version
```

2. Commit it to the default branch.
3. Go to **Actions > Runner info > Run workflow** and start a run.
4. Open the run and expand **Set up job**. Find the *Runner Image* section and note the image name and version.
5. Compare the two `node --version` outputs: the first is the image default, the second is the version you asked for. The `ls` step lists the languages in the toolcache.
6. Clean up: delete `.github/workflows/runner-info.yml` if you don't want to keep it.

## Exam tips

- `ubuntu-latest`, `windows-latest` and `macos-latest` move to newer images over time. Pin a version label such as `ubuntu-24.04` for predictable builds, and remember pinned images also retire.
- To find preinstalled software, check the **Set up job** log or the `actions/runner-images` repository.
- `setup-*` actions use the toolcache first, download only when the version is missing, and add it to the `PATH`.
- Larger runners need GitHub Team or Enterprise Cloud, are created by admins, are managed with runner groups, and are billed per minute even for public repositories.
- Runtime installs (`apt-get`, `choco`, `brew`) repeat on every job because each job gets a fresh machine.

## Key terms

- **Runner image**: the prepared operating system and tools a hosted runner starts from.
- **Label**: the `runs-on` value that selects an image or runner.
- **Toolcache**: the folder of preinstalled language versions, at `RUNNER_TOOL_CACHE`.
- **setup-* action**: an action that selects or downloads a language version and puts it on the `PATH`.
- **Larger runner**: a GitHub-hosted runner with more resources, configured by an organization or enterprise admin.
