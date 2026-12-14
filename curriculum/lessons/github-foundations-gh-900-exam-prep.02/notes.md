# What GH-900 tests, and what it does not

Imagine you spend a week memorising every Git flag you can find. Then you sit the GH-900 exam and almost none of it is asked. Instead, the questions describe a situation and ask which GitHub feature fits. That is a common way to lose study time, and it is easy to avoid once you know what the exam rewards.

## Why this matters

GH-900, GitHub Foundations, is a broad, beginner-level exam. It covers Git basics, repositories, collaboration, modern development tools, project management, security and administration, and the GitHub community. Because it covers so much ground, it cannot go deep on any one tool. It checks that you understand the ideas behind Git and GitHub, not that you can type commands fast.

If you know this before you start, you can put your hours into recognising features and making choices. You will not spend them on syntax that the exam does not ask about.

## What the exam tests

The exam checks four things:

- **Concepts.** What a feature is for. For example, what a pull request adds on top of Git, or why you would protect a branch.
- **Where features live.** Where you find a feature in the GitHub user interface (UI), the web pages you click through on github.com.
- **Choices.** A short scenario describes a need, and you pick the feature that fits. This is the most common style.
- **Look-alikes.** Many choices are between two features that look similar. This is where most points are won or lost.

Here are some places the exam expects you to know:

| Feature | Where you find it |
|---|---|
| Discussions and the wiki | Repository **Settings**, in the **Features** section |
| Codespaces | The **Code** button on a repository page |
| github.dev | Press the full stop (period) key on a repository page |
| Security alerts | The **Security** tab |
| Contributors and community standards | The **Insights** tab |

## What it does not test

- **Long command syntax from memory.** You won't be asked to recall long command lines character by character.
- **Rare flags and options.** Unusual options for Git commands are not the focus.
- **Writing workflow files from scratch.** You should know what a workflow file is and where it lives (the `.github/workflows` folder), but writing one line by line belongs to deeper GitHub exams.

That does not mean commands disappear. You should still recognise basic ones and know what each does:

```bash
git clone https://github.com/my-org/octo-app.git
git commit -m "Add about page"
```

Recognising that `git clone` copies a repository to your machine, and that `git commit` records a snapshot, is enough.

## How to read a scenario question

Use the same four steps every time:

1. **Read the scenario and find the need.** What is the person actually trying to do?
2. **Spot the deciding words.** Phrases such as "run tests", "no history" or "get notified" usually point to one feature.
3. **Match a feature.** Pick the feature built for that job.
4. **Rule out its look-alike.** The wrong options are often real features that solve a nearby problem, so check why each one does not fit.

## The look-alike pairs

Four pairs come up again and again:

| One feature | Its look-alike |
|---|---|
| **Issue**: a piece of work someone should do | **Discussion**: an open conversation, such as a question or an idea |
| **Codespaces**: a terminal and compute in the cloud | **github.dev**: a light browser editor with no terminal and no compute |
| **Fork**: a copy that stays linked to the original and shares its history, so you can send pull requests back | **Template**: a new repository with the same files but a fresh history and no link |
| **Watch**: controls the notifications you receive | **Star**: a bookmark, and a way to show appreciation |

You will meet each of these in detail later, when we look at collaboration features, Codespaces and repository settings.

## Worked example

*A teammate wants to run the project's unit tests from her browser, without installing anything on her laptop. Which should she use?*

- **The need:** run unit tests in the browser.
- **The deciding words:** "run" and "without installing anything". She needs a terminal and somewhere for the code to execute.
- **The look-alike:** github.dev opens when you press the full stop key on a repository. It is a light editor in the browser, with no terminal and no compute, so it cannot run tests.
- **The answer:** Codespaces. A codespace is a development container running on a cloud virtual machine, with a full terminal.

## Where to find the current study guide and sandbox

Exam details change, so always work from the source.

- **The exam page.** GH-900 is listed on Microsoft Learn. Search for "GH-900" on Microsoft Learn to find it.
- **The study guide.** Linked from the exam page. It lists the skills measured, grouped into domains with weights, and shows the date it was last updated.
- **The exam sandbox.** Microsoft Learn offers an exam sandbox, a demo where you can try the question types and the exam interface without real exam content.

For the passing score, question count, price and delivery options, check the official exam page rather than videos or blog posts. Read the study guide again just before you book, and compare its date with your notes.

## Try it

1. Open Microsoft Learn, search for "GH-900" and open the exam page.
2. Open the study guide and note the date it was last updated.
3. Pick five skills from the skills list. For each one, write down the feature, where it lives in the GitHub UI, and its look-alike if it has one.
4. Open any public repository on github.com and find each location you wrote down.
5. Open the exam sandbox and try a few question types.
6. Nothing to clean up: you only read pages and wrote notes.

## Common mistakes

- Memorising command flags instead of learning what each feature is for.
- Choosing the first familiar feature name in the options without checking the deciding words.
- Reading about features but never opening them, so you don't know where they live.
- Studying from old material without checking the date on the current study guide.

## Key terms

- **Study guide**: the official page that lists the skills measured for an exam.
- **Skills measured**: the list of tasks and topics the exam can ask about, grouped into domains.
- **Domain**: one area of the exam, such as collaboration features, with a weight.
- **Scenario question**: a question that describes a need and asks which feature fits.
- **Deciding words**: the words in a scenario that rule one feature in and others out.
- **Look-alike**: a real feature that solves a nearby problem and appears as a wrong option.
- **Exam sandbox**: a demo on Microsoft Learn for trying the exam interface and question types.
