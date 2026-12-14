# Custom secret patterns, validity checks and push protection bypass control

Your company issues its own tokens. They might be an internal API key, a licence key, or a token from a service your team built. One of them turns up in a commit, and secret scanning stays quiet. Nothing is broken. Secret scanning has simply never seen that format.

GitHub secret scanning detects the token formats of many service providers out of the box. These are called **partner patterns**, and GitHub maintains them for you. Your own formats look like random text to it. Three controls close that gap and keep the process honest:

- **Custom patterns** teach secret scanning your own formats.
- **Validity checks** tell you whether a leaked partner secret still works.
- **Delegated bypass** decides who may push past a push protection block.

## Custom patterns

A custom pattern is a regular expression, or **regex**: a short text rule that describes what a string looks like. You can define a pattern at different levels:

| Level | What it covers |
|---|---|
| Repository | That one repository |
| Organization | Repositories in the organization that have secret scanning enabled |
| Enterprise | Repositories across the enterprise |

Defining a pattern once on the organization saves you from copying it into every repository.

The form for a new pattern has these main fields:

- **Pattern name**: a clear name that people will see on alerts.
- **Secret format**: the regex for the secret itself.
- **More options**: what must come before and after the secret, plus additional match requirements (**Must match** and **Must not match**). Sensible defaults are filled in for the before and after fields.
- **Test string**: sample text. The page highlights what your regex matches, so you see mistakes straight away.

Not every regex feature is supported by the secret scanning engine. Check the current documentation for the supported syntax before you write a complex pattern.

## Dry run before you publish

A new pattern does nothing until you publish it. Before that, run a **dry run**:

1. Select **Save and dry run**.
2. GitHub scans existing code with your pattern and lists the matches. No alerts are created. At organization level, you choose which repositories the dry run covers.
3. Review the matches. If you see placeholders, sample data or unrelated strings, tighten the pattern and run the dry run again.
4. When the results look right, select **Publish pattern**. From then on, matches raise real alerts.

Take the review seriously. A noisy pattern trains people to ignore alerts, and then the real leak is ignored too.

After publishing, you can also **enable push protection** for the pattern, so a push that contains a match is blocked before it reaches the repository.

## Worked example

Say your company issues tokens that start with `octo_live_` followed by 32 letters or digits. The pattern could look like this:

```text
Pattern name:   Octo internal token
Secret format:  octo_live_[A-Za-z0-9]{32}

Must match:     [0-9]
Test string:    octo_live_4fK9qZ2mB7xT1rW8nY3pL6vD0sH5jC2a
```

- The fixed prefix `octo_live_` keeps the pattern precise. Formats without a clear prefix produce far more false positives.
- `[A-Za-z0-9]{32}` means exactly 32 letters or digits.
- The **Must match** rule `[0-9]` asks for at least one digit. That skips placeholders made only of letters, such as a row of `x` characters in a README.
- The test string is fake. It confirms the match, and the dry run then shows every place this format already appears.

## Validity checks

When an alert arrives, you need to know how urgent it is. For supported partner token types, **validity checks** ask the provider whether the secret still works. The result is one of:

- **Active**: the secret works. This is a live risk.
- **Inactive**: the provider says it no longer works.
- **Unknown**: GitHub could not tell.

You turn validity checks on in the secret scanning settings, and you can ask for a fresh check from an alert. Custom patterns do not get validity checks, because there is no provider for GitHub to ask.

An active secret gets **revoked first**, with the provider that issued it. Deleting the commit does not help: anyone who already copied or cloned it still has the secret, and it remains in Git history. Once it is revoked, close the alert as revoked.

## Delegated bypass

By default, anyone with write access who is blocked by push protection can bypass the block on their own, by picking a reason such as "used in tests", "false positive" or "fix later".

**Delegated bypass** changes that. In the push protection settings, you choose specific roles or teams as bypass reviewers. Everyone else has to ask:

1. The developer's push is blocked.
2. The developer sends a **bypass request** with a comment explaining why.
3. The reviewers see the request, then approve or deny it.
4. Only after approval can the developer push the commit.

Every request and decision is recorded, so you can see who allowed what. Requests do not stay open forever; check the current documentation for how long a request or an approval stays valid.

## Alert states

| State | Meaning |
|---|---|
| Open | Nobody has acted yet. Every alert starts here. |
| Closed as revoked | The secret was revoked with its provider. |
| Closed as false positive | The match is not a real secret. |
| Closed as used in tests | A real-looking value used only in tests. |
| Closed as won't fix | A known risk the team decided to accept. |

Pick the honest reason. It tells the next reader what really happened.

## Availability

- **Public repositories**: secret scanning is free, and many of its features are included.
- **Private and internal repositories**: you need **GitHub Secret Protection**, which adds features such as custom patterns, validity checks and delegated bypass.

Feature availability by plan and account type changes. Check the current documentation and the current pricing page before you rely on a feature.

## Try it

1. Create a new public repository in your own account named `pattern-test`, with a README.
2. Add a file `config/sample.env` containing this fake value and commit it:

```bash
OCTO_TOKEN=octo_live_4fK9qZ2mB7xT1rW8nY3pL6vD0sH5jC2a
```

3. Open **Settings**, then **Advanced Security** (some accounts show **Code security**). Make sure secret scanning is enabled.
4. Find **Custom patterns** and select **New pattern**. If the section is not shown, your plan does not include it for this repository; check the documentation.
5. Enter the name, secret format and test string from the worked example, and add the **Must match** rule under **More options**.
6. Select **Save and dry run** and confirm the result lists `config/sample.env`.
7. Clean up: delete the pattern, then delete the repository under **Settings > General > Danger Zone > Delete this repository**.

## Common mistakes

- Publishing a pattern without a dry run, then flooding the team with false positives.
- Writing a format with no fixed prefix, so it matches ordinary IDs and hashes.
- Deleting the commit and closing the alert while the secret is still active.
- Closing every alert as false positive to clear the list, which hides real leaks.
- Leaving bypass open to everyone with write access on repositories that hold sensitive code.

## Key terms

- **Partner pattern**: a token format GitHub detects out of the box for a service provider.
- **Custom pattern**: your own regex that teaches secret scanning a new format.
- **Dry run**: a test scan that lists matches without creating alerts.
- **Validity check**: asking the provider whether a leaked secret is still active.
- **Delegated bypass**: push protection bypass that needs approval from chosen reviewers.
- **GitHub Secret Protection**: the product that brings secret scanning features to private and internal repositories.
