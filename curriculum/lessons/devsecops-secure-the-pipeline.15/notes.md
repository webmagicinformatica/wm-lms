# How vulnerability data works: CVE, GHSA, CVSS, EPSS and KEV

Your dependency scanner reports a critical vulnerability in a package you use. A few minutes later, it reports thirty more. You can't fix everything today, so you need to read the data behind each alert and decide what is urgent. That data comes from a small set of shared systems. Once you know what each one measures, an advisory page stops being a wall of numbers.

## What it is and why it matters

Five pieces of data appear on almost every advisory you will read:

| Data | Who runs it | The question it answers |
|---|---|---|
| CVE id | The CVE Program, through CVE Numbering Authorities | Which vulnerability is this? |
| GHSA id | GitHub Advisory Database | What is GitHub's advisory for it, and which packages does it affect? |
| CVSS score | Standard maintained by FIRST | How severe is it, from 0 to 10? |
| EPSS score | FIRST | How likely is it to be exploited in the next 30 days? |
| KEV listing | CISA | Is it being exploited right now? |

Severity, likelihood and confirmed exploitation are three different questions. If you mix them up, you can spend a week patching a flaw that looks scary on paper while one that attackers are already using waits in the queue.

## How it works

### CVE ids and the GitHub Advisory Database

**CVE** stands for Common Vulnerabilities and Exposures. A CVE id is the letters CVE, a year and a number, for example `CVE-2021-44228`. One id names one vulnerability, so every tool and vendor can talk about the same flaw.

Ids are assigned by **CVE Numbering Authorities (CNAs)**: vendors, open source projects and security organisations that are allowed to assign them. GitHub is a CNA.

The **GitHub Advisory Database** (`https://github.com/advisories`) holds advisories with **GHSA ids**, in the form `GHSA-xxxx-xxxx-xxxx`. Most advisories also link to a CVE.

- **Reviewed advisories** have been checked by GitHub and mapped to packages in supported ecosystems such as npm, pip and Maven. Dependabot alerts are built on reviewed advisories.
- **Unreviewed advisories** are imported automatically from the National Vulnerability Database (NVD) and are not yet mapped to packages.

### CVSS: severity, not risk

**CVSS** is the Common Vulnerability Scoring System. It rates severity from 0 to 10. The score comes from a **vector**, a short string that records the flaw's traits:

- how the flaw is reached (for example over the network or only locally)
- how hard it is to exploit
- what privileges or user action it needs
- its impact on confidentiality, integrity and availability

Scores map to ratings:

| Rating | Score |
|---|---|
| Low | 0.1 to 3.9 |
| Medium | 4.0 to 6.9 |
| High | 7.0 to 8.9 |
| Critical | 9.0 to 10.0 |

CVSS versions 3.1 and 4.0 are both in use, so check which version an advisory shows. What CVSS does **not** tell you: whether anyone is attacking the flaw, and anything about your app, such as whether the vulnerable code is reachable or exposed.

### EPSS: how likely is exploitation

**EPSS**, the Exploit Prediction Scoring System, is published by FIRST. It estimates the probability that a vulnerability will be exploited in the next 30 days. You get a number from 0 to 1 and a percentile (how it ranks against all other scored CVEs). EPSS is updated daily, so it changes as attacker activity changes. FIRST publishes it through a public API.

### KEV: confirmed exploitation

**KEV** is the Known Exploited Vulnerabilities catalog, run by CISA, the US Cybersecurity and Infrastructure Security Agency. A CVE is added only when there is evidence it is being exploited. Entries carry remediation due dates for US federal agencies and a field showing whether use in ransomware campaigns is known. Everyone else can use a KEV listing as a strong priority signal.

In short: EPSS is a forecast, KEV is a confirmed sighting. Both come from real-world activity and change over time, while a CVSS score is mostly stable once published.

### Affected and patched version ranges

An advisory lists the **affected versions** as a range, for example `>= 2.0.0, < 2.3.1`, and the **patched version**, for example `2.3.1`. If your installed version is inside the range, you are exposed. Upgrading to the patched version or later removes the flaw.

Watch for two cases:

- A package can have several ranges, one per release line, each with its own patched version.
- Some advisories have **no patched version yet**. Then you need another plan, such as replacing the package or blocking the risky input.

## Worked example: reading one advisory page

Picture an advisory for an illustrative npm package, `example-parser`, with a flaw in how it handles input. Read the page from top to bottom:

1. **Package and ecosystem**: `example-parser`, npm.
2. **Affected versions**: `>= 2.0.0, < 2.3.1`.
3. **Patched version**: `2.3.1`.
4. **Side panel**: the severity with its CVSS vector, the EPSS score and percentile (where available), the weakness type as a **CWE** (Common Weakness Enumeration) entry, and both the CVE and GHSA ids.
5. **References**: links to the fix commit, release notes and other sources.

Now decide. If your lockfile shows `2.2.0`, you are in range. Check KEV and EPSS: a KEV listing means fix now; a high EPSS means fix soon; a high CVSS with low EPSS and no KEV listing can usually join normal patching. Your own exposure decides the rest, which we cover when we look at prioritising findings.

You can query the same data from a terminal. This uses Log4Shell, a well-known flaw in a Java logging library:

```bash
gh api "/advisories?cve_id=CVE-2021-44228" \
  --jq '.[0] | {ghsa_id, severity, html_url}'

gh api "/advisories?cve_id=CVE-2021-44228" \
  --jq '.[0].vulnerabilities[] | {package: .package.name, vulnerable_version_range, first_patched_version}'

curl -s "https://api.first.org/data/v1/epss?cve=CVE-2021-44228"
```

The first command prints the GHSA id, the severity rating and a link. The second prints one object per affected package with its range and first patched version. The `curl` call returns JSON with a `data` array holding the CVE, its `epss` probability, its `percentile` and the date of the score.

## Try it

1. Open `https://github.com/advisories` and search for `CVE-2021-44228`. Open the reviewed advisory.
2. Write down the GHSA id, the CVSS rating and vector, the EPSS score if shown, the CWE and each affected range with its patched version.
3. Open a Codespace (or any terminal where the GitHub CLI is signed in) and run the two `gh api` commands above. Compare the output with the page.
4. Run the `curl` command and note the EPSS probability and percentile.
5. Open the CISA KEV catalog at `https://www.cisa.gov/known-exploited-vulnerabilities-catalog` and search for the same CVE.
6. Clean up: nothing to clean up, because you only read public data. Stop the Codespace if you started one.

## Common mistakes

- Sorting work by CVSS alone. A 9.8 that nobody exploits can matter less than a 7.5 in KEV.
- Reading the score but not the version range, then upgrading to a version that is still affected.
- Assuming every advisory has a fix. Check for a patched version before planning an upgrade.
- Treating EPSS as fixed. It is updated daily, so re-check it when you revisit an old alert.

## Key terms

- **CVE id**: a unique public name for one vulnerability.
- **CNA**: an organisation allowed to assign CVE ids.
- **GHSA id**: the id of an advisory in the GitHub Advisory Database.
- **CVSS**: a 0 to 10 severity score built from a vector of the flaw's traits.
- **EPSS**: the probability of exploitation in the next 30 days, from FIRST.
- **KEV**: CISA's catalog of vulnerabilities with evidence of active exploitation.
- **CWE**: a category describing the type of weakness behind a flaw.
- **Affected range / patched version**: the versions that contain the flaw, and the first version that fixes it.
