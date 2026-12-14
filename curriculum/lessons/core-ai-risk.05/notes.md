# Responsible AI principles and governance

Your team starts using an AI assistant to draft code, emails or reports. A few weeks later someone asks: who checks what it produces, and what happens when it gets something wrong? If the only answer is a slide that says "we use AI responsibly", nobody really knows. Here you will see what responsible AI principles mean, and how governance turns each one into a control you can check.

## What responsible AI principles are

A **principle** is a short statement of a value, such as "be fair" or "be transparent". Many organizations publish a set of them. Microsoft, for example, describes responsible AI with six principles, and GitHub applies the same thinking to its AI features.

Principles give everyone the same words for the same concerns. On their own, though, they change nothing. A poster that says "be fair" cannot stop a biased answer. You also need governance.

## The six principles

| Principle | The question it asks | Example controls |
|---|---|---|
| Fairness | Does it treat similar people in similar ways? | Test outputs with varied names and inputs; review generated test data and examples for bias |
| Reliability and safety | Does it behave as expected, even with unusual input, and fail without causing harm? | Human review before release; automated tests; security scanning |
| Privacy and security | Is data protected, and do people control what is shared? | Rules on what data may go into the tool; access controls; reviewing the vendor's data handling settings |
| Inclusiveness | Does it work for people with different abilities, languages and backgrounds? | Accessibility checks on generated interfaces; testing with more than one language |
| Transparency | Do people know when AI is involved, and understand what it can and cannot do? | Telling users when AI is used; documenting where a tool is allowed; reading the vendor's documentation on limits |
| Accountability | Who answers for the outcome? | A named owner for each AI system and policy; human sign-off; audit logs; an incident process |

Accountability holds the others together. The tool is never accountable. A person always is.

## From principles to governance

**Governance** is the system that connects values to daily work. It usually follows a chain:

1. **Principles** state what you value.
2. A written **policy** says how those values apply to your team: which tools are allowed, for which tasks, with which data.
3. The policy names **controls**: checks, settings and reviews that someone performs.
4. Each control leaves **evidence**, such as a test report, a pull request review or an audit log entry.
5. Someone **reviews** the evidence regularly and improves the policy.

Without the last step, governance slowly turns back into a poster. Published frameworks, such as the NIST AI Risk Management Framework and the ISO/IEC 42001 standard, describe this kind of loop in more detail. If your organization follows one, check its official documentation.

## Governance across the lifecycle

- **Before** adoption: run an **impact assessment**. Who could be harmed, how badly, and how would you notice? Decide which data the tool may see.
- **During** use: the controls run every day, and a human reviews output before it reaches customers or production.
- **After** release: monitor results, collect feedback and keep a clear way to report and fix incidents.

## Worked example: a team adopts an AI coding assistant

A development team adds an AI coding assistant to its editors. The team lead writes a one-page policy and maps each principle to a control:

| Principle | Control | Evidence |
|---|---|---|
| Fairness | Review generated test data and examples; test with a varied set of names and inputs | Test files in the repository |
| Reliability and safety | No suggestion merges without human review, passing tests and a security scan | Pull request reviews and check results |
| Privacy and security | No secrets or customer data in prompts; sensitive files kept out of the tool's reach where the product allows it | Policy page and tool settings |
| Inclusiveness | Accessibility checks on any generated user interface code | Accessibility test results |
| Transparency | The policy lists where the assistant is allowed; the team reads the vendor's documentation on its limits | Policy page |
| Accountability | The developer who merges the code owns it; a named lead owns the policy | Commit history and policy owner |

Every control is something a person or a pipeline does, and every one leaves a record. That is what makes it checkable.

## Principles and controls are different

| Principle | Control |
|---|---|
| States a value | States an action |
| Hard to check | Easy to check |
| "Be fair" | "Test with varied names" |
| Rarely changes | Changes when the tool, the data or the risk changes |

Because controls change more often, review them regularly.

## Try it

1. Pick one AI tool you use at work or in your studies.
2. Write the six principles down the left side of a page.
3. Next to each one, write one control you could perform and the evidence it would leave.
4. Find the vendor's responsible AI or transparency documentation for the tool and note one limit it states.
5. Mark any principle that has no control. That is your first gap to close.
6. Nothing to clean up: this exercise only uses a document.

## Exam tips

- Learn the six principles by name: fairness, reliability and safety, privacy and security, inclusiveness, transparency and accountability. Exam questions on responsible AI use, such as the responsible use domain of GH-300, often ask you to match a scenario to one of them.
- Match a scenario by the harm it describes: biased names in test data point to fairness; generated UI that some users cannot operate points to inclusiveness; explaining a tool's limits points to transparency.
- Accountability stays with the person who accepts and ships the output, not with the tool or its vendor.
- When asked for the best way to apply a principle, prefer a concrete, checkable control (review, test, scan, log) over a statement of intent.

## Key terms

- **Principle**: a short statement of a value, such as fairness or transparency.
- **Governance**: the system of policy, controls, evidence and review that puts principles into daily practice.
- **Policy**: a written rule set saying which AI tools are allowed, for which tasks and with which data.
- **Control**: a concrete check, setting or review that someone performs.
- **Evidence**: the record a control leaves, such as a test report or an audit log entry.
- **Impact assessment**: a review before adoption of who could be harmed and how.
- **Transparency documentation**: material a vendor publishes on how an AI feature works, what it is meant for and its limits.
