/**
 * A pretend Docker that runs entirely in the learner's browser: no server,
 * no real containers. It keeps a small model of images and containers and
 * answers everyday commands the way real Docker does (same table layouts,
 * same error messages), so a lab can teach and check `docker run`, `ps`,
 * `logs`, `inspect`, `stats`... without any infrastructure.
 *
 * Each container gets a simple "behaviour" from its image and options:
 * a server keeps running (nginx, redis, postgres with a password), a
 * misconfigured one crashes (postgres without a password), a script exits
 * (hello-world, alpine echo, python -c), and a job that needs more memory
 * than its --memory limit is OOM-killed (exit 137). Restart policies,
 * wrong -p mappings and `| head`/`| grep` pipes work as in the real thing.
 *
 * Anything it doesn't model gets a clear "not available in this lab"
 * message rather than a fake success.
 */

export type SimEvent = {
  /** Which command ran, e.g. "run", "ps", "curl", "logs". */
  kind: string;
  ok: boolean;
  /** Container the command acted on, when there is one. */
  target?: string;
  /** Host port for curl. */
  port?: number;
  /** ps -a / --all was used. */
  all?: boolean;
};

export type SimResult = { output: string; clear?: boolean; event: SimEvent };

type Image = { repo: string; tag: string; id: string; size: string; createdDaysAgo: number };

type PortMap = { host: number; container: number };

type Behavior =
  | { kind: "server"; port: number; logs: string[] }
  | { kind: "crash"; exitCode: number; logs: string[] }
  | { kind: "exit"; exitCode: number; logs: string[]; oom?: boolean };

type Container = {
  id: string;
  name: string;
  image: string;
  command: string;
  createdAt: number;
  startedAt: number;
  behavior: Behavior;
  restart: { name: "no" | "on-failure" | "always" | "unless-stopped"; max: number };
  memoryMB: number | null;
  ports: PortMap[];
  env: string[];
  /** Extra log lines (e.g. nginx access log from curl). */
  extraLogs: string[];
  autoRemove: boolean;
  /** Set by docker stop/kill. */
  stopped?: { at: number; exitCode: number };
};

type Effective = {
  status: "running" | "restarting" | "exited";
  exitCode: number;
  restartCount: number;
  oom: boolean;
  since: number;
  logs: string[];
};

/** Images the pretend Docker Hub has. */
const REGISTRY: Record<string, { size: string; command: string; port?: number; createdDaysAgo: number }> = {
  nginx: { size: "52.4MB", command: '"/docker-entrypoint.…"', port: 80, createdDaysAgo: 12 },
  httpd: { size: "148MB", command: '"httpd-foreground"', port: 80, createdDaysAgo: 20 },
  redis: { size: "41.2MB", command: '"docker-entrypoint.s…"', port: 6379, createdDaysAgo: 9 },
  postgres: { size: "276MB", command: '"docker-entrypoint.s…"', port: 5432, createdDaysAgo: 6 },
  python: { size: "57.6MB", command: '"python3"', createdDaysAgo: 14 },
  alpine: { size: "7.8MB", command: '"/bin/sh"', createdDaysAgo: 40 },
  ubuntu: { size: "78.1MB", command: '"/bin/bash"', createdDaysAgo: 25 },
  "hello-world": { size: "13.3kB", command: '"/hello"', createdDaysAgo: 180 },
};

const ADJECTIVES = ["brave", "eager", "happy", "jolly", "kind", "lucid", "quirky", "sharp", "vibrant", "zen"];
const NOUNS = ["turing", "hopper", "lovelace", "ritchie", "torvalds", "knuth", "bose", "raman", "kalam", "ramanujan"];

/** Seconds between restarts in a crash loop (real Docker backs off; this keeps labs quick). */
const RESTART_EVERY_MS = 15000;

function hex(n: number) {
  let s = "";
  while (s.length < n) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

function pad(text: string, width: number) {
  return text.length >= width ? `${text}   ` : text + " ".repeat(width - text.length);
}

function table(headers: string[], rows: string[][]) {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)) + 3);
  const line = (cells: string[]) => cells.map((c, i) => (i === cells.length - 1 ? c : pad(c, widths[i]))).join("");
  return [line(headers), ...rows.map(line)].join("\n");
}

function ago(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 1) return "Less than a second";
  if (s < 60) return `${s} second${s === 1 ? "" : "s"}`;
  const m = Math.round(s / 60);
  if (m < 60) return m === 1 ? "About a minute" : `${m} minutes`;
  const h = Math.round(m / 60);
  return h === 1 ? "About an hour" : `${h} hours`;
}

/** Splits a command line like a shell would (quotes, no expansion). */
export function tokenize(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quote: string | null = null;
  let has = false;
  for (const ch of line) {
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      has = true;
    } else if (/\s/.test(ch)) {
      if (has || cur) out.push(cur);
      cur = "";
      has = false;
    } else {
      cur += ch;
    }
  }
  if (has || cur) out.push(cur);
  return out;
}

/** Splits on | and && outside quotes. */
function splitOutside(line: string, sep: "|" | "&&"): string[] {
  const parts: string[] = [];
  let cur = "";
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (sep === "|" && ch === "|" && line[i + 1] !== "|" && line[i - 1] !== "|") {
      parts.push(cur);
      cur = "";
    } else if (sep === "&&" && ch === "&" && line[i + 1] === "&") {
      parts.push(cur);
      cur = "";
      i++;
    } else {
      cur += ch;
    }
  }
  parts.push(cur);
  return parts.map((p) => p.trim());
}

