# Privacy, bias and copyright: what not to share

You are stuck on a bug late in the evening. You copy the error message, the config file and a few rows from the database, and you paste everything into an AI chat. It feels like a private conversation. Often it is not. This page gives you a simple way to decide what can go into an AI tool and what must stay out. It also covers two related risks: bias and copyright.

## Where your prompt goes

When you send a prompt to an AI assistant, it leaves your machine. A service run by someone else processes it. What happens next depends on the product and on your plan:

- The prompt may be **logged and kept** for a while. For example, it may be checked for abuse or used to debug the service.
- Some consumer tools may use prompts to **train or improve their models**, unless you turn that setting off.
- Business and enterprise plans usually come with **stronger data commitments**, such as not training on customer content.
- Terms differ between products and change over time. Read the data policy and trust documentation for the exact tool and plan you use. Do not rely on memory.

The safe assumption is simple: anything you paste has left your control.

## What not to share

| Category | Examples | Why it stays out |
|---|---|---|
| Secrets | Passwords, API keys, access tokens, private keys, connection strings with credentials | Anyone who sees a secret can act as you |
| Personal data | Names, email addresses, phone numbers, ID numbers, health or financial details of real people | Data protection laws apply, such as the GDPR in Europe and India's Digital Personal Data Protection Act |
| Confidential business information | Unreleased plans, contracts, client documents, source code your employer has not approved for the tool | It can break agreements and company policy |
| Content owned by someone else | Paid articles, a client's files, code under a licence | The licence or your contract may not allow it |

If a secret does get pasted into a chat, treat it as **leaked**. **Rotate** it, which means replacing it with a new one, and **revoke** the old one so it stops working. Deleting the chat or asking the model to forget does not undo what was already sent.

## A quick check before you paste

Rather than memorising a list, run four questions before you paste anything:

1. **Classify the data.** Is it public, internal, confidential or restricted? Use your organization's own scheme if it has one.
2. **Is this an approved tool?** A company account with data protections is different from a personal free account.
3. **Does your policy allow this class of data in this tool?** If you are not sure, the answer is no until someone confirms it.
4. **Redact.** Replace real values with placeholders and real records with made-up ones. Most of the time, the AI only needs the shape of the problem, not the real data.

A useful last test: would you be comfortable if this text were published? If not, redact it first.

## Worked example

Back to the late-night bug. Here is a safer version of the same prompt:

```text
# The error
Error: connection refused (port 5432)

# Config, password removed
DATABASE_URL=postgresql://app_user:<PASSWORD>@db.example.com:5432/orders

# Sample rows, made up
id,name,email
1,Test User,test.user@example.com
```

- The **error message** stays, because it holds no secrets.
- The **connection string** keeps its structure, but the password becomes a placeholder and the host becomes an example name.
- The **sample rows** are invented. A test user at example.com shows the format just as well as a real customer would.

The AI can still see the error, the connection format and the shape of the data. That is usually all it needs to help.

## Bias: what goes in and what comes out

AI models learn from huge amounts of human-written text, and they can repeat the **stereotypes** found in it. In everyday work this shows up in small ways:

- example names from one culture only
- test data that assumes one gender
- comments or messages that make assumptions about users

Bias also depends on what you share. Do not feed personal details into an AI tool to make decisions about people, such as hiring or lending, unless your organization has approved and checked that use. Review AI output for **fairness** in the same way you review it for correctness.

## Copyright in both directions

Copyright matters for what you put in and for what you get back.

| Pasting in | Getting back |
|---|---|
| The content may belong to someone else | The output may closely match existing public code or text |
| A licence or contract may not allow sending it to a third-party service | Some tools can block or flag such matches |
| Check before you paste | Check the licence before you reuse it |

A filter for matching public content reduces the risk. It does not replace your own licence check. You still own that decision.

## Try it

1. Open a recent prompt you sent to an AI tool, or write one you might send while debugging.
2. Mark each value in it as a secret, personal data, confidential information, someone else's content, or safe to share.
3. Rewrite the prompt with placeholders for secrets and made-up records for personal data. Keep the error text and the structure.
4. Find the data policy for the tool and plan you use. Note whether prompts are kept, whether they may be used for training, and whether you can turn that off.
5. Check whether your organization has an AI usage policy or a list of approved tools.

Nothing was created, so there is nothing to clean up.

## Exam tips

- In responsible-use questions, the person using the tool stays accountable for what they share and for what they use from the output.
- For a leaked secret, the right action is to rotate the secret and revoke the old one. Deleting the chat is a tempting wrong answer.
- Data handling differs between individual plans and business or enterprise plans. Expect questions that ask you to check the vendor's trust documentation rather than assume.
- In GitHub Copilot, administrators on business plans can set content exclusions so sensitive files are not used as context. Exclusion helps, but it does not make it safe to keep secrets in code.
- A filter that blocks matches with public code reduces licence risk but does not remove your responsibility to check licences.

## Key terms

- **Secret**: a credential such as a password, API key, token or private key that grants access.
- **Personal data**: any information about an identifiable, real person.
- **Rotate**: replace a secret with a new one. **Revoke**: make the old one stop working.
- **Redact**: remove or replace sensitive values before sharing.
- **Data classification**: labelling data as public, internal, confidential or restricted.
- **Bias**: unfair patterns, such as stereotypes, that a model repeats from its training data.
- **Licence**: the terms under which someone else's code or content may be used.
