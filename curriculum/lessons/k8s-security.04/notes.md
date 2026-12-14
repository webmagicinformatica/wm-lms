# Runtime threat detection with Falco

A container has run quietly for weeks. Then, at two in the morning, someone opens a shell inside it. Was that an engineer fixing a problem, or an attacker who found a way in? Your image scanners and admission policies all ran before that container started. None of them can tell you what is happening inside it now. That is the job of runtime threat detection.

## What it is and why it matters

Falco is an open source runtime security tool. It is a graduated project of the Cloud Native Computing Foundation (CNCF). Falco watches what processes in your containers and hosts actually do, compares that activity with a set of rules, and raises an alert when something matches.

- Image scanning and admission control check what you **deploy**. They cannot see what a container does after it starts.
- Many attacks only show up at runtime: a shell in a container, a read of a sensitive file, an unexpected outbound connection.
- Falco **detects and reports**. It does not block the action. Responding is a separate step, done by a person or by an automated tool.

## How it works: system calls as the signal

Whenever a program starts a process, opens a file or makes a network connection, it asks the Linux kernel to do it through a **system call**. Starting a program uses `execve`, opening a file uses `open` or `openat`, and connecting uses `connect`.

All containers on a node share that node's kernel. So one agent watching system calls on the node can see activity in every container on it.

1. Falco usually runs on every node as a Kubernetes **DaemonSet** (one pod per node).
2. A driver in the kernel captures system call events. In current releases this is usually an **eBPF** probe. eBPF lets small, verified programs run safely inside the kernel. Check the Falco documentation for the drivers your kernel supports.
3. The Falco engine adds context to each event: the process and its command line, the user, the container image, and the Kubernetes pod and namespace.
4. The engine checks the event against its rules.
5. When a rule matches, Falco writes an alert to its outputs.

Falco can also read other event sources through plugins, such as Kubernetes audit logs. System calls remain its core signal.

## Rules: condition, output and priority

| Field | What it holds |
|---|---|
| `rule` | The rule's name |
| `desc` | A short description |
| `condition` | When to fire, written with event fields such as `proc.name` |
| `output` | The alert message, with fields such as `%user.name` filled in |
| `priority` | How severe it is, from `EMERGENCY` down to `DEBUG` |
| `tags` | Labels you can filter on |

Rules files also hold **macros** (reusable pieces of a condition) and **lists** (named sets of values). In Falco's default rules file, `spawned_process` means a new process started, `container` means the event happened inside a container, and `shell_procs` means the process is a shell such as `bash` or `sh`.

Here is a simple custom rule that uses those default macros:

```yaml
- rule: Shell in container (example)
  desc: An interactive shell started inside a container
  condition: spawned_process and container and shell_procs and proc.tty != 0

  output: Shell in container (user=%user.name pod=%k8s.pod.name ns=%k8s.ns.name cmd=%proc.cmdline)
  priority: WARNING
  tags: [container, shell]
```

`proc.tty != 0` means a terminal is attached. Falco's default rules already include a similar rule called **Terminal shell in container**. It fires on exactly what happens when someone runs `kubectl exec -it` into a pod. The default rule set is kept small on purpose; check the Falco documentation for the current rules.

## Tuning rules to cut noise

Some rules will fire for normal work. An alert that fires a hundred times a day gets ignored, and then the real one is missed too. So you tune:

- Put your changes in **your own rules file**, loaded after the defaults (for example `falco_rules.local.yaml` or a file in `rules.d`). Do not edit the default file, or an upgrade will overwrite your work.
- Use `override` to append an exception to a rule's condition.
- Keep each exception **narrow**: one namespace or one image, never all containers.
- Set a **minimum priority** in Falco's configuration so low-level events are not sent at all.

```yaml
# falco_rules.local.yaml (loaded after the default rules)
- rule: Terminal shell in container
  condition: and not k8s.ns.name = "debug-tools"
  override:
    condition: append
```

With the Helm chart, you pass your own rules through the chart values; check the chart's README.

## Where alerts go

- Falco's built-in outputs include standard output, a file, syslog, a program and an HTTP endpoint. In Kubernetes, standard output means you can read alerts in the Falco pod logs.
- Set `json_output: true` for structured alerts that other tools can parse.
- **Falcosidekick** is a companion service that receives each alert and forwards it to many destinations: chat tools such as Slack or Microsoft Teams, log stores and SIEMs.
- A **SIEM** (security information and event management system) collects security events from many sources so analysts can correlate them.
- A good pattern: send urgent, high-priority alerts to a chat channel; send everything to the SIEM.

```bash
helm upgrade falco falcosecurity/falco --namespace falco \
  --set falco.json_output=true \
  --set falcosidekick.enabled=true \
  --set falcosidekick.config.slack.webhookurl="https://chat.example.com/webhook/REPLACE_ME" \
  --set falcosidekick.config.slack.minimumpriority=warning
```

Replace the webhook with your own. Option names differ for each destination, so check the Falcosidekick documentation.

## Worked example: someone execs into a pod

1. Someone runs `kubectl exec -it web -- sh`, and a shell starts inside the pod `web`.
2. The kernel sees a new process start (`execve`). Falco captures the event and adds the pod and namespace.
3. The shell rule matches: a new process, in a container, a shell, with a terminal attached.
4. The alert goes to Falco's output and, through Falcosidekick, to chat and the SIEM.
5. The alert tells you a shell was opened. To learn **who** ran the exec, you look at the Kubernetes audit log, which records the user who called exec on that pod.

## Detection vs admission control

| Admission policy | Runtime detection |
|---|---|
| Checks a workload before it starts | Watches a workload while it runs |
| Can block a bad workload | Reports, does not block |
| Reads the manifest | Reads system calls |

You want both: one keeps known bad things out, the other catches what gets past it.

## Try it

You need a Linux-based test cluster where Falco can load its driver, such as kind on a Linux machine. Some hosted environments do not allow kernel access; check the Falco documentation. Everything here is free and local.

1. Create a cluster: `kind create cluster --name falco-lab`.
2. Add the chart repository:
   ```bash
   helm repo add falcosecurity https://falcosecurity.github.io/charts
   helm repo update
   ```
3. Install Falco and wait until its pod shows `Running`:
   ```bash
   helm install falco falcosecurity/falco --namespace falco --create-namespace
   kubectl -n falco get pods
   ```
4. Start a test pod and open a shell in it, then type `exit`:
   ```bash
   kubectl run web --image=nginx
   kubectl wait --for=condition=Ready pod/web
   kubectl exec -it web -- sh
   ```
5. Read the alert. You should see a line about a shell in a container that names the pod `web`:
   ```bash
   kubectl logs -n falco -l app.kubernetes.io/name=falco -c falco | grep -i shell
   ```
6. Clean up:
   ```bash
   kubectl delete pod web
   helm uninstall falco --namespace falco
   kubectl delete namespace falco
   kind delete cluster --name falco-lab
   ```

## Common mistakes

- Treating Falco as prevention. It reports; you still need a response process.
- Editing the default rules file instead of using your own rules file.
- Writing broad exceptions, such as skipping all containers, that hide real attacks.
- Sending every alert to chat, so people stop reading them.
- Never testing that an alert actually reaches its destination.

## Key terms

- **Runtime threat detection**: watching running workloads for suspicious behaviour.
- **System call**: a request from a program to the kernel, such as starting a process.
- **eBPF**: a way to run small, verified programs safely inside the Linux kernel.
- **Macro**: a reusable piece of a Falco rule condition.
- **Falcosidekick**: a companion that forwards Falco alerts to other tools.
- **SIEM**: a system that collects and correlates security events from many sources.
