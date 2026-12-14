# Testing with pytest

You wrote a small script that parses some settings, and it works. A month later you change one line, and a different part of the script quietly stops working. Nobody notices until a scheduled job fails. A few short automated tests would have caught the problem the moment you made the change.

## What pytest is and why it matters

pytest is a testing framework for Python. A testing framework is a tool that finds your tests, runs them and reports which ones passed and which ones failed. pytest keeps tests small and readable:

- A test is a plain Python function. You don't need a class or a special base type.
- You check results with Python's normal `assert` statement.
- You don't register tests anywhere. pytest finds them by their names.
- When a test fails, pytest shows the failing line with the actual value next to the expected one.

Tests matter most when code changes. This includes a refactor, a dependency upgrade, or an edit suggested by a colleague or a tool. Run the tests before and after the change, and you know whether the behaviour stayed the same.

## How pytest finds and runs tests

You run one command, `pytest`, from your project folder. Finding the tests is called **test discovery**:

1. pytest searches the current folder and the folders below it.
2. It collects files named `test_*.py` or `*_test.py`.
3. Inside those files, it collects functions whose names start with `test`. It also collects methods with that prefix inside classes whose names start with `Test`. Those classes must not have an `__init__` method.
4. It runs each test on its own and prints a short report.
5. It exits with code 0 when every test passed, 1 when some tests failed, and 5 when it found no tests at all.

The exit code is how a CI pipeline knows to stop when a test fails. A CI pipeline is an automated build that runs on every change.

Names matter. A file called `checks.py` is never collected, however many test functions it contains. Rename it to `test_checks.py`.

## Writing assertions

Inside a test, you call your code and assert something about the result. pytest rewrites `assert` statements, so a failure report shows the values on both sides of the comparison. You don't need special methods like `assertEqual`.

For error cases, use `pytest.raises` as a context manager. The test passes only if the code inside the `with` block raises the exception you name.

A good shape for a test is **arrange, act, assert**: set up the input, call the code, check the result.

## A worked example

Here is a small function you might find in an automation script. It turns a duration such as `5m` into seconds. Save it as `durations.py`:

```python
def parse_duration(text):
    units = {"s": 1, "m": 60, "h": 3600}
    number, unit = text[:-1], text[-1:]
    if unit not in units or not number.isdigit():
        raise ValueError(f"bad duration: {text}")
    return int(number) * units[unit]
```

Save the tests next to it as `test_durations.py`:

```python
import pytest
from durations import parse_duration


def test_minutes():
    assert parse_duration("5m") == 300


@pytest.mark.parametrize("text, expected", [("30s", 30), ("2h", 7200)])
def test_units(text, expected):
    assert parse_duration(text) == expected


def test_bad_unit():
    with pytest.raises(ValueError):
        parse_duration("5x")
```

- `test_minutes` is the simplest possible test: one call, one assert.
- `test_units` uses **parametrize**, which runs one test once for each set of inputs you list. Each case is reported on its own, so this counts as two tests.
- `test_bad_unit` checks the error path with `pytest.raises`.

Run `pytest -v` in that folder. You see one line per test, each marked as passed, and a summary that says 4 passed.

## Useful options

| Command | What it does |
|---|---|
| `pytest` | Discover and run all tests from the current folder |
| `pytest -v` | Show one line per test |
| `pytest -q` | Show less output |
| `pytest -x` | Stop at the first failure |
| `pytest -k minutes` | Run only tests whose names match the expression |
| `pytest test_durations.py::test_minutes` | Run exactly one test |

## Fixtures and parametrize

These two features are easy to mix up.

- A **fixture** sets up something a test needs, such as a temporary folder, a sample file or a test client. You request a fixture by using its name as an argument of the test function.
- **Parametrize** runs the same check with many inputs, with less copy-paste between tests.

pytest ships with built-in fixtures. For example, `tmp_path` gives each test its own temporary folder:

```python
def test_writes_report(tmp_path):
    report = tmp_path / "report.txt"
    report.write_text("ok")
    assert report.read_text() == "ok"
```

Fixtures that several test files share go in a file called `conftest.py`. pytest makes them available to the tests in that folder and the folders below it, with no import needed.

## Try it

1. Create a folder and a virtual environment, then activate it. On macOS or Linux:

   ```bash
   mkdir pytest-demo
   cd pytest-demo
   python3 -m venv .venv
   source .venv/bin/activate
   ```

   On Windows, run `python -m venv .venv` and then `.venv\Scripts\activate` instead.
2. Install pytest with `pip install pytest`, then run `pytest --version`. It prints the installed version.
3. Create `durations.py` and `test_durations.py` with the code from the worked example.
4. Run `pytest -v`. You should see four tests marked as passed.
5. Break the code on purpose: change `60` to `6` in `durations.py` and run `pytest` again. `test_minutes` fails, and the report shows that 30 does not equal 300. Change it back and confirm all four tests pass.
6. Run `pytest -k minutes` and check that only one test runs.
7. Clean up: run `deactivate`, move out of the folder with `cd ..`, and delete it with `rm -rf pytest-demo` (on Windows: `rmdir /s /q pytest-demo`).

## Exam tips

- Scenario questions about generating tests assume you can read a pytest test: a function named `test_...` with a plain `assert` inside.
- A passing test is not automatically a useful test. Check that the assertion states the expected behaviour, not just whatever the code returns today.
- Edge cases and boundary values, such as empty input or an invalid unit, are where tests most often fall short. Ask for them explicitly.
- Know which tool fits: `pytest.raises` for error cases, parametrize for many inputs, fixtures for setup.
- Running the tests before and after a change is what lets you accept a refactor or a suggested edit with confidence.

## Key terms

- **Test function**: a function whose name starts with `test`, collected and run by pytest.
- **Assertion**: an `assert` statement; if its condition is false, the test fails.
- **Test discovery**: how pytest finds tests by file, class and function names.
- **Fixture**: a function that sets up something a test needs, requested by argument name.
- **Parametrize**: running one test once for each set of inputs.
- **conftest.py**: a file for fixtures shared by several test files.
- **Exit code**: the number pytest returns; 0 means every test passed.
