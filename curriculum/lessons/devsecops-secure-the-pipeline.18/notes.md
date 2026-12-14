# Prioritising findings: reachability, exploitability and fix-or-accept decisions

You turn on Dependabot for a service, and the Security tab fills with forty open alerts. Three are critical, a dozen are high, and the next release is one week away. Fixing all forty this week is not realistic. Trying usually leads to rushed upgrades that break things. What you need is a short list you can defend, and a recorded decision for everything else.

## Why severity alone is not enough

Every alert carries a severity, usually based on a CVSS score. CVSS (Common Vulnerability Scoring System) measures how bad a flaw is if someone exploits it. It does not know how your application uses the package, or whether anyone is attacking the flaw today. Many alerts share the same rating, so severity alone cannot rank forty of them.

Ask four questions about every alert instead:

1. Is the vulnerable package a **direct** or a **transitive** dependency?
2. Is the vulnerable code **reachable** from your code?
3. How likely is **exploitation**?
4. How **exposed** is the service that uses it?

## Direct and transitive dependencies

A **direct dependency** is one you list in `package.json`. You chose it, and you can upgrade it yourself. A **transitive dependency** is one that your dependencies pull in. Many alerts land deep in the tree, in packages you never chose. The lockfile records both, so it tells you exactly which version is installed and why.

In a Node.js project, two npm commands show the path from your app to a package:

```bash
# Which direct dependency pulls it in?
npm ls minimist

# Why is it installed, and by whom?
npm explain minimist
```

`npm ls` prints a small tree from your project down to each installed copy of the package, or `(empty)` if it is not installed. `npm explain` lists every package that depends on it, all the way up to your own `package.json`.

To fix a transitive package, you usually upgrade the direct parent to a release that uses a patched version. If no such release exists yet, npm's `overrides` field in `package.json` can force a patched version. Test that carefully, because the parent was not built against it. See the npm documentation for `overrides`.

If the only path goes through a development tool, such as a test runner or a linter, and your production build leaves development dependencies out (for example with `npm ci --omit=dev`), the package never ships. That lowers its priority, but not to zero: development tools still run in CI, where tokens and secrets live.

## Is the vulnerable code reachable?

A package can contain a vulnerable function that your code never calls. Many advisories describe the vulnerable function or the input that triggers the flaw. Search your code for calls to it. If nothing ever calls it, the risk is much lower.

Some scanners can analyse reachability for you; check your tool's documentation for what it supports. Reachability can change: a new feature may start calling the function next month. When you cannot tell, treat the code as reachable.

## Exploitability and exposure

Combine the signals rather than relying on one.

| Signal | What it tells you | Where to find it |
|---|---|---|
| CVSS | How bad the flaw is if exploited, from 0 to 10 | The advisory |
| EPSS | The estimated probability of exploitation in the next 30 days | The advisory, or FIRST at first.org/epss |
| KEV | The flaw is already exploited in the wild | CISA's Known Exploited Vulnerabilities catalogue |
| Exposure | Whether attackers can reach the service at all | Your own architecture |

**EPSS** (Exploit Prediction Scoring System) is published by FIRST. **KEV** is a catalogue kept by CISA, the US Cybersecurity and Infrastructure Security Agency. **Exposure** is your own knowledge: the same flaw matters more in a public API that parses untrusted input than in an internal batch job or a build-only tool.

A simple ranking rule: reachable, internet-facing and either listed in KEV or with a high EPSS score goes to the top, whatever else is true.

## Fix or accept

Every alert should end in one of two places.

**Fix it by a target date.** Many teams agree service-level targets for fix time by severity. The numbers below are an example only; set your own and write them down.

| Severity | Example target |
|---|---|
| Critical | 7 days |
| High | 30 days |
| Medium | 90 days |
| Low | Next routine update |

A flaw listed in KEV on a reachable, exposed service should get the fastest target, whatever its CVSS score.

**Accept it on purpose.** Accepting a risk is fine when it is written down with:

- a **reason** (for example, the vulnerable function is not called),
- an **owner** who will look again,
- a **review date**.

In Dependabot, dismiss the alert with a matching reason, such as "Vulnerable code is not actually used" or "Risk is tolerable to this project", and add a comment. Keep the review date somewhere it will come back to you, such as a tracking issue or a risk register.

## Worked example: forty alerts down to five

Here is how forty open alerts on the sample API shrink to a short list:

1. **40 open alerts.** Twelve sit only in development tools. They still get updated, just not first. That leaves **28 in runtime code**.
2. **28 runtime alerts.** For sixteen, the vulnerable function is never called. That leaves **12 reachable**.
3. **12 reachable alerts.** Five are high or critical, sit in the public API, and are either in KEV or have a high EPSS score. These **5 are this week's work**.
4. The other **7** go into the normal queue with a due date set by severity.
5. The **16 unreachable** ones are picked up by routine version updates, or accepted with a reason, an owner and a review date.

No alert is ignored. Each one has either a due date or a written decision.

## Try it

1. Open your fork of the sample app on GitHub and go to **Security > Dependabot**.
2. In the filter box, type `is:open scope:runtime` to hide development-only alerts. Then try `scope:development` to see the rest.
3. Open one high or critical alert. Note its severity, its EPSS score if shown, the vulnerable function if described, and the patched version.
4. Open your fork in a Codespace and run `npm ls <package-name>` with the package from the alert. Decide whether it is direct or transitive.
5. Search the CISA KEV catalogue (cisa.gov/known-exploited-vulnerabilities-catalog) for the alert's CVE id.
6. Write one line for the alert: fix by a date, or accept with a reason, an owner and a review date.
7. Clean up: stop the Codespace from **Code > Codespaces**.

## Common mistakes

- Ranking by CVSS alone, so a critical flaw in a test tool beats a high flaw that is in KEV and on the public API.
- Treating development dependencies as harmless. They run in CI, next to your secrets.
- Calling code unreachable without checking, then never revisiting the decision.
- Dismissing alerts with no reason, owner or review date, which hides the risk instead of accepting it.
- Trying to fix a transitive package directly instead of upgrading its direct parent.

## Key terms

- **Direct dependency**: a package you list yourself in `package.json`.
- **Transitive dependency**: a package pulled in by one of your dependencies.
- **Reachability**: whether your code can actually call the vulnerable function.
- **CVSS**: a score from 0 to 10 for how bad a flaw is if exploited.
- **EPSS**: the estimated probability that a flaw is exploited in the next 30 days.
- **KEV**: CISA's catalogue of vulnerabilities known to be exploited in the wild.
- **Exposure**: how easily attackers can reach the service that uses the package.
- **Service-level target**: an agreed maximum time to fix a finding of a given severity.
- **Accepted risk**: a recorded decision not to fix now, with a reason, an owner and a review date.
