# License compliance basics for engineers

Your team is about to merge a pull request. It adds a small library that saves a week of work. The tests pass and the scanners are green. Nobody has looked at the license, and the library is under the AGPL. If your product is a web service, that one line in `package.json` can bring obligations your company never agreed to.

This is not legal advice. The goal is to help you spot the cases that matter, set a simple policy your pipeline can enforce, and know when to hand a question to your legal team.

## What a license does

Open source code is not free of rules. A license is the permission an author gives you to use, change and share their code. That permission comes with conditions. If you don't meet the conditions, you don't have permission at all.

Most open source licenses fall into two broad families: **permissive** and **copyleft**. The difference is what you must give back.

## Permissive licenses

Permissive licenses such as MIT, Apache-2.0 and the BSD licenses let you use the code almost anywhere, including in closed-source commercial products. The main conditions are simple:

- Keep the copyright notice and the license text when you redistribute the code.
- Apache-2.0 also asks you to keep any NOTICE file and to mark files you changed. It includes an explicit patent grant from contributors.

Most teams allow permissive licenses by default.

## Copyleft licenses

Copyleft licenses such as the GPL also let you use and change the code, but they ask you to **share alike**. If you distribute software that includes or is built on GPL code, you must make its source available under the GPL too.

The GPL's trigger is **distribution**: handing copies to someone else. A desktop app, a mobile app, an installer, firmware or a container image you give to a customer all count. Running software only on your own servers is generally not distribution, so a web service built on GPL code often has nothing to share.

There is also a middle group, often called weak copyleft (for example LGPL and MPL-2.0). Their conditions focus mainly on the licensed library or files rather than your whole program. The details differ, so treat them as review cases for anything you distribute.

## Why AGPL matters for network services

The AGPL (GNU Affero General Public License) closes the gap the GPL leaves for services. If you modify AGPL software and people use it over a network, you must offer those users the source of your modified version.

For a SaaS product, network use is exactly how customers use it. That is why many companies deny AGPL outright, or require a review before it goes into any service.

| | Permissive (MIT, Apache-2.0, BSD) | Copyleft (GPL) | Network copyleft (AGPL) |
|---|---|---|---|
| Main condition | Keep notices and license text | Share source under the GPL | Share source under the AGPL |
| What triggers it | Redistribution | Distribution | Distribution, or network use of a modified version |
| Typical policy | Allow by default | Review | Deny or review |

## Where license data comes from

You don't have to read every package by hand.

- **Package metadata.** Most ecosystems record a license, for example the `license` field in `package.json`.
- **SPDX identifiers.** Licenses are written as short standard names such as `MIT`, `Apache-2.0`, `GPL-3.0-only` and `AGPL-3.0-only`. An expression such as `MIT OR Apache-2.0` means you may choose either.
- **The GitHub dependency graph.** It reads that metadata and shows a license next to each dependency it can identify. It can also export an SBOM in SPDX format.
- **SBOMs.** SPDX and CycloneDX both carry a license for each component. The same file that answers "am I affected by this CVE" also answers "what licenses do we ship".

Detected data can be wrong or missing. A package with no license, or a license shown as `NOASSERTION`, needs a human look. No license generally means no permission. Remember that the policy covers transitive dependencies too, not only the ones you added yourself.

## Setting a license policy

A good policy is short:

1. An **allow list** of licenses approved without review, often the permissive ones.
2. A **review list** for licenses that depend on how you ship, such as GPL, LGPL and MPL-2.0.
3. A **deny list**, or mandatory review, for licenses your company rejects, often AGPL for services.
4. A rule for unknown or custom licenses: always review.

Enforce it in pull requests with the dependency review action. An allow list is safer than a deny list, because a license nobody thought of fails by default.

```yaml
name: Dependency review
on: pull_request
permissions:
  contents: read
jobs:
  dependency-review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - uses: actions/dependency-review-action@v4
        with:
          allow-licenses: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC
```

In a real pipeline, pin both actions to a full commit SHA, as you would for any third-party action. Check the action's README for its current options.

## Worked example

Asha's team runs `octo-app`, an API that customers use over the web. Their workflow above runs on every pull request. A developer opens a pull request that adds a PDF library licensed `AGPL-3.0-only`. Dependency review fails, because that license is not on the allow list. The team has two choices: ask legal, or pick another library. They switch to an MIT-licensed PDF library, the check passes, and they note the decision in the pull request.

## When to ask legal

Engineers can apply the policy. Bring in your legal or open source office when:

- A package has no license, an unclear license or a custom one.
- Copyleft code will ship inside something you distribute: an app, an installer, an appliance or a customer-facing container image.
- An AGPL component is planned for any network service. Whether a change counts as a modification is itself a legal question.
- A new version of a dependency changes its license, which some projects have done.
- Someone wants to copy code snippets from another project, or contribute company code to an outside project.

## Try it

1. Open your fork of the sample app on GitHub.
2. Go to **Insights > Dependency graph > Dependencies**. Look at the license shown next to several packages, where GitHub has detected one.
3. Select **Export SBOM** and open the downloaded JSON file. Search it for `license` to see how each package's license is recorded.
4. In a Codespace on your fork, list every package with its license. Replace `my-org/octo-app` with your fork's owner and name:

```bash
gh api repos/my-org/octo-app/dependency-graph/sbom \
  --jq '.sbom.packages[] | "\(.name) \(.versionInfo) \(.licenseConcluded // .licenseDeclared // "NOASSERTION")"'
```

You should see one line per package: its name, version and license. If you get a permission error, run `gh auth login` first.
5. Count the packages shown as `NOASSERTION`, and sort the rest into allow, review and deny using the policy above.
6. Clean up: delete the downloaded SBOM file and stop the Codespace.

## Common mistakes

- Treating "open source" as "no conditions".
- Assuming the GPL never applies to containers, when you hand the image to customers.
- Treating a missing license as permissive.
- Using only a deny list, so new or unusual licenses pass silently.
- Checking direct dependencies and forgetting transitive ones.

## Key terms

- **Permissive license**: allows almost any use if you keep notices, for example MIT and Apache-2.0.
- **Copyleft license**: requires you to share source under the same license when you distribute, for example the GPL.
- **AGPL**: a copyleft license that also counts network use of a modified version.
- **SPDX identifier**: a standard short name for a license, such as `Apache-2.0`.
- **License policy**: your allow, review and deny lists, plus a rule for unknown licenses.
