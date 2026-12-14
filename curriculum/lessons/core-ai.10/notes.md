# MCP in one picture

Your AI assistant can write code, but it cannot see the ticket you are working on, the test database or the design notes in your team's wiki. Each of those needs a connection. The Model Context Protocol (MCP) is the standard that many AI tools now use to make that connection the same way every time.

## What MCP is and why it matters

MCP is an open protocol. It defines how an AI application finds and uses outside tools and data. Anthropic first published it, and many chat apps, IDEs and agent frameworks now support it. A common way to picture it is a USB-C port for AI applications: one standard plug, many devices.

Before a shared standard, every AI application wrote its own connector for every outside system. Three apps and four systems meant twelve separate connectors, each with its own format, bugs and updates. With MCP, each app implements the protocol once and each system exposes it once. Three apps and four systems need seven pieces, not twelve.

MCP gives a model **access**, not better judgement. The model still decides when to use a tool, and it can still choose badly.

## The three roles

| Role | What it is | Example |
|---|---|---|
| Host | The AI application you use. It runs the conversation with the model | A chat app, or an IDE with an agent |
| Client | A part of the host that manages one connection to one server | A host with three servers runs three clients |
| Server | A small program that wraps an outside system and speaks MCP | A server in front of a ticket system |

The key point is this: **the model never talks to a server directly.** The model only proposes a tool call. The host decides what is sent and when, and its client sends the request.

## What a server can offer

- **Tools**: actions the model can ask to run, such as searching tickets or creating a branch. Tools are the most used.
- **Resources**: data the application can read and add as context, such as a file, a database schema or a document.
- **Prompts**: ready-made templates a user can pick, such as a standard review checklist.

Every tool has a name, a description and an input schema. The input schema is a JSON Schema that describes the tool's arguments. The model reads the descriptions to decide which tool fits, so clear descriptions matter.

## How a tool call flows

1. The host starts or connects to the server. The client and the server exchange an initialize message and agree on what each side supports.
2. The client asks for the list of tools with the `tools/list` method. The server returns each tool's name, description and input schema.
3. The host gives those tool descriptions to the model, along with your request.
4. The model decides it needs a tool and produces the tool name and the arguments.
5. The host sends `tools/call` through the client. It often asks you to approve the call first.
6. The server does the work and returns the result. The host adds the result to the conversation, and the model continues.

All messages use JSON-RPC 2.0. This is a simple format for requests and responses written as JSON.

## Two ways to connect

| | Standard input and output (stdio) | Streamable HTTP |
|---|---|---|
| Where the server runs | A local process on your machine | A remote service on the network |
| How it starts | The host launches the server | The client connects to a URL |
| Permissions | Acts with your local permissions | Usually needs sign-in, often OAuth, and acts with what that sign-in allows |

Some tools still show an older HTTP transport based on server-sent events. Check the current MCP specification for the recommended transports.

## Worked example

A ticket system has an MCP server with a tool called `get_ticket`. First, the client asks which tools exist:

```json
{"jsonrpc": "2.0", "id": 1, "method": "tools/list"}
```

The server replies with its tool list. Later, the model decides it needs ticket `T-42`, and the host sends:

```json
{"jsonrpc": "2.0", "id": 2, "method": "tools/call",
 "params": {"name": "get_ticket", "arguments": {"ticket_id": "T-42"}}}
```

The server fetches the ticket and returns the result as content:

```json
{"jsonrpc": "2.0", "id": 2,
 "result": {"content": [{"type": "text", "text": "T-42: Login page times out"}]}}
```

The model produced only the tool name and the arguments. The client and the server did the actual work.

## Risks and limits

- **A server is code you choose to trust.** Install servers only from sources you know.
- **Prompt injection.** Tool descriptions and tool results go straight into the model's context. A hostile server or a poisoned document can carry hidden instructions.
- **Least privilege.** Give servers tokens with the smallest permissions they need. Read each tool call before you approve it.
- **More is not better.** Many tools can make the model's choice harder and fill its context, so connect only what the task needs. Some hosts limit how many tools can be active at once. Check your tool's documentation.

## Try it

You need Node.js (an LTS version) on your machine or in a cloud development environment. You will use the MCP Inspector, a test tool from the MCP project, with the reference "everything" test server.

1. Check Node.js. Run `node --version`. It should print a version number.
2. Start the Inspector with the test server:

   ```bash
   npx @modelcontextprotocol/inspector npx -y @modelcontextprotocol/server-everything
   ```

   npx downloads both packages and prints a local address for the Inspector. The address may include a session token. Open it in your browser if no tab opens.
3. In the Inspector, check that the transport type is STDIO, then select **Connect**.
4. Open the **Tools** tab and select **List Tools**. This sends `tools/list`. Read each tool's name, description and input schema.
5. Pick a simple tool such as `echo`. Tool names can change between versions. Fill in its argument and select **Run Tool**. This sends `tools/call`, and the result appears below the form.
6. Open the **Resources** and **Prompts** tabs to see the other two things a server can offer.
7. Clean up. Press Ctrl+C in the terminal to stop the Inspector and the server, then close the browser tab.

## Exam tips

- Know the three roles. The host is the AI app, the client holds one connection per server, and the server wraps the outside system. The model never calls a server directly.
- Tell the three server offerings apart. Tools are actions, resources are data for context, and prompts are templates.
- In GitHub Copilot, agent mode uses MCP tools, and by default it asks you to confirm a tool call. If a scenario needs live data or actions from an outside system, look for an MCP server, not a longer prompt.
- Expect questions on risk. Untrusted servers and tool output can carry prompt injection. Organization policy can control MCP use, so check the current policy names in the GitHub documentation.

## Key terms

- **Model Context Protocol (MCP)**: an open protocol for connecting AI applications to outside tools and data.
- **Host**: the AI application that runs the conversation and decides what is sent to servers.
- **MCP client**: the part of the host that manages one connection to one server.
- **MCP server**: a program that exposes tools, resources and prompts for an outside system.
- **Tool / resource / prompt**: an action the model can request / data for context / a template the user picks.
- **JSON-RPC 2.0**: the request and response format that MCP messages use.
- **Transport**: how messages travel, either stdio for local servers or Streamable HTTP for remote ones.
