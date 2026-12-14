# Generating unit and integration tests with Copilot

You ask Copilot for tests, and it writes a full test file in seconds. Every test passes. That feels like progress. But a passing test proves only one thing: the code does what the test expects. If the test expects the wrong thing, it hides a bug instead of catching it.

## What it is and why it matters

Copilot can write two kinds of test for you:

- **Unit tests**: small tests for one function, with no outside services.
- **Integration tests**: tests that run several parts together, such as a web route and its handler.

This saves time on setup and on repetitive cases. The risk is that Copilot builds tests mostly from the code it can see. It knows what the code does, not what the code was supposed to do. The requirement, meaning the rule the code should follow, has to come from you: in your prompt, or in your review.

## How /tests works

1. Select a function, or open the file you want to test.
2. In Copilot Chat or inline chat, type `/tests`. Copilot reads the selection and nearby project context, and proposes tests.
3. Review the proposed tests, apply them, and run them.

Copilot often detects the test framework you already use. Name it anyway, so the result has the style you want:

```text
/tests using pytest. Put the tests in test_shipping.py and use plain assert statements.
```

Slash commands differ between editors. Check your editor's Copilot documentation for the commands it supports.

## Ask for the tests you actually need

A first answer usually covers the happy path: normal input that works. Follow up and ask for more.

| Ask for | What it means | Example follow-up |
|---|---|---|
| Edge cases | Unusual input: empty, zero, negative, very large, missing | "Add tests for an empty title and a negative quantity." |
| Boundary values | Values just below, at and just above a limit | "The rule changes at 50. Test 49, 50 and 51." |
| Mocks | Fake versions of networks, databases or clocks | "Mock the HTTP call so the test never uses the network." |
| Fixtures | Shared setup that pytest passes to each test that needs it | "Create a pytest fixture for the test client." |
| Integration tests | Real requests through the framework's test client | "Call GET /health and check the status and the body." |

When you ask for boundaries, state the rule too. "Orders of 50 or more ship free" lets Copilot write the right expected values. "Test the boundary" alone lets it copy whatever the code does.

## Mocks for external services

Unit tests should be fast and give the same result every run, so they should not call real services. Here is a function that fetches an exchange rate, and a test that replaces the HTTP call with a mock.

```python
# rates.py
import requests

def get_rate(currency):
    response = requests.get(f"https://api.example.com/rates/{currency}", timeout=5)
    response.raise_for_status()
    return response.json()["rate"]
```

```python
# test_rates.py
from unittest.mock import Mock, patch

from rates import get_rate

def test_get_rate_returns_rate():
    fake = Mock()
    fake.json.return_value = {"rate": 1.25}
    with patch("rates.requests.get", return_value=fake) as mock_get:
        assert get_rate("EUR") == 1.25
    mock_get.assert_called_once()
```

`patch` swaps `requests.get` inside the `rates` module for the duration of the `with` block, so the test never touches the network.

## Integration tests for API routes

For a web API, an integration test sends a request through the framework and checks the response. With FastAPI, the test client needs the `httpx` package installed.

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI()

@app.get("/health")
def health():
    return {"status": "ok"}

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

Ask Copilot to check both the status code and the body, and to include an error case, such as a request for an item that does not exist.

## Worked example: a test that passes for the wrong reason

The rule says orders of 50 or more ship free. The code has a bug: it uses `>` where it needs `>=`.

```python
# Rule: orders of 50 or more ship free
def shipping_fee(order_total):
    if order_total > 50:
        return 0
    return 5
```

Run `/tests` on this function, and you may get a test like this:

```python
def test_fee_at_threshold():
    assert shipping_fee(50) == 5
```

It passes. It does not catch the bug; it asserts the bug. Now it will defend the wrong behaviour against anyone who tries to fix it. Rewrite the expected value from the rule:

```python
def test_fee_at_threshold_ships_free():
    assert shipping_fee(50) == 0
```

This test fails. Change `>` to `>=`, run it again, and it passes. For every generated assertion, ask: where did this expected value come from, the rule or the code?

## Test-first: you write the test, Copilot writes the code

You can reverse the order. Write the test yourself, because the test is where the requirement lives. Run it and watch it fail. Then ask Copilot to write the code that makes it pass. In agent mode, Copilot can run the tests itself, with your approval for each command, and keep changing the code until they pass. You still review the code, but now the tests check your rule, not Copilot's guess.

## Try it

You need Python, VS Code or a Codespace, and Copilot signed in.

1. Create a folder and install pytest:

```bash
mkdir copilot-tests-demo
cd copilot-tests-demo
python -m pip install pytest
```

2. Create `shipping.py` with the `shipping_fee` function above, including the rule comment. Open the folder in VS Code.
3. Select the function, open inline chat and type `/tests using pytest`. Save the result as `test_shipping.py`.
4. Run `python -m pytest -q`. You should see a line of dots and a count of passed tests.
5. Find the test for an order of exactly 50. Does it expect `0` (the rule) or `5` (the bug)?
6. In chat, ask: "Add boundary tests for 49, 50 and 51. Rule: orders of 50 or more ship free." Add them and run the tests again. The test for 50 should now fail.
7. Change `>` to `>=` in `shipping.py` and run `python -m pytest -q` again. All tests should pass.
8. Clean up: delete the `copilot-tests-demo` folder.

## Exam tips

- `/tests` generates tests for the selected code. Naming the framework in the prompt gives you the test style you want.
- The first answer tends to cover the happy path. Ask explicitly for edge cases and boundary values.
- Generated tests reflect the code's current behaviour. A passing generated test does not prove the code is correct; check each assertion against the requirement.
- Mocks and fixtures keep unit tests isolated from networks, databases and clocks. Integration tests call real routes through a test client.
- In a test-first scenario, you write the test and Copilot writes the code that makes it pass.

## Key terms

- **Unit test**: a small test of one function or class, isolated from outside services.
- **Integration test**: a test that runs several parts together, such as a route, its handler and its response.
- **Edge case**: an unusual input, such as empty, zero, negative or very large.
- **Boundary value**: a value just below, at or just above a limit in a rule.
- **Mock**: a fake object that stands in for a real dependency during a test.
- **Fixture**: shared setup that the test framework provides to each test that asks for it.
- **Test-first**: writing the test before the code, so the requirement is fixed before the implementation.
