# Welcome: how this course maps to GH-300

You may already use GitHub Copilot to finish a line of code or explain an error. The GH-300 certification asks a broader question. Can you use Copilot well, safely and across a team? Before you start, it helps to see the whole route: what the exam measures, how the sections line up with it, what you will build, and which labs need more than a free account.

## What the GH-300 exam measures

The exam groups its questions into **domains**. A domain is one area of skill, such as responsible use or prompt engineering. Each domain has a **weight**, which is the share of exam questions you can expect from it.

The Microsoft Learn study guide for GH-300 lists six domains. When this outline was last reviewed, the guide gave these weights:

| Domain | Weight |
|---|---|
| Use GitHub Copilot responsibly | 15-20% |
| Use GitHub Copilot features | 25-30% |
| Understand GitHub Copilot data and architecture | 10-15% |
| Apply prompt engineering and context crafting | 10-15% |
| Improve developer productivity with GitHub Copilot | 10-15% |
| Configure privacy, content exclusions, and safeguards | 10-15% |

Exams are revised from time to time. An earlier version of GH-300 used seven domains with different names. Always check the current **skills measured** page in the official study guide before you book. If the weights have changed, adjust your study plan to match.

## How the sections map to the domains

The sections follow the domains, so you can see at a glance where each exam topic is taught.

| Section | Main domain |
|---|---|
| Start here: the GH-300 exam and your Copilot setup | Exam basics, Copilot features |
| Use Copilot responsibly | Responsible use |
| How Copilot works and handles data | Data and architecture |
| Copilot in the IDE: completions, chat, modes and agents | Copilot features |
| Copilot on GitHub.com and the coding agent | Copilot features |
| Prompt engineering and context crafting | Prompt engineering |
| Developer productivity and testing with Copilot | Developer productivity |
| Privacy, content exclusions, safeguards and administration | Privacy and safeguards |
| Exam readiness | All six domains |

Copilot features carry the most weight, so two full sections cover them: one for the editor and one for GitHub.com.

## The sample app

You practise on one small project: a Python to-do API built with FastAPI, a Python framework for web APIs. It starts with only thin tests and documentation. Over the labs you:

- write code with completions and chat in the editor
- use agent mode to add an endpoint and run the tests, approving each command
- let the coding agent work on an issue and open a pull request that you review
- add repository instructions and prompt files so Copilot follows the project rules
- improve tests, fix bugs and write docs
- govern the same app as an admin with personal settings, organization policies and content exclusions

Because every lab uses the same app, you can see how each feature changes real code.

## How the labs are set up

Most labs run in a free GitHub account with **Copilot Free**, inside a **Codespace**. A Codespace is a cloud development environment that GitHub hosts for you and that opens in your browser. Personal accounts include a free monthly allowance of Codespaces usage.

| Lab | What you need |
|---|---|
| Turn on Copilot and get your first suggestions | Copilot Free |
| Completions, chat and agent mode on the sample app | Copilot Free |
| Copilot on GitHub.com, from chat to a reviewed pull request | Copilot Free for most steps; a plan with code review and the coding agent for the optional steps |
| Instructions and prompt files for the sample app | Copilot Free |
| Tests, fixes and docs with Copilot | Copilot Free |
| Govern Copilot for a small organization | A free organization with a Copilot Business trial |

Before you start the governance lab, check that a Copilot Business trial is still offered and that you can cancel it without charge. Verified students and teachers may get Copilot Pro at no cost. Plan limits, Codespaces allowances and trial terms change often, so check the current GitHub plans and pricing pages rather than relying on any number you hear in a video.

## How each section works

- Each lesson is short and covers one idea.
- Most sections include a guided lab, where you do the work yourself.
- Every section ends with a 10-question quiz written in a scenario style, like the exam.
- Copilot changes quickly. Where a detail such as the model list or a monthly limit changes often, the lessons point you to the official documentation.

## Worked example: using the weights to plan

Suppose you can give the exam 20 hours of study. The weights tell you roughly where those hours should go:

- Copilot features at 25-30% suggests about 5 to 6 hours, mostly hands-on in the editor and on GitHub.com.
- Responsible use at 15-20% suggests about 3 to 4 hours.
- Each of the four remaining domains at 10-15% suggests about 2 to 3 hours.

This is a starting point, not a rule. If you already use agent mode daily but have never configured an organization, move time from features to privacy and safeguards. The study plan lessons show how to turn this into a calendar.

## Try it

1. Open the GH-300 study guide on Microsoft Learn and find the skills measured section.
2. Compare its domains and weights with the table above. Note any differences.
3. On github.com, open your account **Settings**, then **Copilot**, and check which Copilot plan your account has, if any.
4. Using the labs table, mark which labs you can do with your current plan.

Nothing is created in these steps, so there is nothing to clean up.

## Common mistakes

- Spreading study time evenly across all domains instead of using the weights.
- Trusting domain lists or weights from old blog posts. The exam has been revised before.
- Starting a paid trial without first checking how to cancel it.
- Watching the lessons but skipping the labs. Many exam questions describe what you see on screen.

## Key terms

- **Domain**: one area of skill that the exam measures.
- **Weight**: the share of exam questions that come from a domain.
- **Skills measured**: the official list of domains and objectives in the study guide.
- **Copilot Free**: the no-cost Copilot plan for personal accounts, with monthly limits.
- **Codespace**: a cloud development environment hosted by GitHub that opens in your browser.
- **Sample app**: the small FastAPI to-do API used in every lab.
