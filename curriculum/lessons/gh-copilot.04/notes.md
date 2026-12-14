# Using Copilot responsibly: review, test and own every suggestion

Copilot suggests a twenty-line function. The names look sensible, the logic looks right, and you are tempted to press Tab and move on. This is the moment that matters. These notes describe a simple routine that makes sure no Copilot output reaches your main branch unchecked. They also explain why you stay responsible for every line you accept.

## What it means and why it matters

Think of Copilot as a GPS. It gives useful directions, but you still watch the road, and you are the one driving.

Copilot predicts likely code from the context it can see. It does not know your requirements, your data or your security rules unless you check them yourself. When you accept a suggestion, it becomes your code:

- Your name is on the commit.
- You answer for it in code review and in production.
- "Copilot wrote it" is not a defence for a bug or a security flaw.

The practical habit is to review a suggestion the way you would review a pull request from a colleague. Read it, question it, and ask whether it does what you actually meant.

## How a review routine works

Use the same routine every time, whether the suggestion is one line or a whole file:

1. **Your own review.** Read every line. Make sure you could explain it to someone else.
2. **Tests.** Run the existing tests. For new code, write at least one test for the behaviour you expect, including an awkward input or two.
3. **Linter and code scanning.** A linter catches style problems and some risky patterns. Code scanning (on GitHub, commonly with CodeQL) looks for known vulnerability patterns such as injection.
4. **Pull request.** A teammate reviews the change and the same checks run again. A ruleset or branch protection rule can require status checks to pass before merging.
5. **Merge to main.** Only after all of the above.

Each step catches different problems, so no single step is enough on its own.

| Check | Good at catching | Can miss |
|---|---|---|
| Your own reading | Wrong intent, logic errors, unclear names | Issues you do not know to look for |
| Tests | Wrong behaviour for the inputs you test | Inputs you did not think of |
| Linter | Style problems, some risky patterns | Business logic |
| Code scanning | Known vulnerability patterns | Design flaws |
| Teammate review | Fit with the rest of the system | Details nobody ran |

Code scanning is available at no cost for public repositories on GitHub. For private repositories it is part of a paid security product, so check the current plans page.

## Responsible AI principles applied to Copilot

Microsoft and GitHub describe six responsible AI principles. Here is how each becomes a daily habit with Copilot:

- **Reliability and safety:** test generated code before you trust it.
- **Privacy and security:** keep secrets and personal data out of prompts and out of code.
- **Fairness:** check names, examples, comments and test data for bias.
- **Inclusiveness:** check generated user interface code for accessibility.
- **Transparency:** know what the tool can and cannot do.
- **Accountability:** a person, not the tool, owns the result.

## Reading GitHub's transparency documentation

GitHub publishes responsible use documentation for each Copilot feature, for example code completion, Copilot Chat and the coding agent. Each article describes the feature's intended uses, its known limitations and ways to improve results. Read the article for a feature before you rely on it for important work. The content changes as features change, so use the official GitHub Docs rather than a summary.

## When not to use AI

Some work should not go to an AI tool at all:

- **Secrets:** never paste passwords, API keys or tokens into a prompt.
- **Regulated data:** personal, health or payment information. Follow your organization's policy, even when the tool seems harmless.
- **Code you cannot verify:** if you cannot read it, test it or explain it, write it yourself or ask an expert.

## Worked example

You ask Copilot for a function that finds a user by name in a SQLite database. It suggests this:

```python
def find_user(conn, name):
    sql = f"SELECT id, name FROM users WHERE name = '{name}'"
    return conn.execute(sql).fetchone()
```

Your review flags the f-string. A name with an apostrophe breaks the query, and a crafted name can change what the query does. That is SQL injection. The fix is a parameterised query, where the database receives the name as a value, never as part of the SQL:

```python
def find_user(conn, name):
    sql = "SELECT id, name FROM users WHERE name = ?"
    return conn.execute(sql, (name,)).fetchone()
```

A test proves the fix:

```python
import sqlite3

import pytest

from users import find_user


@pytest.fixture
def conn():
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE users (id INTEGER, name TEXT)")
    db.execute("INSERT INTO users VALUES (1, ?)", ("O'Brien",))
    yield db
    db.close()


def test_finds_name_with_apostrophe(conn):
    assert find_user(conn, "O'Brien") == (1, "O'Brien")


def test_injection_returns_nothing(conn):
    assert find_user(conn, "x' OR '1'='1") is None
```

A linter rule for SQL built from strings, and code scanning on the pull request, can flag the original pattern too.

## Try it

1. Open VS Code or a Codespace with Copilot signed in, and create a folder named `copilot-review-demo`.
2. Create `users.py`. Type the comment `# Find a user by name in a sqlite3 connection and return (id, name) or None` and the line `def find_user(conn, name):`. Read what Copilot suggests and check it against the routine above.
3. Make sure the function uses a parameterised query. If it does not, replace it with the reviewed version from the worked example.
4. Create `test_users.py` with the test code from the worked example.
5. Install the tools:

```bash
python -m pip install pytest ruff
```

6. Run the linter's security rules on the function, then the tests:

```bash
ruff check --select S users.py
python -m pytest -q
```

With the reviewed version, ruff reports that all checks passed and pytest reports two passed tests. If you temporarily paste in the suggested f-string version, ruff reports a possible SQL injection (rule S608) and both tests fail.

7. Clean up: delete the `copilot-review-demo` folder, and stop the Codespace if you used one.

## Exam tips

- Accountability always stays with the developer. In a scenario question, the tool, GitHub or the model provider is never the one responsible for merged code.
- The best validation answer usually combines human review with automated checks: tests, linters and code scanning. Passing tests alone is not enough.
- Know the six responsible AI principles and match each to a concrete control.
- GitHub's responsible use (transparency) documentation describes each Copilot feature's intended uses and limitations.
- Secrets and regulated data do not belong in prompts.

## Key terms

- **Accountability:** the principle that a person owns the outcome of code, whoever or whatever wrote it.
- **Linter:** a tool that checks code for style problems and risky patterns without running it.
- **Code scanning:** automated analysis that finds known vulnerability patterns; on GitHub it commonly uses CodeQL.
- **Parameterised query:** a database query that passes values separately from the SQL text, preventing injection.
- **Transparency documentation:** GitHub's responsible use articles that explain what each Copilot feature is for and where it falls short.
