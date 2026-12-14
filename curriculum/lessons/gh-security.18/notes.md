# How CodeQL works: databases, extractors, sources, sinks and data flow

A web form asks for a customer's name. Someone types a quote mark followed by a piece of SQL, and the app passes that text straight into a database query. This is SQL injection. A scanner that only searches for suspicious text would struggle here, because no single line looks wrong. CodeQL finds the problem by following the data.

## Code treated as data

CodeQL is the analysis engine behind GitHub code scanning. It works in two stages.

1. **Extraction.** A language-specific program called an *extractor* reads your code and builds a **CodeQL database**. The database is a relational model of the program. It holds the syntax, the functions and calls, the types, and how values flow between them. It also keeps a copy of the source files, so results can point at exact lines.
2. **Querying.** CodeQL runs **queries** against that database. Each result becomes a code scanning alert with a file, a line and an explanation.

Each database covers one language. A repository with JavaScript and Python gets two databases and two analyses.

## How the database is built

| | Compiled languages | Interpreted languages |
|---|---|---|
| Examples | C and C++, C#, Java and Kotlin, Go, Swift | JavaScript and TypeScript, Python, Ruby |
| How extraction works | The extractor usually watches the build | The extractor reads the source files directly |
| Build needed | Usually yes (`autobuild` or `manual`); some support build mode `none` | No; build mode `none` |

For compiled languages, watching a real build gives the most accurate picture, because the extractor sees exactly what the compiler sees. Build mode `none` creates the database from the source alone. It is easier to set up but can be less complete. Which compiled languages support `none` changes over time, so check the current documentation.

## Queries written in QL

Queries are written in **QL**, a declarative, object-oriented query language. A query describes *what* to look for, and CodeQL works out *how* to find it in the database. The standard libraries for each language model common frameworks. For example, a query already knows that `req.query` in an Express app is user input. Reading and writing queries is covered when we look at configuration files, query packs and custom queries.

## Sources, sinks and sanitizers

Many security queries ask one question: can untrusted data travel from where it enters the program to a place where it can do harm? Think of a detective following stolen money through every account until it lands somewhere it should not.

- **Source**: where untrusted data enters, for example a parameter in a web request.
- **Sink**: where that data could do harm, for example a call that runs a SQL query or a shell command.
- **Sanitizer**: a step that makes the data safe on the way, such as escaping or strict validation. If the data passes through one, the trail stops.

CodeQL raises an alert only when a path exists from a source to a sink without a sanitizer in between.

## Local data flow, global data flow and taint tracking

- **Local data flow** follows a value inside a single function.
- **Global data flow** follows a value across the whole program: through function calls, return values and other files. It finds more, but it takes more work to compute.
- **Taint tracking** goes further than plain data flow. Data flow follows only the same value as it moves. Taint tracking also marks values *derived* from tainted data. If you join a tainted string with other text, the new string is tainted too.

Security queries such as SQL injection use global taint tracking, because input is rarely passed along unchanged.

## Path-problem alerts

Every query has metadata, including `@kind`. A `problem` query reports one location. A `path-problem` query reports the whole route from source to sink. On the alert page in the **Security** tab, select **Show paths** to see each step. Reading the steps tells you where the data came from, and where in the route you could fix it.

## Worked example: a request parameter to a SQL query

```javascript
const express = require("express");
const mysql = require("mysql");

const app = express();
const db = mysql.createConnection({ host: "localhost", user: "app", database: "shop" });

app.get("/users", (req, res) => {
  const name = req.query.name;
  const sql = "SELECT * FROM users WHERE name = '" + name + "'";
  db.query(sql, (err, rows) => res.json(rows));
});

app.listen(3000);
```

1. `req.query.name` is the **source**: it comes from the request's query string.
2. The name is joined into a SQL string. The value is no longer the same, but taint tracking marks the new string as tainted.
3. `db.query(sql, ...)` is the **sink**. There is no sanitizer on the way, so CodeQL reports SQL injection.

The path shown in the alert is: `req.query.name` to `name`, to `sql`, to `db.query`.

The fix is a parameterized query, where the value is sent separately from the SQL text, so no tainted string reaches the sink:

```javascript
db.query("SELECT * FROM users WHERE name = ?", [name], (err, rows) => res.json(rows));
```

## Supported languages

CodeQL supports C and C++, C#, Go, Java and Kotlin, JavaScript and TypeScript, Python, Ruby, Swift, and GitHub Actions workflows. New languages are added over time, so check the supported languages page in the CodeQL documentation. Workflows and the CLI use identifiers such as `c-cpp`, `csharp`, `go`, `java-kotlin`, `javascript-typescript`, `python`, `ruby`, `swift` and `actions`.

## Try it

1. Create a new public repository named `codeql-flow-demo` with a README.
2. Add a file `app.js` containing the worked example above, and commit it to `main`.
3. Go to **Settings > Code security**. Under **Code scanning**, find **CodeQL analysis**, select **Set up > Default**, then **Enable CodeQL**. If the page name differs, check the code scanning documentation.
4. Wait for the run to finish in the **Actions** tab. Then open **Security > Code scanning** and select the SQL injection alert (titled "Database query built from user-controlled sources").
5. Select **Show paths** and match each step to the source, the string join and the sink.
6. Optional: replace the query call with the parameterized version, commit, and wait for the alert to show as fixed.
7. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- CodeQL queries run against a **database** built by an extractor, one per language, not against raw text.
- Compiled languages usually need a build (`autobuild` or `manual`) so the extractor can see the code; interpreted languages need no build. Some compiled languages also support build mode `none`.
- Source = where untrusted data enters; sink = the dangerous operation; sanitizer = a step that stops the path.
- Taint tracking follows *derived* values, such as joined strings; plain data flow follows only the same value.
- `@kind path-problem` queries produce alerts you can open with **Show paths**.

## Key terms

- **CodeQL database**: a relational model of your code, plus a copy of its source, built for one language.
- **Extractor**: the language-specific program that builds the database.
- **QL**: the declarative, object-oriented language CodeQL queries are written in.
- **Source / sink / sanitizer**: where untrusted data enters, where it can do harm, and a step that makes it safe.
- **Taint tracking**: data flow that also follows values derived from untrusted data.
- **Path problem**: a query kind whose alerts show every step from source to sink.
