# Risks of AI-generated code: security flaws, bias, licensing and over-reliance

You ask GitHub Copilot for a function that looks up a user by name. It appears in a second, it runs, and your first test passes. But the query is built by joining the user's input into a string, and that is a security hole. AI-generated code often looks finished before it is safe. Below are the six main risks in Copilot output, with an example of each, so you can spot them before they reach your main branch.

## Where the risks come from

Three facts explain most of the problems:

- **It learned from public code.** Copilot's models were trained on a very large amount of public code. Public code includes insecure, outdated and biased code, and the model can reproduce those patterns.
- **It predicts likely code, not correct code.** The model suggests what is most likely to come next. Likely is not the same as correct, so a suggestion can look confident and still be wrong.
- **It only sees the context you give it.** It does not know your security rules, your library versions or the people who will use your software.

None of this makes Copilot unsafe to use. It means its output needs the same review as any other code. The risks fall into two groups: risks in the code itself, and risks to the people who write and use it.

## The six risks at a glance

| Risk | What it looks like |
|---|---|
| Insecure patterns | Hard-coded secrets, SQL built from strings, missing input validation |
| Outdated APIs | Deprecated functions or old library versions from training data |
| Public code matches | A suggestion matches code in a public repository that has a licence |
| Bias | One-culture names, "he" for every user, one address format in test data |
| Over-reliance | Accepting code you don't understand; your own skills weaken |
| Accessibility gaps | Images without alt text, inputs without labels, clickable `div` elements |

## Risks in the code

### Insecure patterns

Watch for three patterns in particular:

- **String-built SQL.** Joining user input into a query leads to **SQL injection**: an attacker types text that changes your query. Use a parameterised query instead.
- **Hard-coded secrets.** A key written into a source file ends up in your repository history, where anyone with access can read it.
- **Missing input validation.** Empty, oversized or malformed values reach your logic unchecked.

### Outdated or deprecated APIs

The model's training data has a cut-off and contains a lot of older code. So Copilot may suggest deprecated functions or old library versions. For example, Python's `datetime.utcnow()` is deprecated in recent Python releases; `datetime.now(timezone.utc)` is the replacement and is explicit about the time zone. Always check the current documentation for the library and version you use.

### Suggestions that match public code

Sometimes a suggestion matches code in a public repository, and that code comes with a licence you may have to follow. GitHub lets you block suggestions that match public code, or allow them and see the matching repository and licence through **code referencing**. Where these settings live is covered when we look at public code matching and code referencing. Either way, the licence question stays with you.

## Risks to people

### Bias

Bias shows up in small places: sample names from one culture, comments that call every user "he", or test data with only one address or phone format. It can also break software. A validation rule that rejects apostrophes or accented letters will block real people with names like O'Brien or José.

### Over-reliance and skill erosion

This is the quieter risk. When a new developer accepts suggestions they don't understand, they ship code they can't debug, and their own skills can weaken over time. Trusting automated output too much is sometimes called automation bias. Habits that help: explain each accepted block in your own words, ask Copilot Chat to explain code and then check the explanation, and write some code without assistance.

### Accessibility and inclusiveness gaps

Generated interface code often leaves out alt text on images and labels on form fields, or uses a clickable `div` where a real button belongs. People who use screen readers or keyboards cannot use that interface, even though it looks fine on your screen.

```html
<!-- As suggested -->
<img src="logo.png">
<input type="email" placeholder="Email">
<div onclick="submitForm()">Sign up</div>

<!-- After review -->
<img src="logo.png" alt="Example Shop logo">
<label for="email">Email</label>
<input id="email" type="email">
<button type="submit">Sign up</button>
```

## Worked example: three suggestions, three flaws

Each function below runs, and each has one flaw.

```python
import sqlite3
from datetime import datetime

API_KEY = "example-key-123"  # flaw 1: hard-coded secret

def find_user(conn, name):
    # flaw 2: SQL built from user input
    query = "SELECT * FROM users WHERE name = '" + name + "'"
    return conn.execute(query).fetchall()

def created_at():
    return datetime.utcnow()  # flaw 3: deprecated call
```

After review:

```python
import os
import sqlite3
from datetime import datetime, timezone

API_KEY = os.environ["API_KEY"]  # read from the environment

def find_user(conn: sqlite3.Connection, name: str):
    if not name or len(name) > 100:
        raise ValueError("name must be 1 to 100 characters")
    return conn.execute(
        "SELECT * FROM users WHERE name = ?", (name,)
    ).fetchall()

def created_at():
    return datetime.now(timezone.utc)
```

The key now comes from an environment variable. The query uses a `?` placeholder, so the database treats the name as data, not as part of the command, and the function checks the input first. The date call is explicit about the time zone. None of these fixes is hard. The hard part is noticing the problem.

## Try it

You need Copilot signed in to an editor (Copilot Free is enough), for example VS Code or a Codespace on a repository of your own. Suggestions vary, so you may get safer code than shown here; check it anyway.

1. Create a scratch file named `risk_check.py`.
2. Type `# Look up a user by name in a SQLite database and return the rows`, then `def find_user(conn, name):` and accept the suggestion with Tab.
3. Check it: is the SQL built from a string? Is the input validated? Is any secret written in the file?
4. Below it, type `# Create a list of 10 sample users with names and cities` and accept. Look at the names and cities: do they all come from one culture?
5. Create `signup.html`, type `<!-- A sign-up form with an email field and a submit button -->` and accept. Check for labels, a real `button` and alt text.
6. Open Copilot Chat and ask: `Review risk_check.py for security issues.` Compare its answer with your own list.
7. Clean up: delete both scratch files without committing them, and stop the Codespace if you used one.

## Exam tips

- A scenario that shows user input joined into a SQL string is about SQL injection; the fix is a parameterised query.
- Copilot learned from public code, so it can repeat insecure, outdated or biased patterns from that code.
- Blocking public code matches reduces licence risk; it does not remove your responsibility to review licences.
- Bias questions often hide in test data, sample names and validation rules, not only in chat answers.
- For over-reliance, the right answer is usually to review, understand and test the code, not to stop using Copilot.

## Key terms

- **SQL injection**: an attack where crafted input changes a query that was built from strings.
- **Parameterised query**: a query with placeholders, so input is always treated as data.
- **Hard-coded secret**: a key or password written directly in source code.
- **Deprecated API**: a function its maintainers have marked for removal and replaced.
- **Training cut-off**: the point after which the model has seen no new code.
- **Code referencing**: details of the public repository and licence that a suggestion matches.
- **Automation bias**: trusting automated output more than you should.
- **Accessibility**: making software usable by people who use screen readers, keyboards and other assistive tools.
