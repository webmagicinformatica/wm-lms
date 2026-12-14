# Rapid review, domains 3, 4 and 5: the traps

You are close to the exam. You can write a composite action, register a runner and lock down a token. Yet a question still offers two answers that both look right. Usually one of them rests on a belief that sounds true but is not. This review collects those beliefs for three GH-200 domains: author and maintain actions (D3), manage GitHub Actions for the enterprise (D4), and secure and optimize automation (D5).

## How to use this review

Each table has two columns. **The trap** is the wrong belief that a distractor option is built from. **The fact** is what GitHub actually does.

1. Cover the fact column.
2. Read each trap and say the fact out loud.
3. Mark every trap you hesitate on and add it to your gap list.

Give runner management and action metadata extra time. These are the two areas candidates most often under-study.

## Authoring actions (D3)

| The trap | The fact |
|---|---|
| A Docker container action runs on any runner | Docker container actions need Linux runners |
| JavaScript actions are Linux only | JavaScript actions run on Linux, Windows and macOS |
| `author` is required in `action.yml` | The required fields are `name`, `description` and `runs`; `author` is optional |
| A `run` step in a composite action gets a default shell | Every `run` step in a composite action needs its own `shell` key |
| `@v1` always points at the same code | `v1` is a major version tag that the author moves to the newest release in that major version |
| Any repository can list an action on the Marketplace | The action must be in a public repository, one action per repository, with its metadata file at the root and a unique name |

`runs.using` tells GitHub the action type: a Node.js runtime such as `node20` or `node24` for JavaScript, `docker` for container actions, and `composite` for composite actions. A composite action runs wherever its steps can run.

## Runners (D4)

| The trap | The fact |
|---|---|
| Self-hosted runners belong to one repository only | You can register them at the repository, organization or enterprise level |
| A job runs on a runner that has any one of its `runs-on` labels | The runner must have every label listed |
| Runner groups assign labels | Runner groups control which repositories can use a set of runners |
| Self-hosted runners are fine for public repositories | A pull request from a fork could run untrusted code on your machine |
| A self-hosted runner starts each job clean | A normal runner keeps state between jobs; an ephemeral runner takes one job and is then removed |

## Policies, secrets and templates (D4)

| The trap | The fact |
|---|---|
| A repository can allow an action its organization blocks | Policies flow down: the enterprise limits organizations, and organizations limit repositories |
| "Verified creator" means created by GitHub | These are separate choices: GitHub-created actions, verified creators, and patterns you list |
| An organization secret reaches every repository | Its access policy is all repositories, private repositories, or selected repositories |
| An organization secret overrides a repository secret | The lowest level wins: environment, then repository, then organization |
| Organization templates are stored in each repository | They live in `workflow-templates/` in the organization's `.github` repository, each with a matching `.properties.json` file |
| A template stays in sync with its source | A template is copied into the new repository; a reusable workflow is called |

Actions policies can also require actions to be pinned to a full commit SHA. Check the current documentation for where that setting appears at each level.

## Security (D5)

| The trap | The fact |
|---|---|
| `GITHUB_TOKEN` is a long-lived key | GitHub creates it for each job, and it expires when the job ends |
| Listing one permission keeps the defaults for the rest | Every permission you do not list is set to `none` |
| `id-token: write` gives write access to the repository | It only lets the job request an OIDC token |
| A tag such as `@v4` is an immutable pin | Only a full-length commit SHA is immutable |
| Pinned SHAs must be updated by hand | Dependabot, with the `github-actions` ecosystem, can update them |
| Workflows from fork pull requests get your secrets | Secrets other than `GITHUB_TOKEN` are not passed, and the token is read-only |
| Attestations need no extra permissions | `actions/attest-build-provenance` needs `id-token: write` and `attestations: write` |

For OIDC (OpenID Connect), the cloud side decides what to trust. In Microsoft Entra ID that is a federated credential. In AWS it is an IAM role trust policy. Tie the trust to a subject claim for one branch or environment, for example `repo:my-org/octo-app:environment:production`.

To check an artifact attestation from a terminal:

```bash
gh attestation verify ./app.tgz --owner my-org
```

If the file matches an attestation from that owner, the command reports a successful verification. Otherwise it fails. Which plans and repository types support attestations can change, so check the current documentation.

## Worked example: fixing script injection

This step is unsafe. GitHub substitutes the expression into the script before the shell starts, so a crafted issue title becomes shell code:

```yaml
- name: Unsafe
  run: echo "New issue: ${{ github.event.issue.title }}"
```

The safe version passes the value through `env:`. The shell then reads it as data:

```yaml
on:
  issues:
    types: [opened]
permissions:
  contents: read

jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - name: Print the issue title safely
        env:
          TITLE: ${{ github.event.issue.title }}
        run: echo "New issue: $TITLE"
```

The top-level `permissions` block also keeps the token read-only, which limits damage if something else goes wrong.

## Try it

1. Cover the fact column of each table and answer every trap out loud. Note the ones you miss.
2. In your practice repository, open **Settings > Actions > General**. Find the actions permissions setting and, under **Workflow permissions**, note whether the default `GITHUB_TOKEN` is read-only or read and write. Change nothing.
3. Open each file in `.github/workflows/` and search for `${{ github.event` inside a `run:` line. For each one, write down how you would move it into `env:`.
4. Add every trap you missed to your gap list, so you can check it again after the mock exam.

You only read settings and files, so there is nothing to clean up.

## Exam tips

- A scenario that mentions Windows or macOS runners rules out a Docker container action. Look for JavaScript or composite.
- "Fewest permissions" points to a `permissions` block that lists every scope the job needs, and nothing more.
- "No stored cloud credentials" points to OIDC with `id-token: write` and a trust tied to a branch or environment.
- "Cannot change after review" points to pinning by full commit SHA, not a version tag.
- In policy questions, the most restrictive higher level wins. In secret questions, the lowest level wins.

## Key terms

- **Major version tag**: a tag such as `v1` that the action author moves to the newest compatible release.
- **Runner group**: a set of self-hosted runners with a list of repositories allowed to use them.
- **Ephemeral runner**: a self-hosted runner that takes one job and is then removed.
- **Access policy**: the setting that decides which repositories can read an organization secret.
- **Subject claim**: the part of an OIDC token that names the repository and branch or environment, used by the cloud trust.
- **Artifact attestation**: a signed record of where and how a build was made, checked with `gh attestation verify`.
- **Script injection**: untrusted input turning into code because an expression is substituted into a script.
