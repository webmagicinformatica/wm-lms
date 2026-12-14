# Practice walkthrough: ten exam-style questions reasoned out loud

You read a question, and two of the four answers look right. Many people guess at this point. A better habit is to find the one requirement in the question that decides it, and then test each option against that requirement. Below are ten original GH-900-style questions that cover all seven exam domains. Each one is reasoned out loud, including why each wrong option is wrong. These are practice questions, not real exam items.

## A method for every question

| Step | What you do |
|---|---|
| Find the requirement | Pick out the words that decide, such as "without write access", "one commit per pull request" or "fixed date". |
| Strike out clear misses | Remove options that fail the requirement or name the wrong kind of thing. |
| Choose between near-misses | Two options often work in general. Ask which one meets the exact requirement. |
| Answer, flag, move on | If you are still unsure, pick your best option, flag the question and come back later. |

A **near-miss** is an option that names a real GitHub feature and sounds related, but fails one detail in the question. Most wrong answers on a foundations exam are near-misses, so learning to name the failing detail is the core skill.

## The ten questions

**1. Introduction to Git and GitHub.** A developer on a long flight wants to commit work and read the project history with no network. What makes this possible?
- Options: Git is distributed, so each clone holds the full history; GitHub caches the repository in the browser; commits queue on the server until you reconnect; Git keeps only the latest version locally.
- Decides: "no network".
- Answer: Git is distributed. The server queue option is centralised thinking. Git needs no server to commit.

**2. Working with repositories.** A company wants a repository that every member of its enterprise can see, but the public cannot. Which visibility fits?
- Options: public; private; internal; secret.
- Decides: "every member of its enterprise".
- Answer: internal. Private is the near-miss: it hides the repository from the public, but only people given access can see it. "Secret" applies to gists, not repositories.

**3. Working with repositories.** You want a new project with the same files and folders as an existing one, but a fresh history and no link back.
- Options: fork it; create a repository from it as a template; clone it and push the full history to a new repository; watch it for releases.
- Decides: "fresh history and no link back".
- Answer: template. A repository created from a template starts with a single commit. A fork keeps the full history and a link to the upstream repository. Cloning and pushing also keeps every commit.

**4. Collaboration features.** A teammate has a rough feature idea and wants open conversation before anyone plans work. Where should it go?
- Options: an issue; a discussion; a wiki page; a secret gist.
- Decides: "open conversation before anyone plans work".
- Answer: a discussion. An issue is the near-miss, because issues track actionable work. A wiki holds long-lived documentation, and a gist shares a snippet.

**5. Collaboration features.** Your team wants exactly one commit on main for each pull request. Which merge method?
- Options: create a merge commit; squash and merge; rebase and merge; merge locally and force push.
- Decides: "one commit for each pull request".
- Answer: squash and merge. Rebase and merge is the near-miss: the history is linear, but every commit from the branch is kept.

**6. Modern development.** You need to run the test suite from the browser without installing anything.
- Options: github.dev; a codespace; the file editor on github.com; GitHub Mobile.
- Decides: "run the test suite".
- Answer: a codespace, which gives you a terminal and compute. github.dev is the near-miss: it is a browser editor with no terminal, so it cannot run tests.

**7. Modern development.** An organization wants to set Copilot policies for its members and exclude some files from Copilot. Which plan is built for this?
- Options: Copilot Free; Copilot Pro; Copilot Pro+; Copilot Business.
- Decides: "an organization" and "policies".
- Answer: Copilot Business. The other three are individual plans. Copilot Enterprise has these controls too, but it was not an option. Plans change often, so check the current Copilot plans page.

**8. Project management.** A team wants to track one repository's work toward a release on a fixed date, with a progress bar.
- Options: a label; a milestone; a project; an iteration field.
- Decides: "fixed date" and "progress bar".
- Answer: a milestone. A project is the near-miss: it can span many repositories, but the question asks for one dated goal. A label has no date at all.

**9. Privacy, security and administration.** A volunteer should label, assign and close issues and pull requests, but must not push code. Which repository role?
- Options: read; triage; write; maintain.
- Decides: "must not push code".
- Answer: triage. Write is the near-miss, because it allows pushing. Read cannot apply labels, and maintain includes write access.

**10. Benefits of the GitHub community.** Teams in a large company keep rebuilding the same tools in separate private repositories. What helps most?
- Options: make every repository public; adopt InnerSource practices; fork each repository into each team; add CODEOWNERS to every repository.
- Decides: the code must stay inside the company.
- Answer: InnerSource, which brings open source practices inside the company. Making everything public is the near-miss, because it shares the code with the whole world.

## Flagging and returning

Sometimes elimination still leaves you unsure.

- Choose your best remaining option first. A blank answer cannot earn credit.
- Flag the question for review, if the exam allows it, and move on.
- Come back at the end with fresh eyes. A later question often reminds you of a detail.
- Change an answer only when you find a clear reason, not a feeling.

Some exam sections may not allow you to return. Read the instructions at the start, and check the official exam page for current rules.

## Try it

1. Cover the answers above and read each question again.
2. For each one, write down the words that decide before you look at the options.
3. Strike out one clear miss, then name the near-miss and the detail it fails.
4. Note any question where you hesitated, and review that feature again.
5. Nothing to clean up: you created nothing.

## Exam tips

- (D1, D2) "Fresh history" points to a template; "contribute back upstream" points to a fork.
- (D3) Issue vs discussion and the three merge methods turn up in many scenario questions. Read for "actionable" and "one commit".
- (D4) If a question mentions a terminal, running code or tests, github.dev is out.
- (D5, D6) Look for one phrase: "fixed date" means milestone, "without write access" means triage.
- (D7) Sharing code inside a company without making it public is InnerSource.

## Key terms

- **Deciding requirement**: the words in a question that separate the right option from the rest.
- **Elimination**: removing options that fail the requirement until one remains.
- **Near-miss**: a real, related feature that fails one detail of the question.
- **Flag for review**: marking a question so you can return to it before you finish.
- **InnerSource**: using open source practices inside a company, often with internal repositories.
