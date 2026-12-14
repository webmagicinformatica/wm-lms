# Logging, audit trails and detection

A storage bucket full of backups disappears late on a Friday night. On Monday, your manager asks three questions: who deleted it, from where, and why did nobody notice? You can answer only if three things are true. The right logs exist, they were kept somewhere an attacker could not change them, and a rule was watching for that kind of event.

## Why logs matter for security

Logs are the evidence of what happened in your systems. In security work they do two jobs:

- **Investigation:** proving who did what, after the fact.
- **Detection:** noticing a dangerous event while it is happening, so a person can act.

Logs on their own do neither job. You need to choose the right ones, protect them, collect them in one place and write rules that turn the important events into alerts.

## Kinds of logs

Not all logs answer the same question.

| Log type | What it records | A question it answers |
|---|---|---|
| Application | What your code did: requests, errors, slow responses | Why did this request fail? |
| System | The operating system and services: crashes, full disks, restarts | Why did this server restart? |
| Audit | Actions against the control plane: create, change, delete, sign-in | Who deleted the bucket? |
| Network flow | Which addresses talked to which, on which port | Did this server talk to an unknown address? |

The **control plane** is the layer of a system that creates, changes and deletes things, such as a cloud provider's API or the Kubernetes API server. When you need to prove who did what, the audit log is where you start.

Every major cloud, every Kubernetes cluster and most hosted services keep an audit log. Examples:

- AWS CloudTrail.
- The Azure Monitor activity log, plus Microsoft Entra ID sign-in and audit logs.
- Google Cloud Audit Logs.
- The Kubernetes API server audit log (on managed clusters, you usually read it through the provider's logging service).
- The GitHub organization audit log.

One caution: control plane actions are usually recorded by default, but reads and writes of the data itself (for example, downloads of objects from a bucket) are often logged separately, may be off by default and can add cost. Check the current documentation for each service you use.

## What a good audit record contains

A useful audit record answers five questions:

1. **Who:** the identity that acted. This can be a person, a service account or a pipeline role.
2. **What:** the action and the resource it touched, for example deleting a bucket called `app-backups`.
3. **When:** a timestamp, ideally in UTC (Coordinated Universal Time), so events from different systems line up.
4. **Where from:** the source IP address and the client, such as a web console, a command line tool or an SDK.
5. **Result:** whether the action was allowed or denied. Denied attempts are often the first sign that someone is probing your systems.

## Protecting the audit trail

An **audit trail** is the full, ordered set of audit records. It is only useful if an attacker cannot quietly change it.

- **Separate store:** send audit logs to a separate account or project that everyday admins cannot write to.
- **No deletes or edits:** use storage that blocks deletes and edits for a set time, often called write once, read many (WORM).
- **Retention:** keep logs for as long as your investigations and your regulators need. Retention periods and costs differ by provider, so check the current pricing page and documentation.
- **No secrets:** tokens, passwords and personal data written into a log become a second leak.

## From logs to alerts

Detection follows the same path in most organizations:

1. **Collect.** Cloud audit logs, cluster audit logs and other sources flow into one central store. Many teams use a **SIEM** (security information and event management) tool, which stores, searches and correlates events from many sources.
2. **Detect.** Detection rules run over the events. A rule is a condition, such as audit logging being turned off, or ten failed sign-ins followed by a success.
3. **Alert.** When a rule matches, it raises an alert with a **severity**. A critical alert pages someone; a low one becomes a ticket.
4. **Respond.** Every alert reaches a named on-call team with a short **runbook**, a written list of first steps. An alert nobody owns is just another log line.

Not every event deserves an alert. Too many alerts train people to ignore them, so tune or remove any rule that fires often and never leads to action.

| Keep as a log | Raise an alert |
|---|---|
| Normal deploys | Audit logging turned off |
| Successful sign-ins | Many failures, then a success |
| Expected admin work | Admin role used from a new place |

## Worked example

Here is a simplified audit event in a generic shape, not any one provider's format:

```json
{
  "time": "2026-01-15T09:12:44Z",
  "actor": "deploy-bot",
  "source_ip": "203.0.113.10",
  "action": "delete_bucket",
  "resource": "bucket/app-backups",
  "result": "success"
}
```

The first fields say who acted, when and from which address. The rest say what happened: a delete on the `app-backups` bucket, and it succeeded. This one event answers the Friday night question. The actor was a pipeline identity called `deploy-bot`, so your next step is to find which pipeline run used that identity, and whether it should have. A good detection rule would also have raised an alert at the time, because deleting a backup bucket is rarely routine.

## Try it

You need a terminal with `jq` installed (Linux, macOS, a Codespace or a cloud shell). If `jq --version` fails, install it with your package manager.

1. Create a small file of sample audit events:

```bash
cat > audit.jsonl <<'EOF'
{"time":"2026-01-15T09:10:02Z","actor":"asha","source_ip":"198.51.100.7","action":"sign_in","resource":"console","result":"failure"}
{"time":"2026-01-15T09:10:09Z","actor":"asha","source_ip":"198.51.100.7","action":"sign_in","resource":"console","result":"failure"}
{"time":"2026-01-15T09:10:15Z","actor":"asha","source_ip":"198.51.100.7","action":"sign_in","resource":"console","result":"success"}
{"time":"2026-01-15T09:12:44Z","actor":"deploy-bot","source_ip":"203.0.113.10","action":"delete_bucket","resource":"bucket/app-backups","result":"success"}
{"time":"2026-01-15T09:13:01Z","actor":"deploy-bot","source_ip":"203.0.113.10","action":"stop_logging","resource":"trail/main","result":"denied"}
EOF
```

2. Find every failed action. You should see the two failed sign-ins for `asha`:

```bash
jq -c 'select(.result == "failure")' audit.jsonl
```

3. Count failures per identity. The output is one line showing `2 asha`:

```bash
jq -r 'select(.result == "failure") | .actor' audit.jsonl | sort | uniq -c
```

4. Write a simple detection rule for risky actions. You should see the bucket delete and the denied attempt to stop logging:

```bash
jq -c 'select(.action == "delete_bucket" or .action == "stop_logging")' audit.jsonl
```

5. For each result, answer the five questions: who, what, when, where from, and the result.
6. Clean up: delete the sample file with `rm audit.jsonl`.

## Common mistakes

- Keeping audit logs in the same account the admins use, where an attacker with admin rights can delete them.
- Assuming data reads and writes are logged by default, then finding nothing during an investigation.
- Writing tokens, passwords or personal data into application logs.
- Mixing time zones across systems, so events cannot be lined up.
- Creating alerts with no owner or runbook, or so many alerts that people stop reading them.

## Key terms

- **Audit log:** a record of actions taken against a system's control plane.
- **Control plane:** the layer that creates, changes and deletes resources.
- **Audit trail:** the full, ordered set of audit records, protected from change.
- **SIEM:** security information and event management; a tool that stores, searches and correlates events.
- **Detection rule:** a condition over events that raises an alert when it matches.
- **Severity:** how urgent an alert is, which decides where it goes.
- **Runbook:** a short, written list of first steps for an alert.
- **WORM:** write once, read many; storage that blocks deletes and edits for a set time.
