# Answering scenario questions: keywords and elimination

You read a question twice. Two of the four options look right, the clock is running, and you start to guess. Most certification exams use scenario questions, and they reward a calm, repeatable method more than a perfect memory. This page shows you how to find the one requirement that decides the answer, and how to remove wrong options before you choose.

## What a scenario question is

A scenario question describes a situation and then asks you to choose what fits it. It does not ask you to recite a definition. Instead, it checks whether you can apply what you know to a need that someone has stated.

That is good news. The question itself usually contains the information you need to rule out most of the options.

## The parts of a scenario question

| Part | What it is | What to do with it |
|---|---|---|
| **Stem** | The situation: a team, a goal and a few details | Read it looking for requirements |
| **Ask** | Usually the last sentence: the actual question | Read it first |
| **Deciding requirement** | The few words that rule most options out, such as "lowest cost" or "without code changes" | Mark it and say it in a few words |
| **Options** | One best answer; the rest are **distractors**, wrong options written to look right | Test each one against the requirement |

## A four-step method

1. **Read the ask first.** Read the last sentence before the stem, so you know what you are looking for as you read. The ask tells you what you are choosing: a feature, a setting or a next step.
2. **Find the deciding requirement.** Read the stem and mark the words that decide. Say it to yourself in a few words, for example "cheapest storage for rarely used data".
3. **Eliminate.** Check each option against that requirement. Remove any option that fails it, even if the option is a true statement.
4. **Choose and check.** Choose from what is left, then read the stem once more to check that your answer meets every stated need.

## Words that usually decide

Certain words tend to carry the decision. Watch for them in the stem.

| Kind | Examples | What they usually rule out |
|---|---|---|
| **Cost** | lowest cost, minimise spend | Options that work but cost more |
| **Effort** | least administrative effort, fewest steps | Things you must build and run yourself, when a managed or built-in feature exists |
| **Limits** | must, only, without, cannot | Any option that breaks the limit, completely |
| **Order** | first, next, before | Steps that come later in the sequence, even if they are needed eventually |

Limit words are hard rules. One broken limit removes an option, however good the rest of it is.

## How distractors are written

It helps to know the usual patterns:

- **Fails the requirement.** The most common type. It works in general, but not under the stated need.
- **True, but does not answer the ask.** A correct statement that answers a different question.
- **Over-built.** It would work, but it does far more than needed and adds cost or effort the scenario never asked for.
- **Partly right.** It meets one need and quietly misses another. This is why you read every requirement, not just the first one.

## Topic match versus requirement match

A common trap is choosing by topic: an option that names the product or feature you expected feels safe. The right answer is the one that matches the requirement.

| Topic match | Requirement match |
|---|---|
| Names the right product | Meets every stated need |
| True on its own | Answers this ask |
| Does more than asked | Does just what is asked |

When two options both work, the one that does just what is asked usually wins.

## Worked example

This example is generic on purpose; the method is the same for any exam.

> A team must keep log files for one year. The logs are almost never read. The team wants the lowest storage cost. Which storage should they use?

- **Ask:** which storage to use.
- **Deciding requirement:** lowest cost for data that is kept but rarely read.

Now test each option:

| Option | Verdict | Reason |
|---|---|---|
| A premium, fast storage tier | Out | You pay for speed the data does not need |
| A local disk on one server | Out | The logs would be lost if that server is replaced, which breaks the one-year need |
| A database table | Out | Databases are built for frequent queries, which this data does not need |
| An archive storage tier | Fits | Archive tiers are designed for data you keep but rarely read |

Notice that you did not need every product detail. You needed the requirement, and one reason why each wrong option fails it. For the exact behaviour and pricing of storage tiers on a real platform, check the current documentation and pricing page.

## When you are still unsure

- If two options remain, reread the stem for a second requirement. A partly right option usually misses it.
- If a question asks for more than one answer, the instructions tell you how many. Test each option on its own.
- If you are still stuck, choose the best of what is left rather than leaving it blank, and flag it to return to if your exam allows that. Check your exam's own rules.

## Try it

1. Find a set of official sample or practice questions for the exam you are preparing for. Check the exam's official page for what is available.
2. Take ten scenario questions. Before you look at the options, write down the ask in one short line.
3. Underline the deciding requirement in the stem and rewrite it in a few words.
4. For each option, write one short reason why it fits or fails that requirement.
5. Choose your answer, then check it against every stated need in the stem.
6. Compare with the answer key. For any you got wrong, note which distractor type caught you.

Nothing is created in an account, so there is nothing to clean up.

## Common mistakes

- Reading the options before the ask, so the first familiar product name pulls you in.
- Choosing a true statement that answers a different question.
- Stopping at the first requirement and missing a second one that a partly right option fails.
- Picking the most powerful or most complete option when the scenario asked for the least cost or effort.
- Changing an answer without a new reason from the stem.

## Key terms

- **Scenario question:** a question that describes a situation and asks you to choose what fits it.
- **Stem:** the part of the question that describes the situation.
- **Ask:** the sentence that states what you are choosing, usually the last one.
- **Deciding requirement:** the words in the stem that rule most options out.
- **Distractor:** a wrong option written to look right.
- **Elimination:** removing options that fail a requirement before you choose.
