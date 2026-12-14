# Lessons from real supply-chain attacks: SolarWinds, Codecov, xz utils and tj-actions

Imagine that you review every pull request and every line of your own code, and you still ship a backdoor to your customers. This has happened more than once. In each case the attacker did not touch the code the team wrote. They changed something the team trusted and ran without checking it every time.

This page walks through four real attacks. For each one you will see how it worked, where the weak link was, and which controls would have stopped it or limited the damage. Details of these incidents are still being studied, so read the official advisories for the full timelines.

## What a supply-chain attack is

A **software supply chain** is everything that turns source code into running software: build servers, downloaded scripts, open source packages, CI actions, registries and the people who maintain them.

A **supply-chain attack** compromises one link in that chain. Every team that uses the compromised link becomes a victim, often at the same time. That reach is what makes these attacks attractive.

For each story below, ask one question: *where did a trusted input change before it ran?* That place is the weak link.

## SolarWinds: a compromised build system

SolarWinds makes Orion, IT monitoring software used by many companies and government agencies. The attack was uncovered at the end of 2020.

- Attackers got into the company's build environment.
- Malware on the build system (later named SUNSPOT) watched for Orion builds and swapped in a backdoored source file while the build ran. The backdoor was later named SUNBURST.
- The source repository stayed clean, so code review saw nothing.
- The output was signed with the company's real certificate and shipped as a normal update.

**Weak link:** the build system itself. Signing did not help, because the backdoor was added before signing.

**Controls it points to:** isolated, short-lived build environments; tight access to build infrastructure; and provenance that records what was built, from which source, by which process. Rebuilding and comparing outputs would also show a mismatch.

## Codecov: a modified script that sent CI secrets out

Codecov is a code coverage service. Many pipelines downloaded its Bash uploader script with `curl` and piped it straight into `bash`.

- In 2021, an attacker used a mistake in how Codecov built its own Docker image to extract a credential.
- With it, they added one line to the uploader script.
- For around two months, every pipeline that ran the script sent its environment variables, including CI secrets, to a server the attacker controlled.
- A customer noticed that the script's checksum did not match the one Codecov published.

**Weak link:** running downloaded code without verifying it, in a job full of secrets.

**Controls it points to:** verify downloads against a hash you recorded and keep in your repository; give each job only the secrets it needs; prefer short-lived credentials (for example OIDC) over long-lived keys; restrict outbound network traffic from runners.

## xz utils: a trusted maintainer account used to plant a backdoor

xz utils provides a compression library, liblzma, that many Linux systems load, sometimes even inside the SSH server. The backdoor (CVE-2024-3094) was found in March 2024.

- Over roughly two years, an attacker earned trust by helping the project's overworked maintainer, and became a co-maintainer with release rights.
- They hid the backdoor in binary test files. A build script that switched it on was only in the release tarballs, not in the Git repository.
- Two releases, 5.6.0 and 5.6.1, reached test versions of some Linux distributions.
- An engineer noticed SSH logins using more CPU than expected, investigated, and reported it before it reached most stable releases.

**Weak link:** trust in one person, plus a release file that did not match its source.

**Controls it points to:** build from the source repository rather than from uploaded tarballs; reproducible builds that let anyone compare outputs; provenance for release artifacts; review of build scripts; and attention to project health, such as how many active maintainers a dependency has.

## tj-actions/changed-files: a retagged action that printed secrets to logs

`tj-actions/changed-files` is a popular GitHub Action. Most workflows referred to it by a version tag. The compromise (CVE-2025-30066) happened in March 2025.

- An attacker compromised a bot account's token with write access to the repository.
- They moved many of the action's version tags to point at one malicious commit.
- Workflows kept the same tag but now ran new code. It read the runner process memory and printed secrets, encoded, into the job log.
- In public repositories, anyone can read those logs.
- A security company that monitors runner network traffic spotted an unexpected outbound call and raised the alarm.

**Weak link:** a Git tag, which can be moved to any commit at any time.

**Controls it points to:** pin actions to a full commit SHA (a SHA always points to the same commit); allow only approved actions; monitor or restrict outbound traffic from runners; keep token permissions small and secrets few; rotate every secret the affected workflows could reach.

## The controls each attack points to

| Attack | Weak link | Controls |
|---|---|---|
| SolarWinds | Build system | Isolated, short-lived builds; provenance; compare rebuilds |
| Codecov | Unverified downloaded script | Pinned hashes; fewer secrets per job; short-lived credentials |
| xz utils | Trusted maintainer; release unlike source | Build from source; reproducible builds; provenance |
| tj-actions | Movable tag | Full SHA pinning; action allow list; outbound traffic monitoring |

The pattern is the same in all four: something trusted changed between the source you reviewed and the thing that actually ran. No single control covers every case, so you layer them. If one check misses, another can still stop or limit the attack.

## Worked example: reading your own pipeline through these stories

Take the sample app's CI workflow and ask the four questions:

1. **Build system:** does the build run on a fresh, isolated runner, or on a long-lived server that many people can reach?
2. **Downloads:** does any step run `curl ... | bash` without checking a hash?
3. **Dependencies:** do you install from a lockfile and from trusted sources, and do you know who maintains your key packages?
4. **Actions:** is each third-party `uses:` line pinned to a 40-character commit SHA, with the version in a comment, or to a tag like `@v4`?

Each "no" becomes a row in your threat table, with the control from the table above.

## Try it

1. Open a repository you own in a terminal or a Codespace.
2. List every action your workflows use:

```bash
grep -rn "uses:" .github/workflows/
```

You see one line per step, with the file name and line number.

3. Show only the third-party references that are not pinned to a full SHA:

```bash
grep -rnE "uses: [^ ]+@" .github/workflows/ | grep -vE "@[0-9a-f]{40}"
```

Every line printed uses a tag or a branch, which can be moved.

4. Look for downloaded scripts piped into a shell:

```bash
grep -rnE "curl[^|]*\|[[:space:]]*(ba)?sh" .github/workflows/
```

No output means no such steps were found.

5. Write each finding into your threat table with its weak link and the control you would add.
6. Clean up: nothing to clean up, because these commands only read files.

## Common mistakes

- Believing a signed update must be safe. SolarWinds updates were signed after the backdoor was added.
- Treating a version tag as fixed. A tag can point to new code tomorrow.
- Piping a downloaded script into a shell because the vendor is well known.
- Assuming a release file matches the public repository. In xz utils it did not.
- Fixing only the one tool that was attacked instead of the whole class of risk.

## Key terms

- **Supply-chain attack:** compromising a tool, package or service that many others trust and run.
- **Build system:** the servers and processes that turn source into released software.
- **Provenance:** a record of what was built, from which source, by which process.
- **Checksum (hash):** a fingerprint of a file; any change to the file changes it.
- **Reproducible build:** a build that gives identical output from the same source, so others can check it.
- **Commit SHA:** the unique identifier of a Git commit; unlike a tag, it cannot be moved.
- **Egress:** outbound network traffic from a machine such as a runner.
