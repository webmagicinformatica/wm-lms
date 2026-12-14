# Content exclusions: what they block, where to set them and their limits

Picture a repository with two sensitive parts: a configuration file that lists internal hostnames, and a folder of scripts your security team treats as private. Your developers use Copilot every day. You want Copilot to ignore those files completely. That means no suggestions inside them, and no use of their content when Copilot answers questions about other files. Content exclusion is the setting that does this.

## What content exclusion is

Content exclusion is a list of files and paths that Copilot must ignore. When a file matches the list:

- Copilot offers no inline code completions in that file.
- Copilot does not use the file's content as context for completions in other files.
- Copilot Chat does not use the file's content when it builds an answer.

Think of it as a "do not read" sign on a folder. Copilot respects the sign, but the sign is not a lock. The file stays in the repository, in Git history and on disk. Anyone with read access can still open it.

## Who can use it

Content exclusion is a feature of **Copilot Business** and **Copilot Enterprise**. Personal plans do not offer it. Exclusions apply to people who get their Copilot seat from the organization or enterprise that configured them. The documentation explains the exact scope of each level.

## Where to set exclusions

| Level | Who configures it | Where | Scope |
|---|---|---|---|
| Repository | Repository admins | Repository **Settings > Copilot > Content exclusion** | Paths inside that one repository |
| Organization | Organization owners | Organization **Settings > Copilot > Content exclusion** | Rules for named repositories, or for all repositories |
| Enterprise | Enterprise owners | The enterprise's Copilot settings (see the current docs for the exact page) | Rules across the enterprise |

GitHub sometimes moves pages in its settings menus. If a page has moved, search GitHub Docs for "content exclusion".

## Writing path patterns

At the repository level, the **Paths to exclude in this repository** box takes a list of paths. You write one path per line, and each line starts with a dash. Patterns use wildcard (fnmatch-style) matching.

```yaml
# Paths to exclude in this repository
- "/config/secrets.py"
- "/scripts/**"
- "*.env"
- "secret*"
```

- A leading `/` means the path starts at the repository root. So `/config/secrets.py` matches exactly one file.
- `**` matches everything below a folder. So `/scripts/**` covers every file under `scripts`.
- A pattern without a leading `/` matches anywhere in the repository. `*.env` matches any file whose name ends in `.env`. `secret*` matches any file whose name starts with `secret`.

At the organization level, each rule starts with a **repository reference**, and its paths follow underneath:

```yaml
"*":
  - "**/.env"

octo-app:
  - "/config/**"

https://github.com/my-org/payments.git:
  - "secrets.json"
```

- `"*"` applies the rule to every repository.
- A plain name such as `octo-app` means the repository with that name in your organization.
- A full Git URL points to a repository by its exact address. The documentation also shows URL forms with wildcards, and forms for repositories hosted outside GitHub.

## What happens in the editor

Your editor does not see a change straight away. It fetches exclusion settings from GitHub, so new rules apply after a delay. The current documentation says how long this can take. Reloading the editor window usually picks up changes sooner. In VS Code, run **Developer: Reload Window** from the Command Palette.

Once the rules apply, open an excluded file in VS Code. The Copilot icon in the status bar changes to show that Copilot is disabled for that file, and no ghost text appears as you type. If you ask Chat about the file, Copilot does not use its content.

## Limits to know

- **It is not access control.** Exclusion does not hide a file from people, and it does not remove the file from Git history.
- **It is not applied everywhere.** Support differs between editors and between features. GitHub's documentation has listed some agent features and Copilot CLI as not applying content exclusions. Check the current list before you rely on exclusion for a given tool.
- **Indirect information can still appear.** The documentation notes that Copilot may use semantic information from an excluded file, such as type information, when your IDE provides it inside a file that is not excluded.
- **It does not replace a secret store.** Real secrets should never be committed. Keep them in a secrets manager or in your CI system's secrets, and treat exclusion as one extra layer of protection.

## Worked example

An organization owner adds this rule on the organization's Content exclusion page:

```yaml
octo-app:
  - "/config/secrets.py"
```

1. A developer already has `octo-app` open in VS Code. For a short time they still see suggestions in `config/secrets.py`, because the editor has not fetched the new settings yet.
2. They reload the window. The Copilot status icon now shows that Copilot is disabled in `config/secrets.py`, and no ghost text appears.
3. In `app.py` they still get completions, but none of them draw on the contents of `config/secrets.py`.
4. A teammate with read access to the repository can still open and read `config/secrets.py`. The exclusion changed what Copilot reads. It did not change who can read the file.

## Try it

You need admin access to a repository in an organization with Copilot Business or Copilot Enterprise. If you start a trial for this, check the current pricing page first. Cancel the trial afterwards so that it does not turn into a paid plan.

1. In the repository, create the file `config/local_settings.py` with a placeholder line such as `API_BASE = "https://api.example.com"`. Commit it.
2. Open the repository's **Settings > Copilot > Content exclusion** page.
3. In **Paths to exclude in this repository**, enter `- "/config/local_settings.py"` and select **Save**.
4. Open the repository in VS Code or a Codespace. Sign in with an account that has a Copilot seat from that organization. Run **Developer: Reload Window**.
5. Open `config/local_settings.py`. Check that the Copilot status icon shows Copilot is disabled for this file, and that no ghost text appears as you type.
6. Open another file and confirm that completions still work there.
7. Clean up: remove the path from **Paths to exclude in this repository** and save. Delete `config/local_settings.py`. Stop the Codespace if you used one.

## Exam tips

- Content exclusion needs Copilot Business or Copilot Enterprise. Personal plans do not have it.
- Know the three levels: repository, organization and enterprise. Organization rules choose repositories with a reference: `"*"`, a repository name or a Git URL.
- An excluded file gets no completions, and its content is not used as context for completions or Chat.
- If a new exclusion seems to be ignored, the likely cause is the delay before the editor picks up settings. Reloading the window helps.
- Exclusion is not a security boundary, and some features and editors do not apply it.

## Key terms

- **Content exclusion**: a setting that tells Copilot to ignore matching files.
- **Path pattern**: a wildcard path, such as `/scripts/**` or `*.env`, that selects files.
- **Repository reference**: the key in an organization rule that says which repositories its paths apply to.
- **Context**: the code and text Copilot gathers to build a prompt.
- **Ghost text**: the grey inline suggestion that appears as you type.
