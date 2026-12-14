# Public code matching, code referencing and IP indemnity

You accept a ten-line suggestion from GitHub Copilot and it works. Then a colleague asks a fair question: did that code come from someone else's project, and under what licence? Copilot gives you three tools for this question: a filter for suggestions that match public code, code referencing, and, for some plans, GitHub's IP (intellectual property) indemnity. None of them removes your own responsibility.

## What it is and why it matters

Copilot's models were trained on a large amount of code, including public code on GitHub. Now and then, a suggestion can match code that already exists in a public repository. That code has a licence, and the licence may set conditions, such as keeping an attribution notice or releasing your own code under the same licence.

The setting that controls this is called **Suggestions matching public code**. It has two choices:

- **Blocked**: Copilot does not show a suggestion that matches public code.
- **Allowed**: matching suggestions can still appear, and Copilot tells you about the match. This is called **code referencing**.

## How the public code filter works

1. Copilot produces a suggestion.
2. Before showing it, Copilot compares the suggestion, together with some of the surrounding code, against an index of public code on GitHub.
3. If there is a match or a near match and the setting is **blocked**, the suggestion is dropped. You never see it.
4. If the setting is **allowed**, you see the suggestion, and Copilot records which public code it resembles and the licence of that code.
5. If nothing matches, the suggestion appears as usual.

Very short or very common snippets do not produce meaningful matches. The exact matching rules are described in GitHub's documentation; check it for the current details.

## Code referencing: what you see when matches are allowed

With matches allowed, code referencing gives you the details you need to make a decision:

- the matching code,
- the licence type found for it,
- links to repositories where similar code appears.

In VS Code, these details are written to the Copilot log in the **Output** panel. In Copilot Chat, a notice appears under the answer with the licences found and a link to view the matches. Which editors and surfaces support code referencing changes over time, so check the current documentation.

## Where the setting lives

| Who | Where | Who decides |
|---|---|---|
| Individual (personal plan) | github.com, your profile picture > **Settings > Copilot** | You |
| Organization | Organization **Settings > Copilot > Policies** | Organization owners, for every member with a seat |
| Enterprise | Enterprise settings, Copilot policies | Enterprise owners, for all organizations, or they let each organization decide |

If your Copilot seat comes from an organization, its policy applies and you cannot change it in your personal settings. If an enterprise sets the policy, its value wins over the organization's. Page names in the GitHub UI change from time to time, so follow the official documentation if a menu looks different.

Organization owners can also read the current value with the REST API. This command uses the GitHub CLI (`gh`) and needs an account and token with access to the organization's Copilot settings; see the REST API documentation for the required permissions:

```bash
gh api /orgs/my-org/copilot/billing --jq '.public_code_suggestions'
```

The output is a single word such as `block` or `allow`.

## GitHub's IP indemnity

Indemnity means GitHub agrees to defend you against certain third-party claims that Copilot's output infringes their intellectual property. GitHub offers this for **Copilot Business** and **Copilot Enterprise** customers under its product terms.

The key condition to remember: the protection depends on **suggestions matching public code being set to blocked**. If your organization allows matches, you get code referencing, but not this protection. There are other conditions too, and terms change, so read GitHub's current product terms rather than relying on a summary.

## Why the filter does not replace licence review

The filter is one safeguard, not a licence review:

- It only looks for matches, and short or common snippets slip past it.
- It compares against public code on GitHub, not every source, and not code someone pasted into your repository.
- When code referencing shows a licence, it does not tell you whether that licence fits your product. That decision belongs to you and your legal team.
- Your dependency and licence checks are still needed, because you are accountable for the code you ship.

## Worked example

A developer works in VS Code with the setting **allowed** and accepts a completion for a common sorting helper.

1. Copilot finds a match and writes a code referencing entry to the Copilot log in the Output panel. The entry shows the matching code, the licence type and links to repositories.
2. The developer reviews it like any other third-party code.
3. The licence is permissive, such as MIT, so the developer may keep the code while following the licence terms, for example by keeping the attribution.
4. If the licence had been copyleft (one that requires derived work to use the same licence) and the product is closed source, the developer would rewrite the code or reject it.

In an organization with the policy set to **blocked**, the same suggestion would simply never appear.

## Try it

1. On github.com, open your profile picture > **Settings > Copilot**.
2. Find **Suggestions matching public code** and note its current value. If it is managed by an organization, you will see that you cannot change it; stop here and read the value only.
3. If you can change it, set it to **Allowed**.
4. In VS Code, open **View > Output** and select the GitHub Copilot log channel.
5. In a new file, write a comment asking for a well-known algorithm, such as a binary search, and accept the suggestion.
6. Check the log for a code referencing entry. A match is not guaranteed; if none appears, that is a normal result.
7. Clean up: set **Suggestions matching public code** back to the value you noted in step 2, and delete the test file.

## Exam tips

- Know the two values: **blocked** hides matching suggestions; **allowed** shows them with code referencing (licence and repository details).
- An organization or enterprise policy overrides a member's personal setting; an enterprise setting wins over an organization setting.
- The key condition for IP indemnity is the public code filter set to **blocked**, on Business or Enterprise.
- The filter does not replace licence review; the developer stays accountable for the code.
- Organization policies are set under **Settings > Copilot > Policies**.

## Key terms

- **Public code filter**: the setting "Suggestions matching public code", which blocks or allows suggestions that match public code on GitHub.
- **Code referencing**: details shown when a matching suggestion is allowed: the code, its licence and repository links.
- **IP indemnity**: GitHub's commitment to defend eligible customers against certain intellectual property claims about Copilot output.
- **Permissive licence**: a licence, such as MIT, that allows reuse with few conditions, usually attribution.
- **Copyleft licence**: a licence that requires derived work to use the same licence.
