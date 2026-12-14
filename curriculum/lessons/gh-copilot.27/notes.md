# Copilot for security and code quality

## Why this matters

A function takes a name from a web form and pastes it straight into a SQL query. It works in every test you run. It is also an open door for an attacker. Flaws like this are easy to write, easy to miss in review and easy for AI tools to repeat, because they appear often in public code.

GitHub Copilot can help you find and fix them. It is not a security scanner, though. You need to know what Copilot does well, where automated tools such as code scanning take over, and how to prove a fix actually works.

## What Copilot can and cannot do

Copilot Chat can act as a security reviewer when you ask it to. It can:

- read a function and list likely security issues
- explain the risk of each issue in plain words
- propose a fix and explain it
- write a test that shows the flaw and proves the fix

Its limits matter just as much:

- It is **best effort**. It only reads the code and context it is given, and it can miss problems.
- Its output is **non-deterministic**: the same question can give a different answer next time.
- A suggested fix can be wrong or incomplete. You stay accountable for every line you accept.

As with any AI chat, never paste real secrets, tokens or regulated data into a prompt to get a review.

## Asking for a security review

The way you ask changes the answer. A focused request has four parts:

1. **Select the function** first, or reference it with `#selection` or `#file`, so chat knows exactly which code you mean.
2. **Say where the input comes from.** A value from an HTTP request is untrusted. Copilot can only judge risk if it knows that.
3. **Ask for each issue, its risk and a fix**, as a short list.
4. **Ask for a test** that fails on the flaw and passes once it is fixed.

```text
#selection Review this function for security issues. The name argument comes
from an HTTP query string, so treat it as untrusted. For each issue, give the
risk in one sentence and a fix. Then write a pytest test that fails on the
current code and passes after the fix.
```

## Three common flaws and their fixes

| Flaw | What goes wrong | Typical fix |
|---|---|---|
| Injection | Input is pasted into a SQL query or a shell command, so it becomes part of the command | Parameterised queries; pass arguments as a list instead of building a command string |
| Unsafe deserialisation | Untrusted bytes are turned back into objects with a format like Python's `pickle`, which can run code while it loads | Use JSON, or a safe loader such as `yaml.safe_load` |
| Missing validation | The code trusts whatever arrives | Check type, length, range and allowed values at the edge of the program, before the input is used |

A **parameterised query** uses a placeholder (such as `?`) in the SQL text and passes the value separately. The database receives the input as data, never as SQL.

## Worked example: fix an injection and prove it

Here is the vulnerable function, in a file called `search.py`:

```python
def find_users(conn, name):
    sql = f"SELECT id, name FROM users WHERE name = '{name}'"
    return conn.execute(sql).fetchall()
```

If `name` is `' OR '1'='1`, the query becomes `WHERE name = '' OR '1'='1'`, which is true for every row. The attacker gets every user.

Copilot's typical fix uses a placeholder:

```python
def find_users(conn, name):
    sql = "SELECT id, name FROM users WHERE name = ?"
    return conn.execute(sql, (name,)).fetchall()
```

Now prove it with a test, in `test_search.py`:

```python
import sqlite3

import pytest

from search import find_users


@pytest.fixture
def conn():
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE users (id INTEGER, name TEXT)")
    db.execute("INSERT INTO users VALUES (1, 'asha')")
    yield db
    db.close()


def test_attack_string_is_plain_text(conn):
    assert find_users(conn, "' OR '1'='1") == []


def test_real_name_still_found(conn):
    assert find_users(conn, "asha") == [(1, "asha")]
```

Against the old code, the first test fails because the attack returns a row. Against the fix, both tests pass. The second test checks that the fix did not break normal behaviour. Now you know the fix works, instead of hoping it does.

## Where code scanning takes over

Copilot Chat only looks when you ask. **Code scanning** runs on its own, on every push or pull request, using an analysis engine such as **CodeQL**. When it finds a problem it raises an **alert**, which is tracked until someone fixes or dismisses it. Repository rules can require code scanning results before a merge.

**Copilot Autofix** suggests fixes for many code scanning alerts. It belongs to GitHub's code security features (historically sold as GitHub Advanced Security), separate from your Copilot plan, and it does not need a Copilot seat. You still review the suggested change and commit it yourself. Availability depends on whether the repository is public and on your security plan, so check the current GitHub documentation.

**Secret scanning** looks for leaked keys and tokens across the whole repository history, and push protection can block a push that contains one.

| Copilot review (chat or pull request) | Code scanning and secret scanning |
|---|---|
| AI reviewer, best effort | Rule-based analysis |
| Answers can vary between runs | Same rules every time |
| Leaves comments; never counts as an approval | Alerts are tracked and can be required before merge |
| Sees the code under review | Secret scanning covers the whole history |

Use both: Copilot to understand and fix issues while you write, scanning to catch what you and Copilot missed.

## Try it

You need an editor with Copilot Chat (VS Code locally or a Codespace) and Python 3.

1. In a terminal, create a folder and install pytest:
   ```bash
   mkdir copilot-security-demo && cd copilot-security-demo
   python -m pip install pytest
   ```
2. Create `search.py` with the vulnerable `find_users` function above.
3. Create `test_search.py` with the tests above and run `python -m pytest -q`. You should see one failed and one passed test: the attack string returned a row.
4. Select `find_users`, open Copilot Chat and send the review prompt from this page.
5. Read the answer. Check that it names SQL injection and proposes a placeholder. Apply the fix yourself.
6. Run `python -m pytest -q` again. You should see two passed tests.
7. Clean up: delete the `copilot-security-demo` folder, and stop the Codespace if you used one.

## Exam tips

- When a scenario needs consistent, repeatable checks on every pull request, the answer is code scanning, not a Copilot Chat review.
- Copilot Autofix is a code scanning feature that suggests fixes for alerts. It is not Copilot Chat and does not need a Copilot seat.
- A Copilot code review never counts as a required approval and does not replace code scanning or secret scanning.
- The developer stays accountable for generated fixes. Verify each one with a test that fails before and passes after.
- For SQL injection, the expected fix is a parameterised query, not escaping strings by hand.

## Key terms

- **SQL injection**: input that becomes part of a SQL query and changes what it does.
- **Parameterised query**: a query with placeholders, where values are passed separately as data.
- **Unsafe deserialisation**: turning untrusted bytes into objects with a format that can run code while loading.
- **Input validation**: checking type, length, range and allowed values before using input.
- **Code scanning**: automated analysis of code on push or pull request that raises tracked alerts.
- **CodeQL**: GitHub's code analysis engine used by code scanning.
- **Copilot Autofix**: suggested fixes for code scanning alerts, part of GitHub's code security features.
- **Secret scanning**: detection of leaked keys and tokens in repository content and history.
