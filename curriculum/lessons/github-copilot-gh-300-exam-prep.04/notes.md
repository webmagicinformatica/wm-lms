# Mock exam walk-through: 15 questions explained

Two options look right, the clock is running, and you have to pick one. Most GH-300 questions are decided by a single word or phrase in the scenario. This walk-through gives you 15 exam-style questions, the keyword that decides each one, and why the tempting wrong answers fail. Try each question yourself before you read the answer.

## How the questions are weighted

The 15 questions follow the six GH-300 domains, roughly in proportion to their weights in the study guide. The features domain carries the most weight, so it gets the most questions. Weights can change, so check the current skills-measured page on Microsoft Learn.

| Domain | Questions |
|---|---|
| D1 Use GitHub Copilot responsibly | 1 to 3 |
| D2 Use GitHub Copilot features | 4 to 7 |
| D3 Data and architecture | 8 and 9 |
| D4 Prompt engineering and context crafting | 10 and 11 |
| D5 Developer productivity | 12 and 13 |
| D6 Privacy, content exclusions and safeguards | 14 and 15 |

## A method for every question

1. **Read the last sentence first.** It holds the real ask: "who is accountable", "which mode", "what happens".
2. **Find the deciding keyword.** Phrases like "accountable", "run the tests", "every chat" or "enterprise policy" usually rule out all but one option.
3. **Eliminate true but irrelevant options.** A distractor is a wrong option written to look right. The most tempting ones are true statements that answer a different question.
4. **Choose between the last two using the keyword.** If you still can't decide, flag the question and move on.

## The 15 questions

### Use Copilot responsibly

**1.** A developer merges a Copilot suggestion that builds a SQL query from user input. Who is accountable? **Answer:** the developer and the reviewers who approved it. **Keyword:** "accountable". GitHub, the model provider and the admin who enabled Copilot are wrong: the tool suggests, people decide what ships.

**2.** Copilot suggests a function that the library does not have, with confident comments. What is this? **Answer:** a hallucination. **Keyword:** "does not have". Prompt injection and the public code filter are real topics, but neither describes made-up output.

**3.** In agent mode, Copilot reads an issue that contains a hidden instruction to delete the tests. What is this, and what helps? **Answer:** prompt injection; treat file and issue content as untrusted, approve each command and review every change. **Keyword:** "hidden instruction". A hallucination is the model's own error, not an instruction planted in content.

### Use GitHub Copilot features

**4.** A change spans several files, and Copilot must run the tests and fix the errors it finds. Which mode? **Answer:** agent mode. **Keyword:** "run the tests". Ask mode doesn't change files, and edit mode changes the files you choose but doesn't run commands.

**5.** A branch needs one approving review, and Copilot has reviewed the pull request. Can it merge? **Answer:** no. **Keyword:** "approving review". A Copilot review leaves comments; it does not count as an approval.

**6.** The coding agent needs a tool installed before it starts work. Where do you set that up? **Answer:** `.github/workflows/copilot-setup-steps.yml`, a GitHub Actions workflow in the repository. **Keyword:** "installed". `copilot-instructions.md` is tempting, but it guides behaviour and installs nothing.

**7.** You want only the first part of a long completion. What do you do? **Answer:** accept it word by word (in VS Code, `Ctrl+Right Arrow` on Windows and Linux, `Cmd+Right Arrow` on macOS). **Keyword:** "only the first part". Tab accepts the whole suggestion, and Escape dismisses it.

### Data and architecture

**8.** A company on Copilot Business asks whether its code trains GitHub's models. **Answer:** no; Business and Enterprise customer code is not used for training. **Keyword:** "Business". The tempting wrong option says an admin must first switch training off. Check the GitHub Copilot Trust Center for the current wording.

**9.** A completion improves after you open the schema file in a tab. Why? **Answer:** open tabs are part of the context Copilot gathers. **Keyword:** "in a tab". The model was not retrained, and no setting changed.

### Prompt engineering and context crafting

**10.** You ask chat to "add validation" and get a generic answer. What is the best next step? **Answer:** rewrite the prompt with a goal, the context, constraints and one example. **Keyword:** "generic". Repeating the same prompt only gives another guess.

**11.** Your team wants every chat to follow its rules, such as pytest and type hints. **Answer:** `.github/copilot-instructions.md`. **Keyword:** "every chat". A prompt file (`.prompt.md`) is tempting, but it runs only when someone calls it.

### Developer productivity

**12.** A generated test passes, but its expected value was copied from the buggy code. **Answer:** the test passes for the wrong reason; check expected values against the requirements, not the code. **Keyword:** "copied from the code". More tests do not fix a wrong assertion.

**13.** A manager wants to rank developers by acceptance rate. **Answer:** acceptance rate is a usage signal, not a productivity measure; pair metrics with team outcomes and developer surveys. **Keyword:** "rank". The metrics dashboard and API report usage, not the value of the work.

### Privacy, content exclusions and safeguards

**14.** You exclude `config/secrets.py`. Can a teammate still open it? **Answer:** yes. Copilot gives no completions in the file and doesn't use it as context, but exclusion is not a lock against people. **Keyword:** "teammate". Use repository permissions to control people.

**15.** An enterprise policy disables a Copilot feature, and an organization owner wants it on. What happens? **Answer:** the enterprise policy wins and the feature stays off. **Keyword:** "enterprise policy". Organization owners decide only when the enterprise leaves that policy to them.

## Try it

1. Cover the answers and work through all 15 questions, timing yourself.
2. For each one, write down the deciding keyword before you choose.
3. Mark every question you got wrong or guessed, with its domain.
4. Re-read the lesson for each marked topic, then try those questions again the next day.

## Exam tips

- Circle the scope word: enterprise or organization, Business or individual, ask or agent. It usually decides the answer.
- Expect "true but irrelevant" distractors. A correct fact that answers a different question is still wrong.
- Accountability for generated code always sits with people, never with the tool.
- Plans, limits and model lists change often. Answer from documented behaviour, and confirm numbers in the current docs.

## Key terms

- **Distractor:** a wrong option written to look plausible.
- **Deciding keyword:** the word or phrase in a question that rules out all but one option.
- **Elimination:** removing options that are false or that answer a different question.
- **Scenario question:** a question that describes a situation and asks what to do or what happens.