function splitImage(ref: string) {
  const [repo, tag = "latest"] = ref.split(":");
  return { repo: repo.replace(/^library\//, "").replace(/^docker\.io\/(library\/)?/, ""), tag };
}

function parseMemory(value: string): number | null {
  const m = value.trim().toLowerCase().match(/^(\d+(?:\.\d+)?)([bkmg]?)b?$/);
  if (!m) return null;
  const n = Number(m[1]);
  return m[2] === "g" ? n * 1024 : m[2] === "k" ? n / 1024 : m[2] === "b" ? n / 1024 / 1024 : n;
}

function formatBytes(mb: number) {
  return mb >= 1024 ? `${(mb / 1024).toFixed(2)}GiB` : `${mb.toFixed(mb < 10 ? 2 : 1)}MiB`;
}

const NGINX_PAGE = `<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto; font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, the nginx web server is successfully installed and
working. Further configuration is required.</p>
</body>
</html>`;

const POSTGRES_NO_PASSWORD = [
  "Error: Database is uninitialized and superuser password is not specified.",
  '       You must specify POSTGRES_PASSWORD to a non-empty value for the',
  '       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".',
  "",
  '       You may also use "POSTGRES_HOST_AUTH_METHOD=trust" to allow all',
  "       connections without a password. This is *not* recommended.",
];

const HELP = `Commands you can use in this lab:

  docker version                     Show the Docker version
  docker pull IMAGE                  Download an image (nginx, httpd, redis, postgres, python, alpine, ubuntu)
  docker images                      List downloaded images
  docker run [OPTIONS] IMAGE [CMD]   Create and start a container
      -d                             run in the background
      -p HOST:CONTAINER              publish a port, e.g. -p 8080:80
      --name NAME                    give the container a name
      -e KEY=VALUE                   set an environment variable
      --restart on-failure:5|always  restart policy
      --memory 256m                  memory limit
      --rm                           remove the container when it stops
  docker ps [-a] [--filter name=X] [--format '{{.Names}}: {{.Status}}']
  docker logs [--tail N] NAME        Show a container's output
  docker inspect NAME [--format '{{.State.ExitCode}}']
  docker stats --no-stream [NAME...] Memory and CPU use
  docker exec NAME COMMAND           Run a command in a running container (ls, env, netstat -tln...)
  docker stop | start | restart | kill NAME
  docker rm [-f] NAME...             Remove containers
  docker rmi IMAGE                   Remove an image
  curl localhost:PORT                Open a published port

  Pipes: | head -n N, | tail -n N, | grep TEXT, | wc -l
  clear      Clear the screen        help    Show this list`;

export class DockerSim {
  images: Image[] = [];
  containers: Container[] = [];
  private now: () => number;

  constructor(now: () => number = () => Date.now()) {
    this.now = now;
  }

  hasImage(repo: string) {
    return this.images.some((i) => i.repo === repo);
  }

  container(ref: string) {
    return this.containers.find((c) => c.name === ref || (ref.length >= 3 && c.id.startsWith(ref)));
  }

  /** Live state of a container right now (crash loops and exits are time-based). */
  state(c: Container): Effective {
    const b = c.behavior;
    const base = b.kind === "server" ? b.logs : b.logs;
    if (c.stopped) {
      const prior = this.loopAt(c, c.stopped.at);
      return { status: "exited", exitCode: c.stopped.exitCode, restartCount: prior.restarts, oom: false, since: c.stopped.at, logs: prior.logs };
    }
    if (b.kind === "server") {
      return { status: "running", exitCode: 0, restartCount: 0, oom: false, since: c.startedAt, logs: [...base, ...c.extraLogs] };
    }
    const loop = this.loopAt(c, this.now());
    return {
      status: loop.done ? "exited" : "restarting",
      exitCode: b.exitCode,
      restartCount: loop.restarts,
      oom: b.kind === "exit" && !!b.oom,
      since: loop.lastAt,
      logs: loop.logs,
    };
  }

  /** How a failing/exiting container has played out by time `t`. */
  private loopAt(c: Container, t: number) {
    const b = c.behavior;
    const fails = b.kind !== "server" && b.exitCode !== 0;
    const policy = c.restart.name;
    const restarts =
      b.kind === "server"
        ? 0
        : policy === "always" || policy === "unless-stopped" || (policy === "on-failure" && fails)
          ? Math.min(
              policy === "on-failure" && c.restart.max > 0 ? c.restart.max : Number.MAX_SAFE_INTEGER,
              Math.floor((t - c.startedAt) / RESTART_EVERY_MS),
            )
          : 0;
    const limited = policy === "on-failure" ? c.restart.max > 0 : policy === "no";
    const done =
      b.kind === "server"
        ? false
        : policy === "no" || (policy === "on-failure" && (!fails || (limited && restarts >= c.restart.max)));
    const logs = b.kind === "server" ? [...b.logs, ...c.extraLogs] : Array.from({ length: restarts + 1 }, () => b.logs).flat();
    return { restarts, done, logs, lastAt: c.startedAt + restarts * RESTART_EVERY_MS };
  }

  exec(line: string): SimResult {
    const trimmed = line.trim();
    if (trimmed.includes("&&")) {
      const parts = splitOutside(trimmed, "&&").filter(Boolean);
      if (parts.length > 1) {
        const outs: string[] = [];
        let last: SimResult = { output: "", event: { kind: "empty", ok: true } };
        for (const p of parts) {
          last = this.exec(p);
          if (last.output) outs.push(last.output);
          if (!last.event.ok) break;
        }
        return { ...last, output: outs.join("\n") };
      }
    }
    const stages = splitOutside(trimmed, "|");
    const result = this.single(stages[0]);
    if (stages.length === 1) return result;
    let lines = result.output.split("\n");
    for (const stage of stages.slice(1)) {
      const [cmd, ...args] = tokenize(stage);
      const n = Number((args.find((a) => /^-?\d+$/.test(a)) ?? "10").replace("-", ""));
      if (cmd === "head") lines = lines.slice(0, n);
      else if (cmd === "tail") lines = lines.slice(-n);
      else if (cmd === "grep") {
        const insensitive = args.includes("-i");
        const pat = args.filter((a) => !a.startsWith("-"))[0] ?? "";
        lines = lines.filter((l) => (insensitive ? l.toLowerCase().includes(pat.toLowerCase()) : l.includes(pat)));
      } else if (cmd === "wc" && args.includes("-l")) lines = [String(lines.filter((l) => l !== "").length)];
      else if (cmd === "sort") lines = [...lines].sort();
      else {
        return { output: `${cmd}: not available after a pipe in this lab (try head, tail, grep, wc -l)`, event: { ...result.event, ok: false } };
      }
    }
    return { ...result, output: lines.join("\n") };
  }

  private single(line: string): SimResult {
    const args = tokenize(line.trim());
    const ok = (kind: string, output: string, extra: Partial<SimEvent> = {}): SimResult => ({ output, event: { kind, ok: true, ...extra } });
    const fail = (kind: string, output: string, extra: Partial<SimEvent> = {}): SimResult => ({ output, event: { kind, ok: false, ...extra } });

    if (args.length === 0) return ok("empty", "");
    const [cmd, ...rest] = args;
    if (/\.sh$/.test(cmd)) {
      return ok("script", "In this practice lab the setup is already done for you, so there's no script to run.\nCarry on with the docker commands in the steps.");
    }
    switch (cmd) {
      case "clear":
        return { output: "", clear: true, event: { kind: "clear", ok: true } };
      case "help":
        return ok("help", HELP);
      case "whoami":
        return ok("whoami", "learner");
      case "pwd":
        return ok("pwd", "/home/learner");
      case "ls":
        return ok("ls", "");
      case "echo":
        return ok("echo", rest.join(" "));
      case "sleep":
        return ok("sleep", "");
      case "sudo":
        return rest.length ? this.exec(rest.join(" ")) : fail("sudo", "usage: sudo command");
      case "curl":
        return this.curl(rest);
      case "docker":
        return this.docker(rest, ok, fail);
      case "kubectl":
        return fail("unknown", "kubectl isn't part of this lab.");
      default:
        return fail("unknown", `${cmd}: command not found. Type "help" to see what you can use in this lab.`);
    }
  }

  private curl(args: string[]): SimResult {
    const url = args.find((a) => !a.startsWith("-"));
    if (!url) return { output: "curl: try 'curl localhost:8080'", event: { kind: "curl", ok: false } };
    const m = url.match(/^(?:https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0)(?::(\d+))?(\/.*)?$/);
    if (!m) {
      return {
        output: `curl: (6) Could not resolve host: ${url.replace(/^https?:\/\//, "").split("/")[0]}\n(This lab has no internet access. Try curl localhost:PORT)`,
        event: { kind: "curl", ok: false },
      };
    }
    const port = Number(m[2] ?? 80);
    const path = m[3] ?? "/";
    const target = this.containers.find((c) => this.state(c).status === "running" && c.ports.some((p) => p.host === port));
    if (!target) {
      return { output: `curl: (7) Failed to connect to localhost port ${port} after 0 ms: Couldn't connect to server`, event: { kind: "curl", ok: false, port } };
    }
    const mapping = target.ports.find((p) => p.host === port)!;
    const listens = target.behavior.kind === "server" ? target.behavior.port : null;
    if (listens !== mapping.container) {
      return { output: "curl: (56) Recv failure: Connection reset by peer", event: { kind: "curl", ok: false, port, target: target.name } };
    }
    const repo = splitImage(target.image).repo;
    if (repo !== "nginx" && repo !== "httpd") {
      return { output: "curl: (52) Empty reply from server", event: { kind: "curl", ok: false, port, target: target.name } };
    }
    const stamp = new Date(this.now()).toUTCString().replace(/^\w+, /, "").replace(" GMT", " +0000");
    const status = path === "/" ? 200 : 404;
    const body =
      repo === "nginx"
        ? status === 200
          ? NGINX_PAGE
          : "<html>\n<head><title>404 Not Found</title></head>\n<body>\n<center><h1>404 Not Found</h1></center>\n</body>\n</html>"
        : status === 200
          ? "<html><body><h1>It works!</h1></body></html>"
          : "Not Found";
    target.extraLogs.push(`172.17.0.1 - - [${stamp}] "GET ${path} HTTP/1.1" ${status} ${body.length} "-" "curl/8.5.0" "-"`);
    return { output: body, event: { kind: "curl", ok: status === 200, target: target.name, port } };
  }

  private statusText(c: Container) {
    const s = this.state(c);
    if (s.status === "running") return `Up ${ago(this.now() - s.since)}`;
    if (s.status === "restarting") return `Restarting (${s.exitCode}) ${ago(this.now() - s.since)} ago`;
    return `Exited (${s.exitCode}) ${ago(this.now() - s.since)} ago`;
  }

  private portsText(c: Container) {
    if (this.state(c).status !== "running") return "";
    const exposed = REGISTRY[splitImage(c.image).repo]?.port;
    return (
      c.ports.map((p) => `0.0.0.0:${p.host}->${p.container}/tcp`).join(", ") ||
      (exposed ? `${exposed}/tcp` : "")
    );
  }

  private inspectObject(c: Container) {
    const s = this.state(c);
    return {
      Id: c.id,
      Name: `/${c.name}`,
      Image: c.image,
      RestartCount: s.restartCount,
      State: {
        Status: s.status,
        Running: s.status === "running",
        Restarting: s.status === "restarting",
        OOMKilled: s.oom,
        ExitCode: s.status === "running" ? 0 : s.exitCode,
      },
      HostConfig: {
        RestartPolicy: { Name: c.restart.name, MaximumRetryCount: c.restart.max },
        Memory: c.memoryMB ? Math.round(c.memoryMB * 1024 * 1024) : 0,
        PortBindings: Object.fromEntries(c.ports.map((p) => [`${p.container}/tcp`, [{ HostIp: "", HostPort: String(p.host) }]])),
      },
      Config: { Image: c.image, Env: c.env, Cmd: c.command.replace(/"/g, "") },
      NetworkSettings: { IPAddress: s.status === "running" ? `172.17.0.${2 + this.containers.indexOf(c)}` : "" },
    };
  }

  private template(tpl: string, values: Record<string, unknown>) {
    return tpl
      .replace(/\\t/g, "\t")
      .replace(/\{\{\s*json\s+\.([\w.]+)\s*\}\}/g, (_m, path: string) => JSON.stringify(lookup(values, path)))
      .replace(/\{\{\s*\.([\w.]+)\s*\}\}/g, (_m, path: string) => {
        const v = lookup(values, path);
        return v === undefined ? "<no value>" : typeof v === "object" ? JSON.stringify(v) : String(v);
      });
  }

  private docker(
    args: string[],
    ok: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
    fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
  ): SimResult {
    const [sub, ...rest] = args;
    switch (sub) {
      case undefined:
      case "help":
      case "--help":
        return ok("help", HELP);
      case "version":
      case "--version":
      case "-v":
        return ok(
          "version",
          sub === "version"
            ? `Client:\n Version:           27.3.1\n API version:       1.47\n OS/Arch:           linux/amd64\n\nServer: Docker Engine - Community\n Engine:\n  Version:          27.3.1\n  API version:      1.47 (minimum version 1.24)\n  OS/Arch:          linux/amd64`
            : "Docker version 27.3.1, build ce12230",
        );
      case "pull":
        return this.pull(rest[0], ok, fail);
      case "images":
      case "image":
        if (sub === "image" && rest[0] !== "ls") return fail("images", `Try "docker images".`);
        return ok(
          "images",
          table(
            ["REPOSITORY", "TAG", "IMAGE ID", "CREATED", "SIZE"],
            this.images.map((i) => [i.repo, i.tag, i.id, `${i.createdDaysAgo} days ago`, i.size]),
          ),
        );
      case "run":
        return this.run(rest, ok, fail);
      case "ps":
      case "container":
        if (sub === "container" && rest[0] !== "ls") return fail("ps", `Try "docker ps".`);
        return this.ps(sub === "container" ? rest.slice(1) : rest, ok, fail);
      case "logs": {
        let tail: number | null = null;
        const names: string[] = [];
        for (let i = 0; i < rest.length; i++) {
          if (rest[i] === "--tail" || rest[i] === "-n") tail = Number(rest[++i]);
          else if (rest[i].startsWith("--tail=")) tail = Number(rest[i].split("=")[1]);
          else if (!rest[i].startsWith("-")) names.push(rest[i]);
        }
        if (names.length !== 1) return fail("logs", `"docker logs" requires exactly 1 argument.\nUsage:  docker logs [OPTIONS] CONTAINER`);
        const c = this.container(names[0]);
        if (!c) return fail("logs", `Error response from daemon: No such container: ${names[0]}`);
        const logs = this.state(c).logs;
        const note = rest.includes("-f") || rest.includes("--follow") ? "\n(Following logs isn't available in this lab; showing what's there now.)" : "";
        return ok("logs", (tail !== null ? logs.slice(-tail) : logs).join("\n") + note, { target: c.name });
      }
      case "stop":
      case "start":
      case "restart":
      case "kill":
        return this.lifecycle(sub, rest.filter((a) => !a.startsWith("-")), fail);
      case "rm":
        return this.remove(rest, fail);
      case "rmi": {
        const ref = rest.filter((a) => !a.startsWith("-"))[0];
        if (!ref) return fail("rmi", `"docker rmi" requires at least 1 argument.`);
        const { repo, tag } = splitImage(ref);
        const img = this.images.find((i) => (i.repo === repo && i.tag === tag) || i.id.startsWith(ref));
        if (!img) return fail("rmi", `Error response from daemon: No such image: ${ref}`);
        const user = this.containers.find((c) => splitImage(c.image).repo === img.repo);
        if (user && !rest.includes("-f")) {
          return fail(
            "rmi",
            `Error response from daemon: conflict: unable to remove repository reference "${ref}" (must force) - container ${user.id.slice(0, 12)} is using its referenced image ${img.id}`,
          );
        }
        this.images = this.images.filter((i) => i !== img);
        return ok("rmi", `Untagged: ${img.repo}:${img.tag}\nDeleted: sha256:${img.id}${hex(52)}`, { target: img.repo });
      }
      case "exec":
        return this.execIn(rest, ok, fail);
      case "inspect": {
        let format: string | null = null;
        const names: string[] = [];
        for (let i = 0; i < rest.length; i++) {
          if (rest[i] === "--format" || rest[i] === "-f") format = rest[++i] ?? "";
          else if (rest[i].startsWith("--format=")) format = rest[i].slice(9);
          else if (!rest[i].startsWith("-")) names.push(rest[i]);
        }
        if (!names.length) return fail("inspect", `"docker inspect" requires at least 1 argument.`);
        const outs: string[] = [];
        const objs: unknown[] = [];
        let target: string | undefined;
        let allOk = true;
        for (const n of names) {
          const c = this.container(n);
          if (!c) {
            outs.push(`Error: No such object: ${n}`);
            allOk = false;
            continue;
          }
          target = c.name;
          const obj = this.inspectObject(c);
          if (format !== null) outs.push(this.template(format, obj));
          else objs.push(obj);
        }
        const output = format !== null ? outs.join("\n") : [JSON.stringify(objs, null, 4), ...outs].filter((s) => s !== "[]").join("\n");
        return { output, event: { kind: "inspect", ok: allOk, target } };
      }
      case "stats": {
        const names = rest.filter((a) => !a.startsWith("-"));
        const list = names.length
          ? names.map((n) => this.container(n)).filter((c): c is Container => !!c)
          : this.containers.filter((c) => this.state(c).status === "running");
        const missing = names.filter((n) => !this.container(n));
        if (missing.length) return fail("stats", `Error response from daemon: No such container: ${missing[0]}`);
        const rows = list.map((c) => {
          const running = this.state(c).status === "running";
          const repo = splitImage(c.image).repo;
          const used = running ? ({ nginx: 3.4, httpd: 6.1, redis: 3.9, postgres: 21.7 } as Record<string, number>)[repo] ?? 1.2 : 0;
          const limit = c.memoryMB ?? 7936;
          return [
            c.id.slice(0, 12),
            c.name,
            running ? `${(Math.random() * 0.4).toFixed(2)}%` : "0.00%",
            `${formatBytes(used)} / ${formatBytes(limit)}`,
            `${((used / limit) * 100).toFixed(2)}%`,
            running ? "1.2kB / 0B" : "0B / 0B",
            "0B / 0B",
            running ? (repo === "postgres" ? "6" : repo === "nginx" ? "3" : "1") : "0",
          ];
        });
        const note = rest.includes("--no-stream") ? "" : "\n(Live updates aren't available in this lab; this is one snapshot, as with --no-stream.)";
        return ok(
          "stats",
          table(["CONTAINER ID", "NAME", "CPU %", "MEM USAGE / LIMIT", "MEM %", "NET I/O", "BLOCK I/O", "PIDS"], rows) + note,
          { target: list[0]?.name },
        );
      }
      default:
        return fail("unknown", `docker: '${sub}' is not a docker command (in this lab).\nType "help" to see the commands you can use.`);
    }
  }

  private ps(
    args: string[],
    ok: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
    fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
  ): SimResult {
    let all = false;
    let quiet = false;
    let format: string | null = null;
    const filters: [string, string][] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === "-a" || a === "--all") all = true;
      else if (a === "-q" || a === "--quiet") quiet = true;
      else if (a === "-aq" || a === "-qa") all = quiet = true;
      else if (a === "--filter" || a === "-f") {
        const [k, ...v] = (args[++i] ?? "").split("=");
        filters.push([k, v.join("=")]);
      } else if (a.startsWith("--filter=")) {
        const [k, ...v] = a.slice(9).split("=");
        filters.push([k, v.join("=")]);
      } else if (a === "--format") format = args[++i] ?? "";
      else if (a.startsWith("--format=")) format = a.slice(9);
      else return fail("ps", `unknown flag: ${a}`);
    }
    const list = this.containers.filter((c) => {
      const st = this.state(c).status;
      if (!all && st !== "running" && st !== "restarting") return false;
      return filters.every(([k, v]) =>
        k === "name" ? c.name.includes(v) : k === "status" ? st === v : k === "ancestor" ? c.image.startsWith(v) : true,
      );
    });
    if (quiet) return ok("ps", list.map((c) => c.id.slice(0, 12)).join("\n"), { all });
    if (format !== null) {
      const fmt = format.replace(/^table\s+/, "");
      const rows = list.map((c) =>
        this.template(fmt, {
          ID: c.id.slice(0, 12),
          Names: c.name,
          Image: c.image,
          Command: c.command,
          Status: this.statusText(c),
          State: this.state(c).status,
          Ports: this.portsText(c),
          CreatedAt: new Date(c.createdAt).toISOString(),
          RunningFor: `${ago(this.now() - c.createdAt)} ago`,
        }),
      );
      const header = /^table\s+/.test(format)
        ? [fmt.replace(/\{\{\s*\.(\w+)\s*\}\}/g, (_m, k: string) => k.replace(/([a-z])([A-Z])/g, "$1 $2").toUpperCase())]
        : [];
      return ok("ps", [...header, ...rows].join("\n"), { all });
    }
    return ok(
      "ps",
      table(
        ["CONTAINER ID", "IMAGE", "COMMAND", "CREATED", "STATUS", "PORTS", "NAMES"],
        list.map((c) => [c.id.slice(0, 12), c.image, c.command, `${ago(this.now() - c.createdAt)} ago`, this.statusText(c), this.portsText(c), c.name]),
      ),
      { all },
    );
  }

  private pull(
    ref: string | undefined,
    ok: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
    fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
  ): SimResult {
    if (!ref) return fail("pull", `"docker pull" requires exactly 1 argument.\nUsage:  docker pull NAME[:TAG]`);
    const { repo, tag } = splitImage(ref);
    const known = REGISTRY[repo];
    if (!known) {
      return fail(
        "pull",
        `Using default tag: ${tag}\nError response from daemon: pull access denied for ${repo}, repository does not exist or may require 'docker login'\n(This lab's registry has: ${Object.keys(REGISTRY).join(", ")})`,
      );
    }
    const digest = hex(64);
    if (this.images.some((i) => i.repo === repo && i.tag === tag)) {
      return ok("pull", `${tag}: Pulling from library/${repo}\nDigest: sha256:${digest}\nStatus: Image is up to date for ${repo}:${tag}\ndocker.io/library/${repo}:${tag}`, { target: repo });
    }
    this.images.push({ repo, tag, id: hex(12), size: known.size, createdDaysAgo: known.createdDaysAgo });
    const layers = Array.from({ length: repo === "hello-world" ? 1 : 4 }, () => `${hex(12)}: Pull complete`).join("\n");
    return ok(
      "pull",
      `${ref.includes(":") ? "" : `Using default tag: ${tag}\n`}${tag}: Pulling from library/${repo}\n${layers}\nDigest: sha256:${digest}\nStatus: Downloaded newer image for ${repo}:${tag}\ndocker.io/library/${repo}:${tag}`,
      { target: repo },
    );
  }

  /** What the container's program does, from its image, command, env and limits. */
  private behaviorFor(repo: string, cmd: string[], env: string[], memoryMB: number | null, detach: boolean, now: number, tag = "latest"): Behavior {
    const version = tag.match(/^\d+(?:\.\d+)*/)?.[0];
    const ts = new Date(now).toISOString().slice(0, 19).replace("T", " ");
    const hasEnv = (k: string) => env.some((e) => e.startsWith(`${k}=`) && e.length > k.length + 1);
    switch (repo) {
      case "nginx":
        return {
          kind: "server",
          port: 80,
          logs: [
            "/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration",
            "/docker-entrypoint.sh: Configuration complete; ready for start up",
            `${ts} [notice] 1#1: nginx/${version && version.split(".").length === 3 ? version : "1.27.2"}`,
            `${ts} [notice] 1#1: start worker processes`,
          ],
        };
      case "httpd":
        return { kind: "server", port: 80, logs: ["[mpm_event:notice] AH00489: Apache/2.4.62 (Unix) configured -- resuming normal operations"] };
      case "redis":
        return { kind: "server", port: 6379, logs: ["1:C * Redis version=7.4.1, bits=64, just started", "1:M * Ready to accept connections tcp"] };
      case "postgres":
        if (!hasEnv("POSTGRES_PASSWORD") && !env.some((e) => e === "POSTGRES_HOST_AUTH_METHOD=trust")) {
          return { kind: "crash", exitCode: 1, logs: POSTGRES_NO_PASSWORD };
        }
        return {
          kind: "server",
          port: 5432,
          logs: [
            "The files belonging to this database system will be owned by user \"postgres\".",
            "PostgreSQL init process complete; ready for start up.",
            `${ts}.000 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432`,
            `${ts}.000 UTC [1] LOG:  database system is ready to accept connections`,
          ],
        };
      case "python": {
        const codeIdx = cmd.indexOf("-c");
        if (codeIdx === -1) {
          return { kind: "exit", exitCode: 0, logs: detach ? [] : ["(An interactive Python prompt would open here. In this lab, pass code with: python -c \"print('hi')\")"] };
        }
        const code = cmd.slice(codeIdx + 1).join(" ");
        const out: string[] = [];
        for (const stmt of code.split(";").map((s) => s.trim())) {
          const p = stmt.match(/^print\(\s*(['"])(.*)\1\s*(?:,[^)]*)?\)$/);
          if (p) {
            out.push(p[2]);
            continue;
          }
          const alloc = stmt.match(/bytearray\(\s*(\d+)\s*\*\s*1024\s*\*\s*1024\s*\)/);
          if (alloc && memoryMB !== null && Number(alloc[1]) + 12 > memoryMB) {
            return { kind: "exit", exitCode: 137, logs: out, oom: true };
          }
        }
        return { kind: "exit", exitCode: 0, logs: out };
      }
      case "alpine":
      case "ubuntu":
        return { kind: "exit", exitCode: 0, logs: cmd.length ? [this.shell(cmd, repo, env, "")] : [] };
      case "hello-world":
        return {
          kind: "exit",
          exitCode: 0,
          logs: [
            "",
            "Hello from Docker!",
            "This message shows that your installation appears to be working correctly.",
            "",
            "To generate this message, Docker took the following steps:",
            ' 1. The Docker client contacted the Docker daemon.',
            ' 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.',
            " 3. The Docker daemon created a new container from that image which runs the",
            "    executable that produces the output you are currently reading.",
            " 4. The Docker daemon streamed that output to the Docker client, which sent it",
            "    to your terminal.",
            "",
          ],
        };
      default:
        return { kind: "exit", exitCode: 0, logs: [] };
    }
  }

  private run(
    args: string[],
    ok: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
    fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
  ): SimResult {
    let detach = false;
    let name: string | undefined;
    let autoRemove = false;
    let restart: Container["restart"] = { name: "no", max: 0 };
    let memoryMB: number | null = null;
    const ports: PortMap[] = [];
    const env: string[] = [];
    let i = 0;
    for (; i < args.length; i++) {
      const a = args[i];
      if (!a.startsWith("-")) break;
      const [flag, inline] = a.startsWith("--") && a.includes("=") ? [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)] : [a, undefined];
      const take = () => inline ?? args[++i] ?? "";
      if (flag === "-d" || flag === "--detach") detach = true;
      else if (["-it", "-ti", "-i", "-t", "--interactive", "--tty"].includes(flag)) continue;
      else if (["-dit", "-itd", "-dt", "-td"].includes(flag)) detach = true;
      else if (flag === "--rm") autoRemove = true;
      else if (flag === "--name") name = take();
      else if (flag === "-e" || flag === "--env") env.push(take());
      else if (flag === "-p" || flag === "--publish") {
        const spec = take();
        const m = spec.match(/^(?:[\d.]+:)?(\d+):(\d+)(?:\/tcp)?$/);
        if (!m) return fail("run", `docker: invalid publish spec "${spec}". Use HOST:CONTAINER, e.g. -p 8080:80`);
        ports.push({ host: Number(m[1]), container: Number(m[2]) });
      } else if (flag === "--restart") {
        const v = take();
        const m = v.match(/^(no|always|unless-stopped|on-failure)(?::(\d+))?$/);
        if (!m) return fail("run", `docker: invalid restart policy '${v}'. Use no, always, unless-stopped or on-failure[:max-retries].`);
        restart = { name: m[1] as Container["restart"]["name"], max: Number(m[2] ?? 0) };
      } else if (flag === "-m" || flag === "--memory") {
        const v = take();
        memoryMB = parseMemory(v);
        if (memoryMB === null) return fail("run", `invalid argument "${v}" for "-m, --memory" flag: invalid size`);
        if (memoryMB < 6) return fail("run", "docker: Error response from daemon: Minimum memory limit allowed is 6MB.");
      } else if (flag === "--memory-swap" || flag === "--cpus" || flag === "-w" || flag === "--workdir" || flag === "--network" || flag === "--hostname") {
        take();
      } else {
        return fail("run", `unknown flag: ${a}\nSee 'docker run --help' (or type "help").`);
      }
    }
    const ref = args[i];
    if (!ref) return fail("run", `"docker run" requires at least 1 argument.\nUsage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]`);
    const cmdArgs = args.slice(i + 1);
    const { repo, tag } = splitImage(ref);
    const known = REGISTRY[repo];
    let out = "";
    if (!this.images.some((im) => im.repo === repo && im.tag === tag)) {
      if (!known) {
        return fail(
          "run",
          `Unable to find image '${repo}:${tag}' locally\ndocker: Error response from daemon: pull access denied for ${repo}, repository does not exist or may require 'docker login'.`,
        );
      }
      out += `Unable to find image '${repo}:${tag}' locally\n` + this.pull(`${repo}:${tag}`, ok, fail).output.replace(/^Using default tag: .*\n/, "") + "\n";
    }
    if (name && this.containers.some((c) => c.name === name)) {
      const other = this.containers.find((c) => c.name === name)!;
      return fail(
        "run",
        `${out}docker: Error response from daemon: Conflict. The container name "/${name}" is already in use by container "${other.id}". You have to remove (or rename) that container to be able to reuse that name.`,
      );
    }
    for (const p of ports) {
      if (this.containers.some((c) => this.state(c).status === "running" && c.ports.some((q) => q.host === p.host))) {
        return fail(
          "run",
          `${out}docker: Error response from daemon: driver failed programming external connectivity on endpoint: Bind for 0.0.0.0:${p.host} failed: port is already allocated.`,
        );
      }
    }
    if (autoRemove && restart.name !== "no") {
      return fail("run", "docker: Conflicting options: --restart and --rm.");
    }
    const now = this.now();
    const shown = cmdArgs.join(" ");
    const c: Container = {
      id: hex(64),
      name: name || `${ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]}_${NOUNS[Math.floor(Math.random() * NOUNS.length)]}`,
      image: tag === "latest" ? repo : `${repo}:${tag}`,
      command: cmdArgs.length ? `"${shown.slice(0, 19)}${shown.length > 19 ? "…" : ""}"` : known.command,
      createdAt: now,
      startedAt: now,
      behavior: this.behaviorFor(repo, cmdArgs, env, memoryMB, detach, now, tag),
      restart,
      memoryMB,
      ports,
      env,
      extraLogs: [],
      autoRemove,
    };
    const b = c.behavior;
    if (b.kind === "exit" && autoRemove) {
      return ok("run", out + (detach ? c.id : b.logs.join("\n")), { target: c.name });
    }
    this.containers.push(c);
    if (detach) return ok("run", out + c.id, { target: c.name });
    if (b.kind === "server") {
      return ok(
        "run",
        out + b.logs.join("\n") + "\n\n(The container is running in the foreground. In a real terminal you'd press Ctrl+C to stop it.\n In this lab it keeps running. Tip: add -d to run it in the background.)",
        { target: c.name },
      );
    }
    if (b.kind === "exit" && b.oom) return { output: out + b.logs.join("\n"), event: { kind: "run", ok: false, target: c.name } };
    return { output: out + b.logs.join("\n"), event: { kind: "run", ok: b.exitCode === 0, target: c.name } };
  }

  private shell(cmd: string[], repo: string, env: string[], id: string): string {
    const [p, ...a] = cmd;
    const listen = REGISTRY[repo]?.port;
    if (p === "echo") return a.join(" ");
    if (p === "hostname") return id.slice(0, 12);
    if (p === "whoami") return "root";
    if (p === "pwd") return "/";
    if (p === "ls") return "bin\ndev\netc\nhome\nlib\nmedia\nmnt\nopt\nproc\nroot\nrun\nsbin\nsrv\nsys\ntmp\nusr\nvar";
    if (p === "env" || p === "printenv")
      return ["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin", `HOSTNAME=${id.slice(0, 12)}`, ...env].join("\n");
    if ((p === "netstat" || p === "ss") && listen) {
      return `Active Internet connections (only servers)\nProto Recv-Q Send-Q Local Address           Foreign Address         State\ntcp        0      0 0.0.0.0:${listen}${" ".repeat(Math.max(1, 16 - String(listen).length))}0.0.0.0:*               LISTEN`;
    }
    if (p === "cat" && a[0] === "/etc/os-release")
      return repo === "ubuntu"
        ? 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"'
        : 'NAME="Alpine Linux"\nID=alpine\nVERSION_ID=3.20.3\nPRETTY_NAME="Alpine Linux v3.20"';
    if (p === "cat" && a[0]?.includes("nginx/conf.d/default.conf") && repo === "nginx")
      return "server {\n    listen       80;\n    listen  [::]:80;\n    server_name  localhost;\n\n    location / {\n        root   /usr/share/nginx/html;\n        index  index.html index.htm;\n    }\n}";
    if (p === "cat" && a[0]?.endsWith("index.html") && repo === "nginx") return NGINX_PAGE;
    if (p === "nginx" && a[0] === "-v") return "nginx version: nginx/1.27.2";
    if (p === "redis-cli" && a[0]?.toLowerCase() === "ping") return "PONG";
    if (p === "pg_isready") return "/var/run/postgresql:5432 - accepting connections";
    if (p === "ps") return `PID   USER     TIME  COMMAND\n    1 root      0:00 ${repo === "nginx" ? "nginx: master process nginx -g daemon off;" : repo}`;
    if (p === "sh" || p === "bash") return "(Interactive shells aren't available in this lab. Run one command at a time, e.g. docker exec web ls)";
    return `${p}: command not found (in this lab)`;
  }

  private execIn(
    args: string[],
    ok: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
    fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
  ): SimResult {
    const rest = args.filter((a) => !["-it", "-ti", "-i", "-t"].includes(a));
    const [name, ...cmd] = rest;
    if (!name || cmd.length === 0) return fail("exec", `"docker exec" requires at least 2 arguments.\nUsage:  docker exec CONTAINER COMMAND [ARG...]`);
    const c = this.container(name);
    if (!c) return fail("exec", `Error response from daemon: No such container: ${name}`);
    const st = this.state(c).status;
    if (st === "restarting") return fail("exec", `Error response from daemon: Container ${c.id} is restarting, wait until the container is running`, { target: c.name });
    if (st !== "running") return fail("exec", `Error response from daemon: container ${c.id} is not running`, { target: c.name });
    return ok("exec", this.shell(cmd, splitImage(c.image).repo, c.env, c.id), { target: c.name });
  }

  private lifecycle(action: string, names: string[], fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult): SimResult {
    if (!names.length) return fail(action, `"docker ${action}" requires at least 1 argument.`);
    const out: string[] = [];
    let allOk = true;
    let target: string | undefined;
    for (const n of names) {
      const c = this.container(n);
      if (!c) {
        out.push(`Error response from daemon: No such container: ${n}`);
        allOk = false;
        continue;
      }
      target = c.name;
      const now = this.now();
      if (action === "stop" || action === "kill") {
        const st = this.state(c);
        if (st.status !== "exited") {
          c.stopped = { at: now, exitCode: action === "kill" ? 137 : st.status === "running" ? 0 : st.exitCode };
          if (splitImage(c.image).repo === "nginx" && st.status === "running") {
            c.extraLogs.push("[notice] 1#1: signal 3 (SIGQUIT) received, shutting down", "[notice] 1#1: exit");
          }
          if (c.autoRemove) this.containers = this.containers.filter((x) => x !== c);
        }
      } else {
        c.stopped = undefined;
        c.startedAt = now;
      }
      out.push(n);
    }
    return { output: out.join("\n"), event: { kind: action, ok: allOk, target } };
  }

  private remove(args: string[], fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult): SimResult {
    const flags = args.filter((a) => a.startsWith("-"));
    const force = flags.some((f) => f === "--force" || (/^-[a-z]+$/.test(f) && f.includes("f")));
    const names = args.filter((a) => !a.startsWith("-"));
    if (!names.length) return fail("rm", `"docker rm" requires at least 1 argument.\nUsage:  docker rm [OPTIONS] CONTAINER [CONTAINER...]`);
    const out: string[] = [];
    let allOk = true;
    let target: string | undefined;
    for (const n of names) {
      const c = this.container(n);
      if (!c) {
        out.push(`Error response from daemon: No such container: ${n}`);
        allOk = false;
        continue;
      }
      const st = this.state(c).status;
      if (st !== "exited" && !force) {
        out.push(
          st === "restarting"
            ? `Error response from daemon: cannot remove container "/${c.name}": container is restarting: stop the container before removing or force remove`
            : `Error response from daemon: cannot remove container "/${c.name}": container is running: stop the container before removing or force remove`,
        );
        allOk = false;
        continue;
      }
      this.containers = this.containers.filter((x) => x !== c);
      target = c.name;
      out.push(n);
    }
    return { output: out.join("\n"), event: { kind: "rm", ok: allOk, target } };
  }
}

function lookup(obj: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((v, k) => (v && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined), obj);
}
