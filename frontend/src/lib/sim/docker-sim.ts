/**
 * A pretend Docker that runs entirely in the learner's browser: no server,
 * no real containers. It keeps a small model of images, containers,
 * networks and volumes and answers everyday commands the way Docker 29
 * does (same table layouts, same error messages), so a lab can teach and
 * check `docker run`, `ps`, `logs`, `inspect`, `network`, `volume`,
 * `compose`... without any infrastructure.
 *
 * Each container gets a simple "behaviour" from its image and options:
 * a server keeps running (nginx, redis, postgres with a password, the
 * ShopKart API), a misconfigured one crashes (postgres without a
 * password), a script exits (hello-world, `ping`, `python -c`), and a job
 * that needs more memory than its --memory limit is OOM-killed (exit 137).
 *
 * Networks have Docker's embedded DNS: on a user-defined network
 * containers find each other by name; on the default bridge they don't.
 * Files a container writes land in its writable layer (gone with
 * `docker rm`), in a volume (kept), a bind-mounted host folder, or tmpfs
 * (gone on stop). PostgreSQL keeps ShopKart's products in its data volume.
 *
 * Anything it doesn't model gets a clear "not available in this lab"
 * message rather than a fake success.
 */

import { composeCommand, type ComposeProject } from "@/lib/sim/compose";
import { renderTemplate, TemplateError } from "@/lib/sim/go-template";
import { runSql, SEED_PRODUCTS, SEED_SQL, type Product } from "@/lib/sim/services";

export type SimEvent = {
  /** Which command ran, e.g. "run", "ps", "curl", "logs", "network-create", "compose-up". */
  kind: string;
  ok: boolean;
  /** Container (or network, volume, compose service) the command acted on. */
  target?: string;
  /** Host port for curl. */
  port?: number;
  /** curl: the path requested and the HTTP status answered. */
  path?: string;
  status?: number;
  /** ps -a / --all was used. */
  all?: boolean;
  /** The command's exit status, as `echo $?` would show it. */
  exitCode?: number;
  /** A program run inside a container (exec, a one-off run, compose exec). */
  inner?: { cmd: string; args: string[]; ok: boolean; out: string };
  /** Notable flags, e.g. ["-v"] for `compose down -v`. */
  flags?: string[];
};

export type SimResult = {
  output: string;
  clear?: boolean;
  event: SimEvent;
  /** Every command's event when a line ran several (`a && b; c`). */
  events?: SimEvent[];
};

type Image = { repo: string; tag: string; id: string; size: string; createdDaysAgo: number };

export type PortMap = { host: number; container: number; ip?: string };

type Behavior =
  | { kind: "server"; port: number | null; logs: string[]; ignoresTerm?: boolean }
  | { kind: "crash"; exitCode: number; logs: string[] }
  | { kind: "exit"; exitCode: number; logs: string[]; oom?: boolean };

export type Mount = { type: "volume" | "bind" | "tmpfs"; source: string; target: string; ro: boolean; sizeMB?: number };

export type Endpoint = { network: string; ip: string; aliases: string[] };

export type Container = {
  id: string;
  name: string;
  image: string;
  command: string;
  cmd: string[];
  createdAt: number;
  startedAt: number;
  behavior: Behavior;
  restart: { name: "no" | "on-failure" | "always" | "unless-stopped"; max: number };
  memoryMB: number | null;
  ports: PortMap[];
  env: string[];
  /** Log lines added while it runs (nginx access log, API requests...). */
  extraLogs: string[];
  /** Logs from earlier runs (before a stop), kept like Docker's json-file. */
  pastLogs: string[];
  autoRemove: boolean;
  /** Set by docker stop/kill. */
  stopped?: { at: number; exitCode: number };
  /** Created (docker create), never started. */
  created?: boolean;
  mounts: Mount[];
  endpoints: Endpoint[];
  networkMode: string;
  /** Writable layer: path -> content (null = deleted from the image). */
  files: Record<string, string | null>;
  tmpfsFiles: Record<string, string>;
  labels: Record<string, string>;
  healthcheck: boolean;
  /** Health checks count from here (start period). */
  healthyFrom: number;
  /** nginx: the API containers it resolved "api" to when it started. */
  upstreams?: { id: string; ip: string }[];
  rr?: number;
  /** The API without DATABASE_URL: its in-memory SQLite products. */
  sqlite?: Product[];
};

export type Volume = {
  name: string;
  anonymous: boolean;
  createdAt: number;
  labels: Record<string, string>;
  files: Record<string, string>;
  /** PostgreSQL data directory: initialised, with the products table (null = no table). */
  pg?: { products: Product[] | null };
};

export type Network = {
  name: string;
  id: string;
  driver: "bridge" | "host" | "null";
  subnet: string;
  user: boolean;
  createdAt: number;
  labels: Record<string, string>;
  next: number;
};

type Effective = {
  status: "running" | "restarting" | "exited" | "created";
  exitCode: number;
  restartCount: number;
  oom: boolean;
  since: number;
  logs: string[];
};

export type RunSpec = {
  name?: string;
  ref: string;
  cmd: string[];
  env: string[];
  ports: PortMap[];
  mounts: Mount[];
  network?: string;
  aliases?: string[];
  restart?: Container["restart"];
  memoryMB?: number | null;
  autoRemove?: boolean;
  labels?: Record<string, string>;
  healthcheck?: boolean;
};

export type SimOptions = {
  now?: () => number;
  /** Files on the learner's machine, relative to `cwd` (or absolute). */
  files?: Record<string, string>;
  cwd?: string;
  /** Images already on the machine (e.g. ones built in an earlier lab). */
  images?: string[];
  /** The compose.yaml in `cwd`, as data. */
  compose?: ComposeProject;
};

type Fail = (k: string, o: string, e?: Partial<SimEvent>) => SimResult;
type Ok = (k: string, o: string, e?: Partial<SimEvent>) => SimResult;

/** Images the pretend Docker Hub has (and ShopKart's API, built locally in the course). */
const REGISTRY: Record<
  string,
  { size: string; command: string; port?: number; createdDaysAgo: number; local?: boolean; volumes?: string[] }
> = {
  nginx: { size: "52.4MB", command: '"/docker-entrypoint.…"', port: 80, createdDaysAgo: 12 },
  httpd: { size: "148MB", command: '"httpd-foreground"', port: 80, createdDaysAgo: 20 },
  redis: { size: "41.2MB", command: '"docker-entrypoint.s…"', port: 6379, createdDaysAgo: 9 },
  postgres: {
    size: "276MB",
    command: '"docker-entrypoint.s…"',
    port: 5432,
    createdDaysAgo: 6,
    volumes: ["/var/lib/postgresql/data"],
  },
  python: { size: "57.6MB", command: '"python3"', createdDaysAgo: 14 },
  alpine: { size: "7.8MB", command: '"/bin/sh"', createdDaysAgo: 40 },
  busybox: { size: "4.3MB", command: '"sh"', createdDaysAgo: 60 },
  ubuntu: { size: "78.1MB", command: '"/bin/bash"', createdDaysAgo: 25 },
  "hello-world": { size: "13.3kB", command: '"/hello"', createdDaysAgo: 180 },
  "shopkart-api": { size: "116MB", command: '"uvicorn shopkart_ap…"', port: 8000, createdDaysAgo: 0, local: true },
};

const ADJECTIVES = ["brave", "eager", "happy", "jolly", "kind", "lucid", "quirky", "sharp", "vibrant", "zen"];
const NOUNS = ["turing", "hopper", "lovelace", "ritchie", "torvalds", "knuth", "bose", "raman", "kalam", "ramanujan"];

/** Seconds between restarts in a crash loop (real Docker backs off; this keeps labs quick). */
const RESTART_EVERY_MS = 15000;
/** A health check passes this long after the container starts. */
const HEALTH_START_MS = 5000;

const HOME = "/home/learner";

function hex(n: number) {
  let s = "";
  while (s.length < n) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

function pad(text: string, width: number) {
  return text.length >= width ? `${text}   ` : text + " ".repeat(width - text.length);
}

/** Docker's tabwriter tables: columns padded to the widest cell + 3, at least 10 wide. */
export function table(headers: string[], rows: string[][]) {
  const widths = headers.map((h, i) => Math.max(10, Math.max(h.length, ...rows.map((r) => (r[i] ?? "").length)) + 3));
  const line = (cells: string[]) => cells.map((c, i) => (i === cells.length - 1 ? c : pad(c, widths[i]))).join("");
  return [line(headers), ...rows.map(line)].join("\n");
}

export function ago(ms: number) {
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

/** Splits a line into commands joined by `;`, `&&` or `||` (outside quotes). */
export function splitList(line: string): { op: ";" | "&&" | "||"; cmd: string }[] {
  const parts: { op: ";" | "&&" | "||"; cmd: string }[] = [];
  let cur = "";
  let op: ";" | "&&" | "||" = ";";
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === ";" || (ch === "&" && line[i + 1] === "&") || (ch === "|" && line[i + 1] === "|")) {
      parts.push({ op, cmd: cur.trim() });
      op = ch === ";" ? ";" : ch === "&" ? "&&" : "||";
      if (ch !== ";") i++;
      cur = "";
    } else {
      cur += ch;
    }
  }
  parts.push({ op, cmd: cur.trim() });
  return parts.filter((p) => p.cmd);
}

/** Splits on | outside quotes. */
function splitPipes(line: string): string[] {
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
    } else if (ch === "|" && line[i + 1] !== "|" && line[i - 1] !== "|") {
      parts.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  parts.push(cur);
  return parts.map((p) => p.trim());
}

export function splitImage(ref: string) {
  const at = ref.lastIndexOf(":");
  const [repo, tag] = at > ref.lastIndexOf("/") && at !== -1 ? [ref.slice(0, at), ref.slice(at + 1)] : [ref, "latest"];
  return { repo: repo.replace(/^docker\.io\/(library\/)?/, "").replace(/^library\//, ""), tag };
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

/** Joins and normalises a path ("." and ".." resolved). */
export function resolvePath(path: string, base: string) {
  const full = path.startsWith("/") ? path : `${base}/${path}`;
  const out: string[] = [];
  for (const part of full.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return `/${out.join("/")}`;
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

const NGINX_50X = `<!DOCTYPE html>
<html>
<head>
<title>Error</title>
</head>
<body>
<h1>An error occurred.</h1>
</body>
</html>`;

const NGINX_DEFAULT_CONF =
  "server {\n    listen       80;\n    listen  [::]:80;\n    server_name  localhost;\n\n    location / {\n        root   /usr/share/nginx/html;\n        index  index.html index.htm;\n    }\n}";

const nginxError = (code: number, text: string) =>
  `<html>\n<head><title>${code} ${text}</title></head>\n<body>\n<center><h1>${code} ${text}</h1></center>\n<hr><center>nginx/1.30.7</center>\n</body>\n</html>`;

const POSTGRES_NO_PASSWORD = [
  "Error: Database is uninitialized and superuser password is not specified.",
  '       You must specify POSTGRES_PASSWORD to a non-empty value for the',
  '       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".',
  "",
  '       You may also use "POSTGRES_HOST_AUTH_METHOD=trust" to allow all',
  "       connections without a password. This is *not* recommended.",
];

const ROOT_DIRS = ["bin", "dev", "etc", "home", "lib", "media", "mnt", "opt", "proc", "root", "run", "sbin", "srv", "sys", "tmp", "usr", "var"];

/** Files every image has, by repo. */
function imageFiles(repo: string): Record<string, string> {
  const base: Record<string, string> = {
    "/etc/os-release":
      repo === "ubuntu"
        ? 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"'
        : 'NAME="Alpine Linux"\nID=alpine\nVERSION_ID=3.22.2\nPRETTY_NAME="Alpine Linux v3.22"',
    "/etc/motd": "Welcome to Alpine!",
  };
  if (repo === "nginx") {
    base["/usr/share/nginx/html/index.html"] = NGINX_PAGE;
    base["/usr/share/nginx/html/50x.html"] = NGINX_50X;
    base["/etc/nginx/conf.d/default.conf"] = NGINX_DEFAULT_CONF;
  }
  if (repo === "shopkart-api") {
    base["/app/seed.sql"] = SEED_SQL;
    base["/app/requirements.txt"] = "fastapi==0.121.2\nuvicorn==0.38.0\npsycopg[binary]==3.2.12\nredis==7.0.1";
    base["/app/shopkart_api/main.py"] = '"""ShopKart API: products, a cart and a health check. Small and boring on purpose."""';
  }
  return base;
}

const HELP = `Commands you can use in this lab:

  docker version                     Show the Docker version
  docker pull IMAGE                  Download an image (nginx, httpd, redis, postgres, python, alpine, ubuntu)
  docker images                      List downloaded images
  docker run [OPTIONS] IMAGE [CMD]   Create and start a container
      -d                             run in the background
      -p HOST:CONTAINER              publish a port, e.g. -p 8080:80
      --name NAME                    give the container a name
      -e KEY=VALUE                   set an environment variable
      --network NET                  connect it to a network
      -v VOLUME:/path or -v ./dir:/path[:ro]    mount a volume or a folder
      --tmpfs /path[:size=16m]       a memory-only folder
      --restart on-failure:5|always|unless-stopped
      --memory 256m                  memory limit
      --rm                           remove the container when it stops
  docker create | start | stop | restart | kill NAME
  docker ps [-a] [--filter name=X] [--format '{{.Names}}: {{.Status}}']
  docker logs [--tail N] [-f] NAME   Show a container's output
  docker exec NAME COMMAND           Run a command in a running container (ls, cat, env, ping, psql...)
  docker inspect NAME [--format '{{.State.ExitCode}}']
  docker top NAME | docker stats --no-stream [NAME...] | docker port NAME | docker diff NAME
  docker rm [-f] [-v] NAME...        Remove containers
  docker rmi IMAGE                   Remove an image
  docker network ls | create | inspect | connect | disconnect | rm
  docker volume ls | create | inspect | rm | prune
  docker compose up [-d] | ps | logs | exec | stop | start | restart | down [-v]
  curl localhost:PORT                Open a published port
  ls, cat FILE, pwd, echo $?         Look around this machine

  Join commands with && or ;   Pipes: | head -n N, | tail -n N, | grep TEXT, | wc -l
  clear      Clear the screen        help    Show this list`;

export class DockerSim {
  images: Image[] = [];
  containers: Container[] = [];
  networks: Network[] = [];
  volumes: Volume[] = [];
  host: Record<string, string> = {};
  cwd: string;
  compose?: ComposeProject;
  /** Where the compose file lives (absolute). */
  composePath?: string;
  lastExit = 0;
  now: () => number;
  private subnets = 18;

  constructor(opts: SimOptions | (() => number) = {}) {
    const o: SimOptions = typeof opts === "function" ? { now: opts } : opts;
    this.now = o.now ?? (() => Date.now());
    this.cwd = o.cwd ?? HOME;
    this.compose = o.compose;
    if (o.compose) this.composePath = resolvePath(o.compose.file, this.cwd);
    for (const [path, content] of Object.entries(o.files ?? {})) this.host[resolvePath(path, this.cwd)] = content;
    const t = this.now();
    this.networks = [
      { name: "bridge", id: hex(64), driver: "bridge", subnet: "172.17", user: false, createdAt: t, labels: {}, next: 2 },
      { name: "host", id: hex(64), driver: "host", subnet: "", user: false, createdAt: t, labels: {}, next: 2 },
      { name: "none", id: hex(64), driver: "null", subnet: "", user: false, createdAt: t, labels: {}, next: 2 },
    ];
    for (const ref of o.images ?? []) this.addImage(ref);
  }

  // ---------- lookups ----------

  hasImage(repo: string) {
    return this.images.some((i) => i.repo === repo);
  }

  private findImage(ref: string) {
    const { repo, tag } = splitImage(ref);
    return this.images.find((i) => i.repo === repo && i.tag === tag);
  }

  private addImage(ref: string) {
    const { repo, tag } = splitImage(ref);
    if (this.findImage(ref)) return;
    const known = REGISTRY[repo];
    this.images.push({ repo, tag, id: hex(12), size: known?.size ?? "10MB", createdDaysAgo: known?.createdDaysAgo ?? 1 });
  }

  container(ref: string) {
    return (
      this.containers.find((c) => c.name === ref) ?? this.containers.find((c) => ref.length >= 3 && c.id.startsWith(ref))
    );
  }

  network(ref: string) {
    return this.networks.find((n) => n.name === ref) ?? this.networks.find((n) => ref.length >= 3 && n.id.startsWith(ref));
  }

  volume(name: string) {
    return this.volumes.find((v) => v.name === name);
  }

  repoOf(c: Container) {
    return splitImage(c.image).repo;
  }

  envOf(c: Container): Record<string, string> {
    return Object.fromEntries(c.env.map((e) => [e.slice(0, e.indexOf("=") === -1 ? e.length : e.indexOf("=")), e.includes("=") ? e.slice(e.indexOf("=") + 1) : ""]));
  }

  /** The volume mounted at `target` in `c`, if any. */
  volumeAt(c: Container, target: string) {
    const m = c.mounts.find((x) => x.type === "volume" && x.target === target);
    return m ? this.volume(m.source) : undefined;
  }

  // ---------- state ----------

  /** Live state of a container right now (crash loops and exits are time-based). */
  state(c: Container): Effective {
    if (c.created) return { status: "created", exitCode: 0, restartCount: 0, oom: false, since: c.createdAt, logs: [] };
    const b = c.behavior;
    if (c.stopped) {
      return { status: "exited", exitCode: c.stopped.exitCode, restartCount: 0, oom: false, since: c.stopped.at, logs: c.pastLogs };
    }
    if (b.kind === "server") {
      return { status: "running", exitCode: 0, restartCount: 0, oom: false, since: c.startedAt, logs: [...c.pastLogs, ...b.logs, ...c.extraLogs] };
    }
    const loop = this.loopAt(c, this.now());
    return {
      status: loop.done ? "exited" : "restarting",
      exitCode: b.exitCode,
      restartCount: loop.restarts,
      oom: b.kind === "exit" && !!b.oom,
      since: loop.lastAt,
      logs: [...c.pastLogs, ...loop.logs],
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

  running(c: Container) {
    return this.state(c).status === "running";
  }

  /** "healthy" / "unhealthy" / "starting", or null without a health check. */
  health(c: Container): "healthy" | "unhealthy" | "starting" | null {
    if (!c.healthcheck || !this.running(c)) return null;
    if (this.now() < c.healthyFrom) return "starting";
    const repo = this.repoOf(c);
    let ok = true;
    if (repo === "shopkart-api") ok = this.apiResponse(c, "/health", "127.0.0.1", false).status === 200;
    else if (repo === "nginx") ok = this.httpTo(c, 80, c.upstreams ? "/health" : "/", "127.0.0.1", "Wget", false).status === 200;
    return ok ? "healthy" : "unhealthy";
  }

  statusText(c: Container) {
    const s = this.state(c);
    if (s.status === "created") return "Created";
    if (s.status === "running") {
      const h = this.health(c);
      return `Up ${ago(this.now() - s.since)}${h === "starting" ? " (health: starting)" : h ? ` (${h})` : ""}`;
    }
    if (s.status === "restarting") return `Restarting (${s.exitCode}) ${ago(this.now() - s.since)} ago`;
    return `Exited (${s.exitCode}) ${ago(this.now() - s.since)} ago`;
  }

  portsText(c: Container) {
    if (!this.running(c)) return "";
    const exposed = REGISTRY[this.repoOf(c)]?.port;
    const published = c.ports.flatMap((p) =>
      p.ip ? [`${p.ip}:${p.host}->${p.container}/tcp`] : [`0.0.0.0:${p.host}->${p.container}/tcp`, `[::]:${p.host}->${p.container}/tcp`],
    );
    return published.join(", ") || (exposed ? `${exposed}/tcp` : "");
  }

  // ---------- shell ----------

  exec(line: string): SimResult {
    const parts = splitList(line.trim());
    if (parts.length === 0) return { output: "", event: { kind: "empty", ok: true } };
    const outs: string[] = [];
    const events: SimEvent[] = [];
    let last: SimResult | null = null;
    let lastOk = true;
    for (const p of parts) {
      if ((p.op === "&&" && !lastOk) || (p.op === "||" && lastOk)) continue;
      last = this.pipeline(p.cmd);
      if (last.clear) outs.length = 0;
      if (last.output) outs.push(last.output);
      events.push(last.event);
      lastOk = last.event.ok;
    }
    const final = last ?? { output: "", event: { kind: "empty", ok: true } };
    return { ...final, output: outs.join("\n"), events };
  }

  private pipeline(line: string): SimResult {
    const stages = splitPipes(line);
    const result = this.single(stages[0]);
    this.lastExit = result.event.exitCode ?? (result.event.ok ? 0 : 1);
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

  /** $? $PWD $HOME outside single quotes. */
  private expand(line: string) {
    let out = "";
    let quote: string | null = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote === "'") {
        if (ch === "'") quote = null;
        out += ch;
        continue;
      }
      if (ch === "'" && !quote) quote = "'";
      else if (ch === '"') quote = quote === '"' ? null : '"';
      if (ch === "$") {
        const rest = line.slice(i + 1);
        const m = rest.match(/^(\?|\{PWD\}|PWD|\{HOME\}|HOME)/);
        if (m) {
          out += m[1] === "?" ? String(this.lastExit) : m[1].includes("PWD") ? this.cwd : HOME;
          i += m[1].length;
          continue;
        }
      }
      out += ch;
    }
    return out;
  }

  private single(raw: string): SimResult {
    const line = this.expand(raw.replace(/\s+2>&1\s*$/, "").trim());
    const args = tokenize(line);
    const ok: Ok = (kind, output, extra = {}) => ({ output, event: { kind, ok: true, exitCode: 0, ...extra } });
    const fail: Fail = (kind, output, extra = {}) => ({ output, event: { kind, ok: false, exitCode: 1, ...extra } });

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
        return ok("pwd", this.cwd);
      case "cd": {
        const dir = resolvePath(rest[0] ?? HOME, this.cwd);
        if (dir !== HOME && !this.hostIsDir(dir)) return fail("cd", `bash: cd: ${rest[0]}: No such file or directory`);
        this.cwd = dir;
        return ok("cd", "");
      }
      case "ls": {
        const target = rest.find((a) => !a.startsWith("-"));
        const dir = resolvePath(target ?? ".", this.cwd);
        if (this.host[dir] !== undefined) return ok("ls", target ?? dir);
        const kids = this.hostList(dir);
        if (!kids.length && dir !== this.cwd && dir !== HOME)
          return fail("ls", `ls: cannot access '${target}': No such file or directory`, { exitCode: 2 });
        return ok("ls", kids.join("  "));
      }
      case "cat": {
        const outs: string[] = [];
        for (const f of rest.filter((a) => !a.startsWith("-"))) {
          const path = resolvePath(f, this.cwd);
          const content = this.host[path];
          if (content === undefined) {
            return fail("cat", [...outs, `cat: ${f}: ${this.hostIsDir(path) ? "Is a directory" : "No such file or directory"}`].join("\n"), { target: f });
          }
          outs.push(content);
        }
        return ok("cat", outs.join("\n"), { target: rest[rest.length - 1] });
      }
      case "echo":
        return ok("echo", rest.join(" "));
      case "sleep":
      case "true":
        return ok(cmd, "");
      case "false":
        return fail("false", "");
      case "sudo":
        return rest.length ? this.single(rest.join(" ")) : fail("sudo", "usage: sudo command");
      case "curl":
        return this.curl(rest, null);
      case "docker":
        return this.docker(rest, ok, fail);
      case "docker-compose":
        return fail("unknown", "docker-compose: command not found\n(Compose v2 is part of the Docker CLI: type docker compose, with a space.)", { exitCode: 127 });
      case "kubectl":
        return fail("unknown", "kubectl isn't part of this lab.", { exitCode: 127 });
      default:
        return fail("unknown", `${cmd}: command not found. Type "help" to see what you can use in this lab.`, { exitCode: 127 });
    }
  }

  private hostIsDir(dir: string) {
    return Object.keys(this.host).some((p) => p.startsWith(`${dir}/`));
  }

  private hostList(dir: string) {
    const kids = new Set<string>();
    for (const p of Object.keys(this.host)) if (p.startsWith(`${dir}/`)) kids.add(p.slice(dir.length + 1).split("/")[0]);
    return [...kids].sort();
  }

  // ---------- HTTP ----------

  private clf() {
    const d = new Date(this.now());
    const mon = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    const p2 = (n: number) => String(n).padStart(2, "0");
    return `${p2(d.getUTCDate())}/${mon}/${d.getUTCFullYear()}:${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())} +0000`;
  }

  private nginxTime() {
    return new Date(this.now()).toISOString().slice(0, 19).replace("T", " ").replace(/-/g, "/");
  }

  private gateway(c: Container) {
    const ep = c.endpoints[0];
    return ep ? `${ep.ip.split(".").slice(0, 2).join(".")}.0.1` : "127.0.0.1";
  }

  private ipOf(c: Container) {
    return c.endpoints[0]?.ip ?? "127.0.0.1";
  }

  /** What `c` answers to an HTTP request on its own port `port`. */
  httpTo(c: Container, port: number, path: string, client: string, agent = "curl/8.5.0", log = true): { status: number; body: string } {
    const repo = this.repoOf(c);
    if (repo === "shopkart-api") return this.apiResponse(c, path, client, log);
    if (repo === "httpd") return path === "/" ? { status: 200, body: "<html><body><h1>It works!</h1></body></html>" } : { status: 404, body: "Not Found" };
    if (repo !== "nginx") return { status: 0, body: "" };
    const access = (status: number, len: number) => {
      if (log) c.extraLogs.push(`${client} - - [${this.clf()}] "GET ${path} HTTP/1.1" ${status} ${len} "-" "${agent}" "-"`);
    };
    const pathOnly = path.split("?")[0];
    if (c.upstreams && (pathOnly.startsWith("/api/") || pathOnly === "/health")) {
      // Round robin; a dead upstream is logged and the next one tried (proxy_next_upstream).
      const ups = c.upstreams;
      const first = (c.rr = ((c.rr ?? -1) + 1) % Math.max(1, ups.length));
      let api: Container | undefined;
      for (let k = 0; k < ups.length && !api; k++) {
        const pick = ups[(first + k) % ups.length];
        const hit = this.containers.find((x) => x.id === pick.id);
        if (hit && this.running(hit) && hit.endpoints.some((e) => e.ip === pick.ip)) api = hit;
        else if (log)
          c.extraLogs.push(
            `${this.nginxTime()} [error] 29#29: *1 connect() failed (113: Host is unreachable) while connecting to upstream, client: ${client}, server: _, request: "GET ${path} HTTP/1.1", upstream: "http://${pick.ip}:8000${path}", host: "localhost:8080"`,
          );
      }
      if (!api) {
        const body = nginxError(502, "Bad Gateway");
        access(502, body.length);
        return { status: 502, body };
      }
      const r = this.apiResponse(api, path, c.endpoints[0]?.ip ?? client, log);
      access(r.status, r.body.length);
      return r;
    }
    const root = "/usr/share/nginx/html";
    let file = pathOnly === "/" ? `${root}/index.html` : `${root}${pathOnly}`;
    let body = this.fileAt(c, file);
    if (body === undefined && c.upstreams) {
      file = `${root}/index.html`; // try_files $uri $uri/ /index.html
      body = this.fileAt(c, file);
    }
    if (body === undefined) {
      const status = pathOnly === "/" && this.listDir(c, root) ? 403 : 404;
      if (log)
        c.extraLogs.push(
          status === 403
            ? `${this.nginxTime()} [error] 29#29: *1 directory index of "${root}/" is forbidden, client: ${client}, server: localhost, request: "GET / HTTP/1.1", host: "localhost:8080"`
            : `${this.nginxTime()} [error] 29#29: *1 open() "${file}" failed (2: No such file or directory), client: ${client}, server: localhost, request: "GET ${path} HTTP/1.1", host: "localhost:8080"`,
        );
      const page = nginxError(status, status === 403 ? "Forbidden" : "Not Found");
      access(status, page.length);
      return { status, body: page };
    }
    access(200, body.length);
    return { status: 200, body };
  }

  /** ShopKart's API (app/api/shopkart_api/main.py in the course repo). */
  apiResponse(c: Container, path: string, client: string, log = true): { status: number; body: string } {
    const env = this.envOf(c);
    const tag = splitImage(c.image).tag;
    const version = env.APP_VERSION ?? (tag === "compose" ? "1.2" : /^\d/.test(tag) ? tag : "dev");
    const dbUrl = env.DATABASE_URL ?? "sqlite:///:memory:";
    const kind = dbUrl.startsWith("postgres") ? "postgres" : "sqlite";
    const lines: string[] = [];
    const db = (): { products: Product[] | null; error?: string; reachable: boolean } => {
      if (kind === "sqlite") return { products: (c.sqlite ??= SEED_PRODUCTS.map((p) => ({ ...p }))), reachable: true };
      const host = dbUrl.match(/@([^:/]+)/)?.[1] ?? "localhost";
      const target = this.resolveName(c, host).find((t) => this.repoOf(t.c) === "postgres" && this.running(t.c));
      if (!target || target.c.behavior.kind !== "server") return { products: null, error: "OperationalError", reachable: false };
      const vol = this.volumeAt(target.c, "/var/lib/postgresql/data");
      const products = vol?.pg?.products ?? null;
      return products ? { products, reachable: true } : { products: null, error: "UndefinedTable", reachable: true };
    };
    const cart = (): string => {
      const url = env.REDIS_URL ?? "memory://";
      if (url.startsWith("memory")) return "ok";
      const host = url.match(/^redis:\/\/(?:[^@]*@)?([^:/]+)/)?.[1] ?? "localhost";
      return this.resolveName(c, host).some((t) => this.repoOf(t.c) === "redis" && this.running(t.c)) ? "ok" : "error: ConnectionError";
    };
    const p = path.split("?")[0];
    let status = 200;
    let body: unknown;
    const unavailable = (error: string) => {
      lines.push(`ERROR shopkart: dependency unavailable on ${p}: ${error}`);
      status = 503;
      body = { detail: "A backing service is unavailable" };
    };
    if (p === "/health" || p === "/api/health") {
      const d = db();
      const checks = { db: d.reachable ? "ok" : `error: ${d.error}`, cart: cart() };
      if (checks.db === "ok" && checks.cart === "ok") body = { status: "ok", ...checks };
      else {
        status = 503;
        body = { detail: { status: "down", ...checks } };
      }
    } else if (p === "/api/info") {
      body = { app: "shopkart-api", version, env: env.APP_ENV ?? "local", db: kind, banner: env.SHOP_BANNER ?? "", host: c.id.slice(0, 12) };
    } else if (p === "/api/products") {
      const d = db();
      if (d.products) body = [...d.products].sort((a, b) => a.id - b.id);
      else unavailable(d.error ?? "OperationalError");
    } else if (/^\/api\/products\/\d+$/.test(p)) {
      const d = db();
      if (!d.products) unavailable(d.error ?? "OperationalError");
      else {
        const found = d.products.find((x) => x.id === Number(p.split("/").pop()));
        if (found) body = found;
        else {
          status = 404;
          body = { detail: "Product not found" };
        }
      }
    } else {
      status = 404;
      body = { detail: "Not Found" };
    }
    const reason = { 200: "OK", 404: "Not Found", 503: "Service Unavailable" }[status] ?? "";
    if (log) {
      c.extraLogs.push(...lines, `INFO:     ${client}:${40000 + Math.floor(Math.random() * 20000)} - "GET ${path} HTTP/1.1" ${status} ${reason}`);
    }
    return { status, body: JSON.stringify(body) };
  }

  /** curl from the learner's machine (`from` null) or from inside a container. */
  private curl(args: string[], from: Container | null): SimResult {
    const fail = (output: string, extra: Partial<SimEvent> = {}): SimResult => ({ output, event: { kind: "curl", ok: false, exitCode: 7, ...extra } });
    if (args.includes("-X") && !["GET", "get"].includes(args[args.indexOf("-X") + 1] ?? "")) {
      return fail("(This lab's curl only does GET requests.)", { exitCode: 2 });
    }
    const url = args.find((a, i) => !a.startsWith("-") && !["-X", "-H", "-d", "-o", "-w"].includes(args[i - 1]));
    if (!url) return fail("curl: try 'curl localhost:8080'", { exitCode: 2 });
    const m = url.match(/^(?:https?:\/\/)?([^/:]+)(?::(\d+))?(\/.*)?$/);
    if (!m) return fail(`curl: (3) URL rejected: Malformed input to a URL function`, { exitCode: 3 });
    const [, host, portText, rawPath] = m;
    const port = Number(portText ?? 80);
    const path = rawPath ?? "/";
    const silentErrors = args.some((a) => /^-[a-zA-Z]*s/.test(a)) && !args.some((a) => /^-[a-zA-Z]*S/.test(a));
    const err = (code: number, text: string, extra: Partial<SimEvent> = {}) =>
      fail(silentErrors ? "" : `curl: (${code}) ${text}`, { exitCode: code, port, path, ...extra });
    let target: Container | undefined;
    let containerPort = port;
    let client = "172.17.0.1";
    if (!from) {
      if (!/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(host)) {
        const msg = `curl: (6) Could not resolve host: ${host}`;
        return fail(silentErrors ? "" : msg + (/\./.test(host) ? "\n(This lab has no internet access. Try curl localhost:PORT)" : ""), { exitCode: 6, port, path });
      }
      target = this.containers.find((c) => this.running(c) && c.ports.some((p) => p.host === port));
      if (!target) return err(7, `Failed to connect to localhost port ${port} after 0 ms: Couldn't connect to server`);
      const mapping = target.ports.find((p) => p.host === port)!;
      containerPort = mapping.container;
      client = this.gateway(target);
      const listens = target.behavior.kind === "server" ? target.behavior.port : null;
      if (listens !== containerPort) return err(56, "Recv failure: Connection reset by peer", { target: target.name });
    } else {
      const hit = host === "localhost" || host === "127.0.0.1" ? [{ c: from, ip: "127.0.0.1" }] : this.resolveName(from, host);
      if (!hit.length) return err(6, `Could not resolve host: ${host}`);
      target = hit[0].c;
      client = host === "localhost" ? "127.0.0.1" : this.ipOf(from);
      const listens = target.behavior.kind === "server" ? target.behavior.port : null;
      if (listens !== port) return err(7, `Failed to connect to ${host} port ${port} after 0 ms: Couldn't connect to server`);
    }
    const r = this.httpTo(target, containerPort, path, client);
    if (r.status === 0) return err(52, "Empty reply from server", { target: target.name });
    const showStatus = args.includes("-i") || args.includes("-I");
    const reason = { 200: "OK", 403: "Forbidden", 404: "Not Found", 502: "Bad Gateway", 503: "Service Unavailable" }[r.status] ?? "";
    const output = showStatus ? `HTTP/1.1 ${r.status} ${reason}\n\n${r.body}` : r.body;
    return { output, event: { kind: "curl", ok: r.status === 200, exitCode: 0, target: target.name, port, path, status: r.status } };
  }

  // ---------- networks & DNS ----------

  private allocIp(net: Network) {
    return `${net.subnet}.0.${net.next++}`;
  }

  /** Docker's embedded DNS, asked from inside `from`. */
  resolveName(from: Container, name: string): { c: Container; ip: string }[] {
    const out: { c: Container; ip: string }[] = [];
    if (name === from.id.slice(0, 12) && from.endpoints[0]) out.push({ c: from, ip: from.endpoints[0].ip });
    for (const ep of from.endpoints) {
      const net = this.network(ep.network);
      if (!net?.user) continue;
      for (const other of this.containers) {
        if (!this.running(other)) continue;
        const oep = other.endpoints.find((e) => e.network === ep.network);
        if (!oep) continue;
        if (other.name === name || oep.aliases.includes(name) || (name.length >= 12 && other.id.startsWith(name))) {
          if (!out.some((o) => o.c === other)) out.push({ c: other, ip: oep.ip });
        }
      }
    }
    return out;
  }

  connect(c: Container, net: Network, aliases: string[] = []) {
    if (net.driver !== "bridge") return;
    c.endpoints.push({ network: net.name, ip: this.allocIp(net), aliases });
  }

  createNetwork(name: string, labels: Record<string, string> = {}) {
    const net: Network = { name, id: hex(64), driver: "bridge", subnet: `172.${this.subnets++}`, user: true, createdAt: this.now(), labels, next: 2 };
    this.networks.push(net);
    return net;
  }

  createVolume(name?: string, labels: Record<string, string> = {}) {
    const vol: Volume = { name: name ?? hex(64), anonymous: !name, createdAt: this.now(), labels: name ? labels : { "com.docker.volume.anonymous": "" }, files: {} };
    this.volumes.push(vol);
    return vol;
  }

  private networkObject(n: Network) {
    const containers: Record<string, unknown> = {};
    for (const c of this.containers) {
      const ep = c.endpoints.find((e) => e.network === n.name);
      if (ep && this.running(c)) {
        containers[c.id] = { Name: c.name, EndpointID: hex(64), MacAddress: macFor(ep.ip), IPv4Address: `${ep.ip}/16`, IPv6Address: "" };
      }
    }
    return {
      Name: n.name,
      Id: n.id,
      Created: new Date(n.createdAt).toISOString().replace("Z", "000000Z"),
      Scope: "local",
      Driver: n.driver,
      EnableIPv4: true,
      EnableIPv6: false,
      IPAM: {
        Driver: "default",
        Options: n.user ? {} : null,
        Config: n.subnet ? [{ Subnet: `${n.subnet}.0.0/16`, Gateway: `${n.subnet}.0.1` }] : [],
      },
      Internal: false,
      Attachable: false,
      Ingress: false,
      ConfigFrom: { Network: "" },
      ConfigOnly: false,
      Containers: containers,
      Options: n.name === "bridge" ? { "com.docker.network.bridge.default_bridge": "true", "com.docker.network.bridge.name": "docker0" } : {},
      Labels: n.labels,
    };
  }

  private networkCmd(args: string[], ok: Ok, fail: Fail): SimResult {
    const [sub, ...rest] = args;
    const names = rest.filter((a, i) => !a.startsWith("-") && !["-f", "--filter", "--format", "-d", "--driver", "--subnet", "--alias"].includes(rest[i - 1]));
    const flag = (f: string[]) => {
      const i = rest.findIndex((a) => f.includes(a));
      if (i !== -1) return rest[i + 1] ?? "";
      const inline = rest.find((a) => f.some((x) => a.startsWith(`${x}=`)));
      return inline ? inline.slice(inline.indexOf("=") + 1) : null;
    };
    switch (sub) {
      case "ls":
      case "list": {
        const filter = flag(["-f", "--filter"]);
        const want = filter?.startsWith("name=") ? filter.slice(5) : null;
        const list = [...this.networks].filter((n) => !want || n.name.includes(want)).sort((a, b) => a.name.localeCompare(b.name));
        if (rest.includes("-q") || rest.includes("--quiet")) return ok("network-ls", list.map((n) => n.id.slice(0, 12)).join("\n"));
        return ok("network-ls", table(["NETWORK ID", "NAME", "DRIVER", "SCOPE"], list.map((n) => [n.id.slice(0, 12), n.name, n.driver, "local"])));
      }
      case "create": {
        const name = names[0];
        if (!name) return fail("network-create", `"docker network create" requires exactly 1 argument.\nUsage:  docker network create [OPTIONS] NETWORK`);
        const driver = flag(["-d", "--driver"]);
        if (driver && driver !== "bridge") return fail("network-create", `(This lab's networks use the bridge driver.)`);
        if (this.network(name) && this.network(name)!.name === name) {
          return fail("network-create", `Error response from daemon: network with name ${name} already exists`, { target: name });
        }
        return ok("network-create", this.createNetwork(name).id, { target: name });
      }
      case "rm":
      case "remove": {
        if (!names.length) return fail("network-rm", `"docker network rm" requires at least 1 argument.`);
        const out: string[] = [];
        let allOk = true;
        for (const n of names) {
          const net = this.network(n);
          if (!net) {
            out.push(`Error response from daemon: network ${n} not found`);
            allOk = false;
          } else if (!net.user) {
            out.push(`Error response from daemon: ${net.name} is a pre-defined network and cannot be removed`);
            allOk = false;
          } else {
            const users = this.containers.filter((c) => this.running(c) && c.endpoints.some((e) => e.network === net.name));
            if (users.length) {
              out.push(
                `Error response from daemon: error while removing network: network ${net.name} has active endpoints (${users.map((c) => `name:"${c.name}" id:"${hex(12)}"`).join(", ")})\nexit status 1`,
              );
              allOk = false;
            } else {
              this.networks = this.networks.filter((x) => x !== net);
              for (const c of this.containers) c.endpoints = c.endpoints.filter((e) => e.network !== net.name);
              out.push(n);
            }
          }
        }
        return { output: out.join("\n"), event: { kind: "network-rm", ok: allOk, exitCode: allOk ? 0 : 1, target: names[names.length - 1] } };
      }
      case "inspect": {
        if (!names.length) return fail("network-inspect", `"docker network inspect" requires at least 1 argument.`);
        const format = flag(["-f", "--format"]);
        const objs: unknown[] = [];
        const outs: string[] = [];
        for (const n of names) {
          const net = this.network(n);
          if (!net) return fail("network-inspect", `[]\nError response from daemon: network ${n} not found`, { target: n });
          const obj = this.networkObject(net);
          if (format !== null) {
            try {
              outs.push(renderTemplate(format, obj));
            } catch (e) {
              return fail("network-inspect", (e as Error).message, { target: n });
            }
          } else objs.push(obj);
        }
        return ok("network-inspect", format !== null ? outs.join("\n") : JSON.stringify(objs, null, 4), { target: names[0] });
      }
      case "connect":
      case "disconnect": {
        const [netName, ctr] = names;
        if (!netName || !ctr) return fail(`network-${sub}`, `"docker network ${sub}" requires exactly 2 arguments.\nUsage:  docker network ${sub} [OPTIONS] NETWORK CONTAINER`);
        const net = this.network(netName);
        if (!net) return fail(`network-${sub}`, `Error response from daemon: network ${netName} not found`);
        const c = this.container(ctr);
        if (!c) return fail(`network-${sub}`, `Error response from daemon: No such container: ${ctr}`);
        const has = c.endpoints.some((e) => e.network === net.name);
        if (sub === "connect") {
          if (has) return fail("network-connect", `Error response from daemon: endpoint with name ${c.name} already exists in network ${net.name}`);
          const alias = flag(["--alias"]);
          this.connect(c, net, alias ? [alias] : []);
        } else {
          if (!has) return fail("network-disconnect", `Error response from daemon: container ${c.id} is not connected to network ${net.name}`);
          c.endpoints = c.endpoints.filter((e) => e.network !== net.name);
        }
        return ok(`network-${sub}`, "", { target: c.name });
      }
      case "prune":
        return fail("network-prune", "(Pruning isn't part of this lab: remove networks by name with docker network rm.)");
      default:
        return fail("network", `Usage:  docker network COMMAND\n\nCommands in this lab: connect, create, disconnect, inspect, ls, rm`);
    }
  }

  // ---------- volumes ----------

  private volumeUsers(v: Volume) {
    return this.containers.filter((c) => c.mounts.some((m) => m.type === "volume" && m.source === v.name));
  }

  private volumeObject(v: Volume) {
    return {
      CreatedAt: new Date(v.createdAt).toISOString().slice(0, 19) + "Z",
      Driver: "local",
      Labels: Object.keys(v.labels).length ? v.labels : null,
      Mountpoint: `/var/lib/docker/volumes/${v.name}/_data`,
      Name: v.name,
      Options: null,
      Scope: "local",
    };
  }

  private volumeCmd(args: string[], ok: Ok, fail: Fail): SimResult {
    const [sub, ...rest] = args;
    const valueFlags =
      sub === "ls" || sub === "list" ? ["-f", "--filter", "--format"] : sub === "inspect" ? ["-f", "--format"] : sub === "create" ? ["-d", "--driver", "--label"] : [];
    const names = rest.filter((a, i) => !a.startsWith("-") && !valueFlags.includes(rest[i - 1]));
    switch (sub) {
      case "ls":
      case "list": {
        const filters: string[] = [];
        rest.forEach((a, i) => {
          if (a === "-f" || a === "--filter") filters.push(rest[i + 1] ?? "");
          else if (a.startsWith("--filter=")) filters.push(a.slice(9));
        });
        const list = [...this.volumes]
          .filter((v) =>
            filters.every((f) =>
              f.startsWith("name=")
                ? v.name.includes(f.slice(5))
                : f === "dangling=true"
                  ? !this.volumeUsers(v).length
                  : f === "dangling=false"
                    ? this.volumeUsers(v).length > 0
                    : true,
            ),
          )
          .sort((a, b) => a.name.localeCompare(b.name));
        if (rest.includes("-q") || rest.includes("--quiet")) return ok("volume-ls", list.map((v) => v.name).join("\n"));
        return ok("volume-ls", table(["DRIVER", "VOLUME NAME"], list.map((v) => ["local", v.name])));
      }
      case "create": {
        const name = names[0];
        if (name && this.volume(name)) return ok("volume-create", name, { target: name });
        if (name && !/^[a-zA-Z0-9][a-zA-Z0-9_.-]+$/.test(name)) {
          return fail("volume-create", `Error response from daemon: create ${name}: "${name}" includes invalid characters for a local volume name, only "[a-zA-Z0-9][a-zA-Z0-9_.-]" are allowed. If you intended to pass a host directory, use absolute path`);
        }
        const v = this.createVolume(name);
        return ok("volume-create", v.name, { target: v.name });
      }
      case "inspect": {
        if (!names.length) return fail("volume-inspect", `"docker volume inspect" requires at least 1 argument.`);
        const fi = rest.findIndex((a) => a === "-f" || a === "--format");
        const format = fi !== -1 ? (rest[fi + 1] ?? "") : (rest.find((a) => a.startsWith("--format="))?.slice(9) ?? null);
        const objs: unknown[] = [];
        const outs: string[] = [];
        for (const n of names) {
          const v = this.volume(n);
          if (!v) return fail("volume-inspect", `[]\nError response from daemon: get ${n}: no such volume`, { target: n });
          if (format !== null) {
            try {
              outs.push(renderTemplate(format, this.volumeObject(v)));
            } catch (e) {
              return fail("volume-inspect", (e as Error).message);
            }
          } else objs.push(this.volumeObject(v));
        }
        return ok("volume-inspect", format !== null ? outs.join("\n") : JSON.stringify(objs, null, 4), { target: names[0] });
      }
      case "rm":
      case "remove": {
        if (!names.length) return fail("volume-rm", `"docker volume rm" requires at least 1 argument.`);
        const out: string[] = [];
        let allOk = true;
        for (const n of names) {
          const v = this.volume(n);
          if (!v) {
            out.push(`Error response from daemon: get ${n}: no such volume`);
            allOk = false;
            continue;
          }
          const users = this.volumeUsers(v);
          if (users.length) {
            out.push(`Error response from daemon: remove ${n}: volume is in use - [${users.map((c) => c.id).join(", ")}]`);
            allOk = false;
            continue;
          }
          this.volumes = this.volumes.filter((x) => x !== v);
          out.push(n);
        }
        return { output: out.join("\n"), event: { kind: "volume-rm", ok: allOk, exitCode: allOk ? 0 : 1, target: names[names.length - 1] } };
      }
      case "prune": {
        const all = rest.includes("-a") || rest.includes("--all");
        const force = rest.includes("-f") || rest.includes("--force");
        const warning = all
          ? "WARNING! This will remove all local volumes not used by at least one container."
          : "WARNING! This will remove anonymous local volumes not used by at least one container.";
        if (!force) {
          return fail("volume-prune", `${warning}\nAre you sure you want to continue? [y/N] \n(This terminal can't answer prompts. Nothing was deleted: run it again with -f to confirm.)`);
        }
        const gone = this.volumes.filter((v) => (all || v.anonymous) && !this.volumeUsers(v).length);
        this.volumes = this.volumes.filter((v) => !gone.includes(v));
        const size = gone.reduce((s, v) => s + (v.pg ? 47.2 : 0.01), 0);
        return ok(
          "volume-prune",
          gone.length ? `Deleted Volumes:\n${gone.map((v) => v.name).join("\n")}\n\nTotal reclaimed space: ${size.toFixed(1)}MB` : "Total reclaimed space: 0B",
          { flags: all ? ["-a"] : [] },
        );
      }
      default:
        return fail("volume", `Usage:  docker volume COMMAND\n\nCommands in this lab: create, inspect, ls, prune, rm`);
    }
  }

  // ---------- files inside containers ----------

  private mountFor(c: Container, path: string) {
    let best: Mount | undefined;
    for (const m of c.mounts) {
      if ((path === m.target || path.startsWith(`${m.target}/`)) && (!best || m.target.length > best.target.length)) best = m;
    }
    return best ? { m: best, rel: path.slice(best.target.length) } : null;
  }

  fileAt(c: Container, path: string): string | undefined {
    const hit = this.mountFor(c, path);
    if (hit) {
      if (hit.m.type === "bind") return this.host[hit.m.source + hit.rel];
      if (hit.m.type === "tmpfs") return c.tmpfsFiles[path];
      return this.volume(hit.m.source)?.files[hit.rel];
    }
    if (path in c.files) return c.files[path] ?? undefined;
    return imageFiles(this.repoOf(c))[path];
  }

  /** Entries in a directory, or null when it doesn't exist. */
  listDir(c: Container, dir: string): string[] | null {
    const d = dir.replace(/\/+$/, "") || "/";
    if (d === "/") return ROOT_DIRS.concat(this.repoOf(c) === "shopkart-api" ? ["app", "venv"] : []).sort();
    const kids = new Set<string>();
    let exists = false;
    const add = (paths: string[], prefix: string) => {
      for (const p of paths) {
        if (p === prefix) exists = true;
        if (p.startsWith(`${prefix}/`)) {
          exists = true;
          kids.add(p.slice(prefix.length + 1).split("/")[0]);
        }
      }
    };
    const hit = this.mountFor(c, d);
    if (hit) {
      exists = true;
      if (hit.m.type === "bind") add(Object.keys(this.host), hit.m.source + hit.rel);
      else if (hit.m.type === "tmpfs") add(Object.keys(c.tmpfsFiles), d);
      else add(Object.keys(this.volume(hit.m.source)?.files ?? {}).map((k) => hit.m.target + k), d);
    } else {
      add(Object.keys(imageFiles(this.repoOf(c))), d);
      add(Object.keys(c.files).filter((k) => c.files[k] !== null), d);
      for (const [k, v] of Object.entries(c.files)) if (v === null && k.startsWith(`${d}/`)) kids.delete(k.slice(d.length + 1).split("/")[0]);
      add(c.mounts.map((m) => m.target), d);
      if (["/tmp", "/var", "/etc", "/usr", "/home", "/root", "/run", "/opt", "/srv", "/mnt"].includes(d)) exists = true;
    }
    return exists ? [...kids].sort() : null;
  }

  /** Writes a file; returns an error message or null. */
  writeFile(c: Container, path: string, content: string, append = false): string | null {
    const hit = this.mountFor(c, path);
    if (hit?.m.ro) return "Read-only file system";
    const old = this.fileAt(c, path) ?? "";
    const value = append ? old + content : content;
    if (hit) {
      if (hit.m.type === "bind") this.host[hit.m.source + hit.rel] = value;
      else if (hit.m.type === "tmpfs") c.tmpfsFiles[path] = value;
      else {
        const v = this.volume(hit.m.source);
        if (v) v.files[hit.rel] = value;
      }
      return null;
    }
    const parent = path.slice(0, path.lastIndexOf("/")) || "/";
    if (!this.listDir(c, parent)) return "nonexistent directory";
    c.files[path] = value;
    return null;
  }

  private removeFile(c: Container, path: string): boolean {
    if (this.fileAt(c, path) === undefined) return false;
    const hit = this.mountFor(c, path);
    if (hit?.m.type === "bind") delete this.host[hit.m.source + hit.rel];
    else if (hit?.m.type === "tmpfs") delete c.tmpfsFiles[path];
    else if (hit) delete this.volume(hit.m.source)?.files[hit.rel];
    else if (imageFiles(this.repoOf(c))[path] !== undefined) c.files[path] = null;
    else delete c.files[path];
    return true;
  }

  // ---------- programs inside containers ----------

  /** Runs a command line inside `c` (sh -c, or a program with its arguments). */
  shellIn(c: Container, cmd: string[]): { out: string; code: number } {
    const [p, ...a] = cmd;
    if ((p === "sh" || p === "ash" || p === "/bin/sh" || p === "bash") && a[0] === "-c") return this.script(c, a[1] ?? "");
    return this.program(c, cmd, true);
  }

  private script(c: Container, text: string): { out: string; code: number } {
    const outs: string[] = [];
    let code = 0;
    for (const part of splitList(text)) {
      if ((part.op === "&&" && code !== 0) || (part.op === "||" && code === 0)) continue;
      const tokens = tokenize(part.cmd.replace(/\$\?/g, String(code)));
      const redirect = tokens.findIndex((t) => t === ">" || t === ">>");
      let r: { out: string; code: number };
      if (redirect !== -1) {
        const file = tokens[redirect + 1];
        const res = this.program(c, tokens.slice(0, redirect), false);
        const path = resolvePath(file ?? "", "/");
        const err = res.code === 0 ? this.writeFile(c, path, `${res.out}\n`, tokens[redirect] === ">>") : null;
        r = err ? { out: `sh: can't create ${file}: ${err}`, code: 1 } : { out: res.code === 0 ? "" : res.out, code: res.code };
      } else r = this.program(c, tokens, false);
      if (r.out) outs.push(r.out);
      code = r.code;
      if (tokens[0] === "exit") break;
    }
    return { out: outs.join("\n"), code };
  }

  /** One program inside `c`. `direct`: started by Docker itself (not via sh). */
  program(c: Container, cmd: string[], direct: boolean): { out: string; code: number } {
    const [p, ...a] = cmd;
    const repo = this.repoOf(c);
    const listen = REGISTRY[repo]?.port;
    const env = this.envOf(c);
    const ok = (out: string) => ({ out, code: 0 });
    const files = a.filter((x) => !x.startsWith("-"));
    switch (p) {
      case undefined:
        return ok("");
      case "echo":
        return ok(a.join(" "));
      case "true":
      case "sleep":
        return ok("");
      case "false":
        return { out: "", code: 1 };
      case "exit":
        return { out: "", code: Number(a[0] ?? 0) };
      case "hostname":
        return ok(c.id.slice(0, 12));
      case "whoami":
        return repo === "shopkart-api" ? { out: "whoami: unknown uid 10001", code: 1 } : ok("root");
      case "id":
        return ok(repo === "shopkart-api" ? "uid=10001(shopkart) gid=65533(nogroup) groups=65533(nogroup)" : "uid=0(root) gid=0(root) groups=0(root)");
      case "pwd":
        return ok(repo === "shopkart-api" ? "/app" : "/");
      case "env":
      case "printenv":
        return ok(["PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin", `HOSTNAME=${c.id.slice(0, 12)}`, ...c.env, "HOME=/root"].join("\n"));
      case "ls": {
        const target = files[0] ?? (repo === "shopkart-api" ? "/app" : "/");
        const dir = resolvePath(target, repo === "shopkart-api" ? "/app" : "/");
        if (this.fileAt(c, dir) !== undefined) return ok(target);
        const kids = this.listDir(c, dir);
        if (!kids) return { out: `ls: ${target}: No such file or directory`, code: 1 };
        return ok(kids.join("\n"));
      }
      case "cat": {
        const outs: string[] = [];
        for (const f of files) {
          const path = resolvePath(f, repo === "shopkart-api" ? "/app" : "/");
          if (path === "/etc/resolv.conf") {
            outs.push(this.resolvConf(c));
            continue;
          }
          const content = this.fileAt(c, path);
          if (content === undefined) {
            outs.push(`cat: ${f}: ${this.listDir(c, path) ? "Is a directory" : "No such file or directory"}`);
            return { out: outs.join("\n"), code: 1 };
          }
          outs.push(content.replace(/\n$/, ""));
        }
        return ok(outs.join("\n"));
      }
      case "touch": {
        for (const f of files) {
          const path = resolvePath(f, "/");
          if (this.fileAt(c, path) !== undefined) continue;
          const err = this.writeFile(c, path, "");
          if (err) return { out: `touch: ${f}: ${err === "nonexistent directory" ? "No such file or directory" : err}`, code: 1 };
        }
        return ok("");
      }
      case "rm":
        for (const f of files) {
          const path = resolvePath(f, "/");
          const hit = this.mountFor(c, path);
          if (hit?.m.ro) return { out: `rm: can't remove '${f}': Read-only file system`, code: 1 };
          if (!this.removeFile(c, path)) return { out: `rm: can't remove '${f}': No such file or directory`, code: 1 };
        }
        return ok("");
      case "mkdir":
        for (const f of files) this.writeFile(c, `${resolvePath(f, "/")}/.keep`, "");
        return ok("");
      case "df": {
        const path = resolvePath(files[0] ?? "/", "/");
        const hit = this.mountFor(c, path);
        const head = "Filesystem                Size      Used Available Use% Mounted on";
        const row = (fs: string, size: string, used: string, avail: string, use: string, at: string) =>
          `${fs.padEnd(20)}${size.padStart(10)}${used.padStart(10)}${avail.padStart(10)}${use.padStart(5)} ${at}`;
        if (hit?.m.type === "tmpfs") {
          const size = `${(hit.m.sizeMB ?? 3968).toFixed(1)}M`;
          return ok(`${head}\n${row("tmpfs", size, "0", size, "0%", hit.m.target)}`);
        }
        if (hit) return ok(`${head}\n${row("/dev/root", "28.9G", "12.1G", "16.8G", "42%", hit.m.target)}`);
        return ok(`${head}\n${row("overlay", "28.9G", "12.1G", "16.8G", "42%", "/")}`);
      }
      case "ps":
        return ok(`PID   USER     TIME  COMMAND\n    1 root      0:00 ${this.mainProcess(c)}\n   42 root      0:00 ps`);
      case "netstat":
      case "ss":
        if (!listen) return ok("Active Internet connections (only servers)\nProto Recv-Q Send-Q Local Address           Foreign Address         State");
        return ok(
          `Active Internet connections (only servers)\nProto Recv-Q Send-Q Local Address           Foreign Address         State\ntcp        0      0 0.0.0.0:${listen}${" ".repeat(Math.max(1, 16 - String(listen).length))}0.0.0.0:*               LISTEN${c.endpoints.some((e) => this.network(e.network)?.user) ? "\ntcp        0      0 127.0.0.11:37131        0.0.0.0:*               LISTEN" : ""}`,
        );
      case "ping": {
        const ci = a.indexOf("-c");
        const count = ci !== -1 ? Math.max(1, Number(a[ci + 1]) || 1) : 3;
        const host = a.filter((x, i) => !x.startsWith("-") && a[i - 1] !== "-c" && a[i - 1] !== "-W")[0];
        if (!host) return { out: "BusyBox v1.37.0 multi-call binary.\n\nUsage: ping [OPTIONS] HOST", code: 1 };
        let ip: string | null = null;
        if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
          const reachable = this.containers.some(
            (o) => this.running(o) && o.endpoints.some((e) => e.ip === host && c.endpoints.some((ce) => ce.network === e.network)),
          );
          if (!reachable) {
            return {
              out: `PING ${host} (${host}): 56 data bytes\n\n--- ${host} ping statistics ---\n${count} packets transmitted, 0 packets received, 100% packet loss`,
              code: 1,
            };
          }
          ip = host;
        } else {
          const hit = host === "localhost" ? [{ c, ip: "127.0.0.1" }] : this.resolveName(c, host);
          if (!hit.length) return { out: `ping: bad address '${host}'`, code: 1 };
          ip = hit[0].ip;
        }
        const times = Array.from({ length: count }, () => (0.05 + Math.random() * 0.1).toFixed(3));
        const sorted = [...times].map(Number).sort((x, y) => x - y);
        const avg = (sorted.reduce((s, t) => s + t, 0) / count).toFixed(3);
        return ok(
          [
            `PING ${host} (${ip}): 56 data bytes`,
            ...times.map((t, i) => `64 bytes from ${ip}: seq=${i} ttl=64 time=${t} ms`),
            "",
            `--- ${host} ping statistics ---`,
            `${count} packets transmitted, ${count} packets received, 0% packet loss`,
            `round-trip min/avg/max = ${sorted[0].toFixed(3)}/${avg}/${sorted[count - 1].toFixed(3)} ms`,
            ...(ci === -1 ? ["(ping keeps going until Ctrl+C; this lab stopped it after 3. Use -c 1 to send just one.)"] : []),
          ].join("\n"),
        );
      }
      case "getent": {
        if (a[0] !== "hosts" || !a[1]) return { out: "", code: 1 };
        const hit = this.resolveName(c, a[1]);
        if (!hit.length) return { out: "", code: 2 };
        return ok(`${hit[0].ip.padEnd(18)}${a[1]}  ${a[1]}`);
      }
      case "nslookup": {
        const host = files[0];
        const hit = host ? this.resolveName(c, host) : [];
        const net = c.endpoints.some((e) => this.network(e.network)?.user);
        const server = net ? "127.0.0.11" : "168.63.129.16";
        if (!hit.length) return { out: `Server:\t\t${server}\nAddress:\t${server}:53\n\n** server can't find ${host}: NXDOMAIN`, code: 1 };
        return ok(`Server:\t\t${server}\nAddress:\t${server}:53\n\nNon-authoritative answer:\n${hit.map((h) => `Name:\t${host}\nAddress: ${h.ip}`).join("\n")}`);
      }
      case "wget": {
        const url = files[0];
        if (!url) return { out: "BusyBox v1.37.0 multi-call binary.\n\nUsage: wget [OPTIONS] URL", code: 1 };
        const m = url.match(/^(?:https?:\/\/)?([^/:]+)(?::(\d+))?(\/.*)?$/);
        const host = m?.[1] ?? url;
        const port = Number(m?.[2] ?? 80);
        const hit = host === "localhost" || host === "127.0.0.1" ? [{ c, ip: "127.0.0.1" }] : this.resolveName(c, host);
        if (!hit.length) return { out: `wget: bad address '${host}${m?.[2] ? `:${port}` : ""}'`, code: 1 };
        const t = hit[0].c;
        const listens = t.behavior.kind === "server" ? t.behavior.port : null;
        if (listens !== port) return { out: `wget: can't connect to remote host (${hit[0].ip}): Connection refused`, code: 1 };
        const r = this.httpTo(t, port, m?.[3] ?? "/", host === "localhost" ? "127.0.0.1" : this.ipOf(c), "Wget");
        if (r.status === 0) return { out: "wget: error getting response: Connection reset by peer", code: 1 };
        if (r.status !== 200) {
          const reason = { 403: "Forbidden", 404: "Not Found", 502: "Bad Gateway", 503: "Service Unavailable" }[r.status] ?? "";
          return { out: `wget: server returned error: HTTP/1.1 ${r.status} ${reason}`, code: 1 };
        }
        return ok(r.body);
      }
      case "curl":
        if (repo !== "nginx") return direct ? this.notFound(p) : { out: `sh: curl: not found`, code: 127 };
        {
          const r = this.curl(a, c);
          return { out: r.output, code: r.event.exitCode ?? (r.event.ok ? 0 : 1) };
        }
      case "nginx":
        if (repo !== "nginx") break;
        if (a[0] === "-v") return ok("nginx version: nginx/1.30.7");
        if (a[0] === "-s" && a[1] === "reload") {
          if (c.upstreams) c.upstreams = this.resolveName(c, "api").map((h) => ({ id: h.c.id, ip: h.ip }));
          return ok(`${this.nginxTime()} [notice] 52#52: signal process started`);
        }
        if (a[0] === "-t") return ok("nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful");
        break;
      case "redis-cli":
        if (repo !== "redis") break;
        if ((a[0] ?? "").toLowerCase() === "ping") return ok("PONG");
        if ((a[0] ?? "").toLowerCase() === "dbsize") return ok("0");
        if (["hgetall", "keys"].includes((a[0] ?? "").toLowerCase())) return ok("");
        return { out: "(This lab's redis-cli knows: ping, dbsize, hgetall KEY)", code: 1 };
      case "pg_isready":
        if (repo !== "postgres") break;
        return ok(`/var/run/postgresql:5432 - accepting connections`);
      case "psql":
        if (repo !== "postgres") break;
        return this.psql(c, a, env);
      case "python":
      case "python3":
        if (repo !== "python" && repo !== "shopkart-api") break;
        if (a[0] === "--version" || a[0] === "-V") return ok("Python 3.12.16");
        return { out: "(Interactive Python isn't available here. Use python -c \"print('hi')\" with docker run.)", code: 0 };
      case "sh":
      case "ash":
      case "/bin/sh":
        return ok("(Interactive shells aren't available in this lab. Run one command at a time, e.g. docker exec web ls)");
      case "bash":
        if (repo === "ubuntu") return ok("(Interactive shells aren't available in this lab. Run one command at a time, e.g. docker exec web ls)");
        return direct
          ? { out: `OCI runtime exec failed: exec failed: unable to start container process: exec: "bash": executable file not found in $PATH: unknown`, code: 127 }
          : { out: "sh: bash: not found", code: 127 };
    }
    return direct ? this.notFound(p) : { out: `sh: ${p}: not found`, code: 127 };
  }

  private notFound(p: string) {
    return { out: `OCI runtime exec failed: exec failed: unable to start container process: exec: "${p}": executable file not found in $PATH: unknown`, code: 127 };
  }

  private resolvConf(c: Container) {
    const user = c.endpoints.some((e) => this.network(e.network)?.user);
    return user
      ? "# Generated by Docker Engine.\n# This file can be edited; Docker Engine will not make further changes once it\n# has been modified.\n\nnameserver 127.0.0.11\noptions ndots:0\n\n# Based on host file: '/etc/resolv.conf' (internal resolver)\n# ExtServers: [host(127.0.0.53)]\n# Overrides: []\n# Option ndots from: internal"
      : "# Generated by Docker Engine.\n# This file can be edited; Docker Engine will not make further changes once it\n# has been modified.\n\nnameserver 168.63.129.16\n\n# Based on host file: '/run/systemd/resolve/resolv.conf' (legacy)\n# Overrides: []";
  }

  private psql(c: Container, a: string[], env: Record<string, string>): { out: string; code: number } {
    let user = "root";
    let sql: string | null = null;
    for (let i = 0; i < a.length; i++) {
      if (a[i] === "-U") user = a[++i] ?? user;
      else if (a[i].startsWith("--username=")) user = a[i].slice(11);
      else if (a[i] === "-c" || a[i] === "--command") sql = a[++i] ?? "";
      else if (a[i] === "-d" || a[i] === "-h" || a[i] === "-p") i++;
    }
    const owner = env.POSTGRES_USER || "postgres";
    if (user !== owner && user !== "postgres") {
      return { out: `psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: FATAL:  role "${user}" does not exist`, code: 2 };
    }
    if (sql === null) return { out: "(Interactive psql isn't available here. Pass the SQL with -c, e.g. psql -U shopkart -c 'SELECT count(*) FROM products;')", code: 0 };
    const vol = this.volumeAt(c, "/var/lib/postgresql/data");
    if (!vol?.pg) return { out: "psql: error: the database system is starting up", code: 2 };
    const r = runSql(sql, vol.pg.products);
    vol.pg.products = r.products;
    return { out: r.out, code: r.ok ? 0 : 1 };
  }

  private mainProcess(c: Container) {
    const repo = this.repoOf(c);
    if (repo === "nginx") return "nginx: master process nginx -g daemon off;";
    if (repo === "redis") return "redis-server *:6379";
    if (repo === "postgres") return "postgres";
    if (repo === "shopkart-api") return "/venv/bin/python3 /venv/bin/uvicorn shopkart_api.main:app --host 0.0.0.0 --port 8000";
    return c.cmd.join(" ") || repo;
  }

  // ---------- container lifecycle ----------

  /** What the container's program does when it starts (from image, command, env, mounts, limits). */
  private behaviorFor(c: Container): Behavior {
    const repo = this.repoOf(c);
    const cmd = c.cmd;
    const tag = splitImage(c.image).tag;
    const version = tag.match(/^\d+(?:\.\d+)*/)?.[0];
    const now = this.now();
    const ts = new Date(now).toISOString().slice(0, 19).replace("T", " ");
    const env = this.envOf(c);
    const own = cmd.length === 0 || ["nginx", "redis-server", "postgres", "uvicorn", "httpd-foreground"].includes(cmd[0]);
    if (!own && ["nginx", "redis", "postgres", "httpd", "shopkart-api"].includes(repo)) {
      if (cmd[0] === "sleep" || (cmd[0] === "tail" && cmd.includes("-f"))) return { kind: "server", port: null, logs: [], ignoresTerm: true };
      const r = this.shellIn(c, cmd);
      if (r.code === 127 && !["sh", "bash"].includes(cmd[0]) && (repo === "redis" || repo === "postgres")) {
        return { kind: "exit", exitCode: 127, logs: [`/usr/local/bin/docker-entrypoint.sh: exec: line 184: ${cmd[0]}: not found`] };
      }
      return { kind: "exit", exitCode: r.code, logs: r.out ? r.out.split("\n") : [] };
    }
    switch (repo) {
      case "nginx": {
        const confMount = c.mounts.find((m) => m.target === "/etc/nginx/conf.d/default.conf");
        const proxies = !!confMount && (this.host[confMount.source] ?? "").includes("proxy_pass http://api:8000");
        if (proxies) {
          const ups = this.resolveName(c, "api");
          if (!ups.length) {
            return {
              kind: "crash",
              exitCode: 1,
              logs: [
                "/docker-entrypoint.sh: Configuration complete; ready for start up",
                `${ts.replace(/-/g, "/")} [emerg] 1#1: host not found in upstream "api" in /etc/nginx/conf.d/default.conf:9`,
                'nginx: [emerg] host not found in upstream "api" in /etc/nginx/conf.d/default.conf:9',
              ],
            };
          }
          c.upstreams = ups.map((h) => ({ id: h.c.id, ip: h.ip }));
        } else c.upstreams = undefined;
        return {
          kind: "server",
          port: 80,
          logs: [
            "/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration",
            "/docker-entrypoint.sh: Configuration complete; ready for start up",
            `${ts.replace(/-/g, "/")} [notice] 1#1: nginx/${version && version.split(".").length === 3 ? version : "1.30.7"}`,
            `${ts.replace(/-/g, "/")} [notice] 1#1: start worker processes`,
          ],
        };
      }
      case "httpd":
        return { kind: "server", port: 80, logs: ["[mpm_event:notice] AH00489: Apache/2.4.62 (Unix) configured -- resuming normal operations"] };
      case "redis":
        return {
          kind: "server",
          port: 6379,
          logs: [
            `1:C ${redisTime(now)} * Redis version=8.8.4, bits=64, commit=00000000, modified=1, pid=1, just started`,
            `1:M ${redisTime(now)} * Ready to accept connections tcp`,
          ],
        };
      case "postgres": {
        const vol = this.volumeAt(c, "/var/lib/postgresql/data");
        if (vol?.pg) {
          return {
            kind: "server",
            port: 5432,
            logs: [
              "",
              "PostgreSQL Database directory appears to contain a database; Skipping initialization",
              "",
              `${ts}.000 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432`,
              `${ts}.000 UTC [1] LOG:  database system is ready to accept connections`,
            ],
          };
        }
        if (!env.POSTGRES_PASSWORD && env.POSTGRES_HOST_AUTH_METHOD !== "trust") {
          return { kind: "crash", exitCode: 1, logs: POSTGRES_NO_PASSWORD };
        }
        const seed = c.mounts.find((m) => m.target.startsWith("/docker-entrypoint-initdb.d") && m.type === "bind");
        const seeded = !!seed && Object.keys(this.host).some((p) => (p === seed.source || p.startsWith(`${seed.source}/`)) && p.endsWith(".sql"));
        if (vol) vol.pg = { products: seeded ? SEED_PRODUCTS.map((p) => ({ ...p })) : null };
        return {
          kind: "server",
          port: 5432,
          logs: [
            'The files belonging to this database system will be owned by user "postgres".',
            ...(seeded
              ? ["", "/usr/local/bin/docker-entrypoint.sh: running /docker-entrypoint-initdb.d/seed.sql", "CREATE TABLE", "INSERT 0 8", ""]
              : []),
            "PostgreSQL init process complete; ready for start up.",
            "",
            `${ts}.000 UTC [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432`,
            `${ts}.000 UTC [1] LOG:  database system is ready to accept connections`,
          ],
        };
      }
      case "shopkart-api": {
        const ver = env.APP_VERSION ?? (tag === "compose" ? "1.2" : /^\d/.test(tag) ? tag : "dev");
        const kind = (env.DATABASE_URL ?? "").startsWith("postgres") ? "postgres" : "sqlite";
        return {
          kind: "server",
          port: 8000,
          logs: [
            `INFO shopkart: ShopKart ${ver} starting (env=${env.APP_ENV ?? "local"}, db=${kind})`,
            "INFO:     Started server process [1]",
            "INFO:     Waiting for application startup.",
            "INFO:     Application startup complete.",
            "INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)",
          ],
        };
      }
      case "python": {
        const codeIdx = cmd.indexOf("-c");
        if (cmd[0]?.startsWith("python") && codeIdx === -1 && cmd.length <= 1) {
          return { kind: "exit", exitCode: 0, logs: ["(An interactive Python prompt would open here. In this lab, pass code with: python -c \"print('hi')\")"] };
        }
        if (codeIdx !== -1 && cmd[0]?.startsWith("python")) {
          const code = cmd.slice(codeIdx + 1).join(" ");
          const out: string[] = [];
          for (const stmt of code.split(";").map((s) => s.trim())) {
            const p = stmt.match(/^print\(\s*(['"])(.*)\1\s*(?:,[^)]*)?\)$/);
            if (p) {
              out.push(p[2]);
              continue;
            }
            const alloc = stmt.match(/bytearray\(\s*(\d+)\s*\*\s*1024\s*\*\s*1024\s*\)/);
            if (alloc && c.memoryMB !== null && Number(alloc[1]) + 12 > c.memoryMB) {
              return { kind: "exit", exitCode: 137, logs: out, oom: true };
            }
          }
          return { kind: "exit", exitCode: 0, logs: out };
        }
        break;
      }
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
            " 1. The Docker client contacted the Docker daemon.",
            ' 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.',
            " 3. The Docker daemon created a new container from that image which runs the",
            "    executable that produces the output you are currently reading.",
            " 4. The Docker daemon streamed that output to the Docker client, which sent it",
            "    to your terminal.",
            "",
          ],
        };
    }
    // alpine, ubuntu, busybox, python with a command: a script that exits.
    if (cmd[0] === "sleep" || (cmd[0] === "tail" && cmd.includes("-f"))) return { kind: "server", port: null, logs: [], ignoresTerm: true };
    if (!cmd.length) return { kind: "exit", exitCode: 0, logs: [] };
    const r = this.shellIn(c, cmd);
    return { kind: "exit", exitCode: r.code, logs: r.out ? r.out.split("\n") : [] };
  }

  /** Parses `-v` / `--mount` / `--tmpfs` into a mount (or an error message). */
  private parseMount(flag: string, value: string): Mount | string {
    if (flag === "--tmpfs") {
      const [target, opts = ""] = value.split(":");
      const size = opts.match(/size=([\w.]+)/)?.[1];
      return { type: "tmpfs", source: "", target, ro: false, sizeMB: size ? (parseMemory(size) ?? undefined) : undefined };
    }
    if (flag === "--mount") {
      const kv: Record<string, string> = {};
      for (const part of value.split(",")) {
        const [k, v = "true"] = part.split("=");
        kv[k.trim()] = v.trim();
      }
      const type = (kv.type ?? "volume") as Mount["type"];
      const target = kv.dst ?? kv.destination ?? kv.target ?? "";
      const src = kv.src ?? kv.source ?? "";
      const ro = "readonly" in kv || "ro" in kv;
      if (!target) return `invalid argument "${value}" for "--mount" flag: target is required`;
      if (type === "bind") {
        const path = resolvePath(src, this.cwd);
        if (this.host[path] === undefined && !this.hostIsDir(path)) {
          return `docker: Error response from daemon: invalid mount config for type "bind": bind source path does not exist: ${path}`;
        }
        return { type, source: path, target, ro };
      }
      if (type === "tmpfs") return { type, source: "", target, ro: false, sizeMB: kv["tmpfs-size"] ? Number(kv["tmpfs-size"]) / 1024 / 1024 : undefined };
      return { type: "volume", source: src, target, ro };
    }
    const parts = value.split(":");
    if (parts.length === 1) return { type: "volume", source: "", target: parts[0], ro: false };
    const [src, target, mode = ""] = parts;
    const ro = mode.split(",").includes("ro");
    if (src.startsWith("/") || src.startsWith(".") || src.startsWith("~")) {
      const path = resolvePath(src.replace(/^~/, HOME), this.cwd);
      return { type: "bind", source: path, target, ro };
    }
    return { type: "volume", source: src, target, ro };
  }

  /** Creates a container from a spec (docker run / create, compose). */
  createContainer(spec: RunSpec): { c: Container } | { error: string } {
    const { repo, tag } = splitImage(spec.ref);
    const known = REGISTRY[repo];
    const now = this.now();
    const mounts: Mount[] = [];
    const newVolumes: Volume[] = [];
    for (const m of spec.mounts) {
      if (m.type === "volume") {
        let vol = m.source ? this.volume(m.source) : undefined;
        if (!vol) {
          vol = { name: m.source || hex(64), anonymous: !m.source, createdAt: now, labels: m.source ? {} : { "com.docker.volume.anonymous": "" }, files: {} };
          newVolumes.push(vol);
        }
        mounts.push({ ...m, source: vol.name });
      } else mounts.push(m);
    }
    for (const target of known?.volumes ?? []) {
      if (!mounts.some((m) => m.target === target)) {
        const vol: Volume = { name: hex(64), anonymous: true, createdAt: now, labels: { "com.docker.volume.anonymous": "" }, files: {} };
        newVolumes.push(vol);
        mounts.push({ type: "volume", source: vol.name, target, ro: false });
      }
    }
    // An empty volume mounted over image files gets a copy of them first.
    for (const m of mounts) {
      const vol = newVolumes.find((v) => v.name === m.source) ?? (m.type === "volume" ? this.volume(m.source) : undefined);
      if (vol && !Object.keys(vol.files).length && !vol.pg) {
        for (const [p, content] of Object.entries(imageFiles(repo))) if (p.startsWith(`${m.target}/`)) vol.files[p.slice(m.target.length)] = content;
      }
    }
    this.volumes.push(...newVolumes);
    const shown = spec.cmd.join(" ");
    const c: Container = {
      id: hex(64),
      name: spec.name || `${ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]}_${NOUNS[Math.floor(Math.random() * NOUNS.length)]}`,
      image: tag === "latest" ? repo : `${repo}:${tag}`,
      command: spec.cmd.length ? `"${shown.slice(0, 19)}${shown.length > 19 ? "…" : ""}"` : (known?.command ?? '""'),
      cmd: spec.cmd,
      createdAt: now,
      startedAt: now,
      behavior: { kind: "exit", exitCode: 0, logs: [] },
      restart: spec.restart ?? { name: "no", max: 0 },
      memoryMB: spec.memoryMB ?? null,
      ports: spec.ports,
      env: spec.env,
      extraLogs: [],
      pastLogs: [],
      autoRemove: !!spec.autoRemove,
      created: true,
      mounts,
      endpoints: [],
      networkMode: spec.network ?? "bridge",
      files: {},
      tmpfsFiles: {},
      labels: spec.labels ?? {},
      healthcheck: spec.healthcheck ?? repo === "shopkart-api",
      healthyFrom: now + HEALTH_START_MS,
    };
    const net = this.network(c.networkMode);
    if (net) this.connect(c, net, spec.aliases ?? []);
    this.containers.push(c);
    return { c };
  }

  /** Starts a created or stopped container. */
  startContainer(c: Container) {
    const now = this.now();
    if (!c.created) c.pastLogs = this.state(c).logs;
    c.extraLogs = [];
    c.created = false;
    c.stopped = undefined;
    c.startedAt = now;
    c.healthyFrom = now + HEALTH_START_MS;
    c.tmpfsFiles = {};
    c.behavior = this.behaviorFor(c);
  }

  /** docker stop / kill. Returns false if it wasn't running. */
  stopContainer(c: Container, kill = false) {
    const st = this.state(c);
    if (st.status === "exited" || st.status === "created") return false;
    const b = c.behavior;
    const exitCode = kill ? 137 : st.status === "running" ? (b.kind === "server" && b.ignoresTerm ? 137 : 0) : st.exitCode;
    if (this.repoOf(c) === "nginx" && st.status === "running") {
      c.extraLogs.push(`${this.nginxTime()} [notice] 1#1: signal 3 (SIGQUIT) received, shutting down`, `${this.nginxTime()} [notice] 1#1: exit`);
    }
    if (this.repoOf(c) === "shopkart-api" && st.status === "running" && !kill) {
      c.extraLogs.push("INFO:     Shutting down", "INFO:     Waiting for application shutdown.", "INFO:     Application shutdown complete.", "INFO:     Finished server process [1]");
    }
    c.pastLogs = this.state(c).logs;
    c.extraLogs = [];
    c.stopped = { at: this.now(), exitCode };
    c.tmpfsFiles = {};
    if (c.autoRemove) this.removeContainer(c, true);
    return true;
  }

  /** Removes a container; `volumes`: also its anonymous volumes (rm -v, --rm). */
  removeContainer(c: Container, volumes: boolean) {
    this.containers = this.containers.filter((x) => x !== c);
    if (volumes) {
      const anon = c.mounts.filter((m) => m.type === "volume" && this.volume(m.source)?.anonymous).map((m) => m.source);
      this.volumes = this.volumes.filter((v) => !anon.includes(v.name) || this.volumeUsers(v).length > 0);
    }
  }

  // ---------- docker ----------

  private inspectObject(c: Container) {
    const s = this.state(c);
    const h = this.health(c);
    return {
      Id: c.id,
      Created: new Date(c.createdAt).toISOString(),
      Path: c.cmd[0] ?? "",
      Args: c.cmd.slice(1),
      State: {
        Status: s.status,
        Running: s.status === "running",
        Paused: false,
        Restarting: s.status === "restarting",
        OOMKilled: s.oom,
        Dead: false,
        Pid: s.status === "running" ? 4242 : 0,
        ExitCode: s.status === "running" ? 0 : s.exitCode,
        Error: "",
        StartedAt: new Date(c.startedAt).toISOString(),
        FinishedAt: c.stopped ? new Date(c.stopped.at).toISOString() : "0001-01-01T00:00:00Z",
        ...(c.healthcheck ? { Health: { Status: h ?? "unhealthy", FailingStreak: h === "unhealthy" ? 3 : 0 } } : {}),
      },
      Image: `sha256:${this.findImage(c.image)?.id ?? hex(12)}${hex(52)}`,
      Name: `/${c.name}`,
      RestartCount: s.restartCount,
      HostConfig: {
        NetworkMode: c.networkMode,
        PortBindings: Object.fromEntries(c.ports.map((p) => [`${p.container}/tcp`, [{ HostIp: p.ip ?? "", HostPort: String(p.host) }]])),
        RestartPolicy: { Name: c.restart.name, MaximumRetryCount: c.restart.max },
        AutoRemove: c.autoRemove,
        Binds: c.mounts.filter((m) => m.type === "bind" || (m.type === "volume" && !this.volume(m.source)?.anonymous)).map((m) => `${m.source}:${m.target}${m.ro ? ":ro" : ""}`),
        Tmpfs: Object.fromEntries(c.mounts.filter((m) => m.type === "tmpfs").map((m) => [m.target, m.sizeMB ? `size=${m.sizeMB}m` : ""])),
        Memory: c.memoryMB ? Math.round(c.memoryMB * 1024 * 1024) : 0,
        MemorySwap: c.memoryMB ? Math.round(c.memoryMB * 2 * 1024 * 1024) : 0,
      },
      Mounts: c.mounts
        .filter((m) => m.type !== "tmpfs")
        .map((m) =>
          m.type === "bind"
            ? { Type: "bind", Source: m.source, Destination: m.target, Mode: m.ro ? "ro" : "", RW: !m.ro, Propagation: "rprivate" }
            : { Type: "volume", Name: m.source, Source: `/var/lib/docker/volumes/${m.source}/_data`, Destination: m.target, Driver: "local", Mode: this.volume(m.source)?.anonymous ? "" : "z", RW: !m.ro, Propagation: "" },
        ),
      Config: {
        Hostname: c.id.slice(0, 12),
        Env: c.env,
        Cmd: c.cmd.length ? c.cmd : [c.command.replace(/"/g, "").replace("…", "")],
        Image: c.image,
        Labels: c.labels,
      },
      NetworkSettings: {
        Ports: Object.fromEntries(c.ports.map((p) => [`${p.container}/tcp`, [{ HostIp: p.ip ?? "0.0.0.0", HostPort: String(p.host) }]])),
        Networks: Object.fromEntries(
          c.endpoints.map((e) => {
            const net = this.network(e.network)!;
            const up = s.status === "running";
            return [
              e.network,
              {
                IPAMConfig: net.user ? {} : null,
                Links: null,
                Aliases: net.user ? e.aliases : null,
                NetworkID: net.id,
                Gateway: up ? `${net.subnet}.0.1` : "",
                IPAddress: up ? e.ip : "",
                IPPrefixLen: up ? 16 : 0,
                MacAddress: up ? macFor(e.ip) : "",
                DNSNames: net.user ? [c.name, c.id.slice(0, 12), ...e.aliases] : null,
              },
            ];
          }),
        ),
      },
    };
  }

  private docker(args: string[], ok: Ok, fail: Fail): SimResult {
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
            ? `Client: Docker Engine - Community\n Version:           29.9.1\n API version:       1.56\n Go version:        go1.26.9\n Git commit:        dfc520d\n OS/Arch:           linux/amd64\n Context:           default\n\nServer: Docker Engine - Community\n Engine:\n  Version:          29.9.1\n  API version:      1.56 (minimum version 1.40)\n  OS/Arch:          linux/amd64\n containerd:\n  Version:          v2.4.2\n runc:\n  Version:          1.5.2`
            : "Docker version 29.9.1, build dfc520d",
        );
      case "pull":
        return this.pull(rest.find((a) => !a.startsWith("-")), ok, fail);
      case "images":
      case "image":
        if (sub === "image" && rest[0] !== "ls") return fail("images", `Try "docker images".`);
        return ok(
          "images",
          table(
            ["REPOSITORY", "TAG", "IMAGE ID", "CREATED", "SIZE"],
            this.images.map((i) => [i.repo, i.tag, i.id, i.createdDaysAgo ? `${i.createdDaysAgo} days ago` : "2 hours ago", i.size]),
          ),
        );
      case "run":
        return this.run(rest, ok, fail, true);
      case "create":
        return this.run(rest, ok, fail, false);
      case "ps":
        return this.ps(rest, ok, fail);
      case "container":
        if (rest[0] === "ls" || rest[0] === "list") return this.ps(rest.slice(1), ok, fail);
        if (["run", "create", "start", "stop", "restart", "kill", "rm", "logs", "inspect", "exec", "top", "stats", "port", "diff"].includes(rest[0])) {
          return this.docker(rest, ok, fail);
        }
        return fail("ps", `Try "docker ps".`);
      case "network":
        return this.networkCmd(rest, ok, fail);
      case "volume":
        return this.volumeCmd(rest, ok, fail);
      case "compose":
        return composeCommand(this, rest);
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
        const follow = rest.some((a) => a === "-f" || a === "--follow" || /^-[a-z]*f[a-z]*$/.test(a));
        const note = follow ? "\n(Following stops here in this lab: in a real terminal new lines keep appearing until you press Ctrl+C.)" : "";
        const shown = tail !== null ? (tail === 0 ? [] : logs.slice(-tail)) : logs;
        return ok("logs", shown.join("\n") + note, { target: c.name, flags: [...(tail !== null ? ["--tail"] : []), ...(follow ? ["-f"] : [])] });
      }
      case "stop":
      case "start":
      case "restart":
      case "kill":
        return this.lifecycle(sub, rest.filter((a, i) => !a.startsWith("-") && !["-t", "--time", "-s", "--signal"].includes(rest[i - 1])), fail);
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
        return this.execIn(rest, fail);
      case "inspect": {
        let format: string | null = null;
        const names: string[] = [];
        for (let i = 0; i < rest.length; i++) {
          if (rest[i] === "--format" || rest[i] === "-f") format = rest[++i] ?? "";
          else if (rest[i].startsWith("--format=")) format = rest[i].slice(9);
          else if (rest[i] === "--type") i++;
          else if (!rest[i].startsWith("-")) names.push(rest[i]);
        }
        if (!names.length) return fail("inspect", `"docker inspect" requires at least 1 argument.`);
        const outs: string[] = [];
        const objs: unknown[] = [];
        let target: string | undefined;
        let allOk = true;
        for (const n of names) {
          const c = this.container(n);
          const net = c ? undefined : this.network(n);
          const vol = c || net ? undefined : this.volume(n);
          const obj = c ? this.inspectObject(c) : net ? this.networkObject(net) : vol ? this.volumeObject(vol) : null;
          if (!obj) {
            outs.push(`Error: No such object: ${n}`);
            allOk = false;
            continue;
          }
          target = c?.name ?? net?.name ?? vol?.name;
          if (format !== null) {
            try {
              outs.push(renderTemplate(format, obj));
            } catch (e) {
              if (!(e instanceof TemplateError)) throw e;
              return { output: `\n${e.message}`, event: { kind: "inspect", ok: false, exitCode: 1, target } };
            }
          } else objs.push(obj);
        }
        const output = format !== null ? outs.join("\n") : [JSON.stringify(objs, null, 4), ...outs].filter((s) => s !== "[]").join("\n");
        return { output, event: { kind: "inspect", ok: allOk, exitCode: allOk ? 0 : 1, target, flags: format !== null ? ["--format"] : [] } };
      }
      case "stats": {
        const names = rest.filter((a, i) => !a.startsWith("-") && rest[i - 1] !== "--format");
        const missing = names.filter((n) => !this.container(n));
        if (missing.length) return fail("stats", `Error response from daemon: No such container: ${missing[0]}`);
        const list = names.length
          ? names.map((n) => this.container(n)!)
          : this.containers.filter((c) => this.running(c) || (rest.includes("-a") || rest.includes("--all")));
        const rows = list.map((c) => {
          const running = this.running(c);
          const repo = this.repoOf(c);
          const used = running ? ({ nginx: 3.4, httpd: 6.1, redis: 3.9, postgres: 21.7, "shopkart-api": 45.3 } as Record<string, number>)[repo] ?? 0.4 : 0;
          const limit = c.memoryMB ?? 7936;
          return [
            c.id.slice(0, 12),
            c.name,
            running ? `${(Math.random() * 0.4).toFixed(2)}%` : "0.00%",
            `${formatBytes(used)} / ${formatBytes(limit)}`,
            `${((used / limit) * 100).toFixed(2)}%`,
            running ? "1.2kB / 0B" : "0B / 0B",
            "0B / 0B",
            running ? (repo === "postgres" ? "6" : repo === "nginx" ? "3" : repo === "redis" ? "6" : "1") : "0",
          ];
        });
        const note = rest.includes("--no-stream") ? "" : "\n(Live updates aren't available in this lab; this is one snapshot, as with --no-stream.)";
        return ok(
          "stats",
          table(["CONTAINER ID", "NAME", "CPU %", "MEM USAGE / LIMIT", "MEM %", "NET I/O", "BLOCK I/O", "PIDS"], rows) + note,
          { target: list[0]?.name, flags: rest.includes("--no-stream") ? ["--no-stream"] : [] },
        );
      }
      case "top": {
        const name = rest.find((a) => !a.startsWith("-"));
        if (!name) return fail("top", `"docker top" requires at least 1 argument.`);
        const c = this.container(name);
        if (!c) return fail("top", `Error response from daemon: No such container: ${name}`);
        if (!this.running(c)) return fail("top", `Error response from daemon: container ${c.id} is not running`, { target: c.name });
        const repo = this.repoOf(c);
        const t = new Date(c.startedAt).toISOString().slice(11, 16);
        const base = 18400 + (parseInt(c.id.slice(0, 3), 16) % 1000) * 7;
        const row = (uid: string, pid: number, ppid: number, cmd: string) =>
          [uid, String(pid), String(ppid), "0", t, "?", "00:00:00", cmd].map((v, i) => (i === 7 ? v : v.padEnd(20))).join("");
        const procs =
          repo === "nginx"
            ? [row("root", base, base - 20, "nginx: master process nginx -g daemon off;"), row("101", base + 61, base, "nginx: worker process"), row("101", base + 62, base, "nginx: worker process")]
            : repo === "postgres"
              ? [row("70", base, base - 20, "postgres"), row("70", base + 50, base, "postgres: checkpointer "), row("70", base + 51, base, "postgres: background writer ")]
              : repo === "redis"
                ? [row("999", base, base - 20, "redis-server *:6379")]
                : repo === "shopkart-api"
                  ? [row("10001", base, base - 20, "/venv/bin/python3 /venv/bin/uvicorn shopkart_api.main:app --host 0.0.0.0 --port 8000")]
                  : [row("root", base, base - 20, c.cmd.join(" ") || repo)];
        const head = ["UID", "PID", "PPID", "C", "STIME", "TTY", "TIME", "CMD"].map((v, i) => (i === 7 ? v : v.padEnd(20))).join("");
        return ok("top", [head, ...procs].join("\n"), { target: c.name });
      }
      case "port": {
        const name = rest.find((a) => !a.startsWith("-"));
        const c = name ? this.container(name) : undefined;
        if (!c) return fail("port", name ? `Error response from daemon: No such container: ${name}` : `"docker port" requires at least 1 argument.`);
        return ok(
          "port",
          c.ports.flatMap((p) => (p.ip ? [`${p.container}/tcp -> ${p.ip}:${p.host}`] : [`${p.container}/tcp -> 0.0.0.0:${p.host}`, `${p.container}/tcp -> [::]:${p.host}`])).join("\n"),
          { target: c.name },
        );
      }
      case "diff": {
        const name = rest.find((a) => !a.startsWith("-"));
        const c = name ? this.container(name) : undefined;
        if (!c) return fail("diff", name ? `Error response from daemon: No such container: ${name}` : `"docker diff" requires exactly 1 argument.`);
        const img = imageFiles(this.repoOf(c));
        const lines = new Map<string, string>();
        for (const [p, v] of Object.entries(c.files)) {
          const parts = p.split("/").filter(Boolean);
          for (let i = 1; i < parts.length; i++) {
            const dir = `/${parts.slice(0, i).join("/")}`;
            if (!lines.has(dir)) lines.set(dir, `C ${dir}`);
          }
          lines.set(p, `${v === null ? "D" : img[p] !== undefined ? "C" : "A"} ${p}`);
        }
        return ok("diff", [...lines.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, l]) => l).join("\n"), { target: c.name });
      }
      case "system":
        return fail("system", "(docker system isn't part of this lab. Try docker ps -a, docker volume ls and docker images.)");
      default:
        return fail("unknown", `docker: '${sub}' is not a docker command (in this lab).\nType "help" to see the commands you can use.`);
    }
  }

  private ps(args: string[], ok: Ok, fail: Fail): SimResult {
    let all = false;
    let quiet = false;
    let format: string | null = null;
    const filters: [string, string][] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === "-a" || a === "--all") all = true;
      else if (a === "-q" || a === "--quiet") quiet = true;
      else if (a === "-aq" || a === "-qa") all = quiet = true;
      else if (a === "-s" || a === "--size" || a === "--no-trunc") continue;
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
    const list = this.containers
      .filter((c) => {
        const st = this.state(c).status;
        if (!all && st !== "running" && st !== "restarting") return false;
        return filters.every(([k, v]) =>
          k === "name"
            ? c.name.includes(v)
            : k === "status"
              ? st === v
              : k === "ancestor"
                ? c.image.startsWith(v)
                : k === "network"
                  ? c.endpoints.some((e) => e.network === v)
                  : k === "volume"
                    ? c.mounts.some((m) => m.source === v)
                    : k === "label"
                      ? Object.entries(c.labels).some(([lk, lv]) => (v.includes("=") ? `${lk}=${lv}` === v : lk === v))
                      : true,
        );
      })
      .reverse();
    if (quiet) return ok("ps", list.map((c) => c.id.slice(0, 12)).join("\n"), { all });
    if (format !== null) {
      const isTable = /^table\s+/.test(format);
      const fmt = format.replace(/^table\s+/, "");
      const rows: string[] = [];
      for (const c of list) {
        try {
          rows.push(renderTemplate(fmt, this.psRow(c)));
        } catch (e) {
          return fail("ps", (e as Error).message);
        }
      }
      if (!isTable) return ok("ps", rows.join("\n"), { all });
      const header = fmt
        .replace(/\\t/g, "\t")
        .replace(/\{\{\s*\.(\w+)\s*\}\}/g, (_m, k: string) =>
          ({ ID: "CONTAINER ID", RunningFor: "CREATED", CreatedAt: "CREATED AT" })[k] ?? k.replace(/([a-z])([A-Z])/g, "$1 $2").toUpperCase(),
        );
      return ok("ps", table(header.split("\t"), rows.map((r) => r.split("\t"))), { all });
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

  psRow(c: Container) {
    return {
      ID: c.id.slice(0, 12),
      Names: c.name,
      Name: c.name,
      Image: c.image,
      Command: c.command,
      Status: this.statusText(c),
      State: this.state(c).status,
      Ports: this.portsText(c),
      Networks: c.endpoints.map((e) => e.network).join(","),
      Mounts: c.mounts.filter((m) => m.type === "volume").map((m) => (m.source.length > 15 ? `${m.source.slice(0, 15)}…` : m.source)).join(","),
      Service: c.labels["com.docker.compose.service"] ?? "",
      Project: c.labels["com.docker.compose.project"] ?? "",
      CreatedAt: new Date(c.createdAt).toISOString(),
      RunningFor: `${ago(this.now() - c.createdAt)} ago`,
      Labels: Object.entries(c.labels).map(([k, v]) => `${k}=${v}`).join(","),
    };
  }

  private pull(ref: string | undefined, ok: Ok, fail: Fail): SimResult {
    if (!ref) return fail("pull", `"docker pull" requires exactly 1 argument.\nUsage:  docker pull NAME[:TAG]`);
    const { repo, tag } = splitImage(ref);
    const known = REGISTRY[repo];
    if (!known || known.local) {
      return fail(
        "pull",
        `${ref.includes(":") ? "" : `Using default tag: ${tag}\n`}Error response from daemon: pull access denied for ${repo}, repository does not exist or may require 'docker login'${known?.local ? "\n(shopkart-api is built from the course repo, not pulled: it's already on this machine. See docker images.)" : `\n(This lab's registry has: ${Object.keys(REGISTRY).filter((r) => !REGISTRY[r].local).join(", ")})`}`,
      );
    }
    const digest = hex(64);
    if (this.findImage(`${repo}:${tag}`)) {
      return ok("pull", `${tag}: Pulling from library/${repo}\nDigest: sha256:${digest}\nStatus: Image is up to date for ${repo}:${tag}\ndocker.io/library/${repo}:${tag}`, { target: repo });
    }
    this.addImage(`${repo}:${tag}`);
    const layers = Array.from({ length: repo === "hello-world" ? 1 : 4 }, () => `${hex(12)}: Pull complete`).join("\n");
    return ok(
      "pull",
      `${ref.includes(":") ? "" : `Using default tag: ${tag}\n`}${tag}: Pulling from library/${repo}\n${layers}\nDigest: sha256:${digest}\nStatus: Downloaded newer image for ${repo}:${tag}\ndocker.io/library/${repo}:${tag}`,
      { target: repo },
    );
  }

  /** Makes sure an image is here, pulling it like `docker run` does. */
  ensureImage(ref: string): { out: string; error?: string } {
    const { repo, tag } = splitImage(ref);
    if (this.findImage(`${repo}:${tag}`)) return { out: "" };
    const known = REGISTRY[repo];
    if (!known || known.local) {
      return {
        out: "",
        error: `Unable to find image '${repo}:${tag}' locally\ndocker: Error response from daemon: pull access denied for ${repo}, repository does not exist or may require 'docker login'\n\nRun 'docker run --help' for more information`,
      };
    }
    const pulled = this.pull(`${repo}:${tag}`, (k, o) => ({ output: o, event: { kind: k, ok: true } }), (k, o) => ({ output: o, event: { kind: k, ok: false } }));
    return { out: `Unable to find image '${repo}:${tag}' locally\n${pulled.output}\n` };
  }

  private run(args: string[], ok: Ok, fail: Fail, start: boolean): SimResult {
    const kind = start ? "run" : "create";
    let detach = false;
    const spec: RunSpec = { ref: "", cmd: [], env: [], ports: [], mounts: [], aliases: [], labels: {} };
    let i = 0;
    let hostNet = false;
    const usage = `\nSee 'docker ${kind} --help' (or type "help").`;
    for (; i < args.length; i++) {
      const a = args[i];
      if (!a.startsWith("-")) break;
      const [flag, inline] = a.startsWith("--") && a.includes("=") ? [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)] : [a, undefined];
      const take = () => inline ?? args[++i] ?? "";
      if (flag === "-d" || flag === "--detach") detach = true;
      else if (["-it", "-ti", "-i", "-t", "--interactive", "--tty", "--init", "-P", "--publish-all", "--read-only", "--privileged"].includes(flag)) continue;
      else if (["-dit", "-itd", "-dt", "-td", "-id", "-di"].includes(flag)) detach = true;
      else if (flag === "--rm") spec.autoRemove = true;
      else if (flag === "--name") spec.name = take();
      else if (flag === "-e" || flag === "--env") spec.env.push(take());
      else if (flag === "-p" || flag === "--publish") {
        const v = take();
        const m = v.match(/^(?:([\d.]+):)?(\d+):(\d+)(?:\/tcp)?$/);
        if (!m) return fail(kind, `docker: invalid publish spec "${v}". Use HOST:CONTAINER, e.g. -p 8080:80`, { exitCode: 125 });
        spec.ports.push({ host: Number(m[2]), container: Number(m[3]), ip: m[1] && m[1] !== "0.0.0.0" ? m[1] : undefined });
      } else if (flag === "--restart") {
        const v = take();
        const m = v.match(/^(no|always|unless-stopped|on-failure)(?::(\d+))?$/);
        if (!m) return fail(kind, `docker: invalid restart policy '${v}'. Use no, always, unless-stopped or on-failure[:max-retries].`, { exitCode: 125 });
        spec.restart = { name: m[1] as Container["restart"]["name"], max: Number(m[2] ?? 0) };
      } else if (flag === "-m" || flag === "--memory") {
        const v = take();
        const mb = parseMemory(v);
        if (mb === null) return fail(kind, `invalid argument "${v}" for "-m, --memory" flag: invalid size`, { exitCode: 125 });
        if (mb < 6) return fail(kind, "docker: Error response from daemon: Minimum memory limit allowed is 6MB.", { exitCode: 125 });
        spec.memoryMB = mb;
      } else if (flag === "--network" || flag === "--net") {
        const v = take();
        if (v === "host") hostNet = true;
        spec.network = v;
      } else if (flag === "--network-alias" || flag === "--alias") spec.aliases!.push(take());
      else if (flag === "-v" || flag === "--volume" || flag === "--mount" || flag === "--tmpfs") {
        const m = this.parseMount(flag, take());
        if (typeof m === "string") return fail(kind, m, { exitCode: 125 });
        spec.mounts.push(m);
      } else if (flag === "-l" || flag === "--label") {
        const [k, v = ""] = take().split("=");
        spec.labels![k] = v;
      } else if (["--memory-swap", "--cpus", "-w", "--workdir", "--hostname", "-h", "-u", "--user", "--log-opt", "--pids-limit", "--stop-timeout", "--cap-drop", "--cap-add", "--security-opt", "--platform", "--pull"].includes(flag)) {
        take();
      } else {
        return fail(kind, `unknown flag: ${a}${usage}`, { exitCode: 125 });
      }
    }
    spec.ref = args[i] ?? "";
    if (!spec.ref) return fail(kind, `"docker ${kind}" requires at least 1 argument.\nUsage:  docker ${kind} [OPTIONS] IMAGE [COMMAND] [ARG...]`, { exitCode: 125 });
    spec.cmd = args.slice(i + 1);
    const pulled = this.ensureImage(spec.ref);
    if (pulled.error) return fail(kind, pulled.error, { exitCode: 125 });
    let out = pulled.out;
    if (spec.network && !this.network(spec.network)) {
      return fail(kind, `${out}docker: Error response from daemon: network ${spec.network} not found\n\nRun 'docker ${kind} --help' for more information`, { exitCode: 125 });
    }
    if (spec.name && this.containers.some((c) => c.name === spec.name)) {
      const other = this.containers.find((c) => c.name === spec.name)!;
      return fail(
        kind,
        `${out}docker: Error response from daemon: Conflict. The container name "/${spec.name}" is already in use by container "${other.id}". You have to remove (or rename) that container to be able to reuse that name.\n\nRun 'docker ${kind} --help' for more information`,
        { exitCode: 125 },
      );
    }
    if (spec.autoRemove && spec.restart && spec.restart.name !== "no") {
      return fail(kind, "docker: Conflicting options: --restart and --rm.", { exitCode: 125 });
    }
    if (hostNet && spec.ports.length) {
      out += "WARNING: Published ports are discarded when using host network mode\n";
      spec.ports = [];
    }
    if (start) {
      for (const p of spec.ports) {
        if (this.containers.some((c) => this.running(c) && c.ports.some((q) => q.host === p.host))) {
          const made = this.createContainer(spec);
          return fail(
            kind,
            `${out}${detach && "c" in made ? `${made.c.id}\n` : ""}docker: Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint ${spec.name ?? ("c" in made ? made.c.name : "")} (${hex(64)}): Bind for 0.0.0.0:${p.host} failed: port is already allocated\n\nRun 'docker run --help' for more information`,
            { exitCode: 125 },
          );
        }
      }
    }
    const made = this.createContainer(spec);
    if ("error" in made) return fail(kind, made.error, { exitCode: 125 });
    const c = made.c;
    if (!start) return ok("create", out + c.id, { target: c.name });
    this.startContainer(c);
    const b = c.behavior;
    const innerOut = b.logs.join("\n");
    const inner = c.cmd.length ? { cmd: c.cmd[0], args: c.cmd.slice(1), ok: b.kind === "exit" ? b.exitCode === 0 : b.kind === "server", out: innerOut } : undefined;
    if (b.kind === "exit" && c.autoRemove) {
      this.removeContainer(c, true);
      return { output: out + (detach ? c.id : innerOut), event: { kind: "run", ok: detach || b.exitCode === 0, exitCode: detach ? 0 : b.exitCode, target: c.name, inner } };
    }
    if (detach) return ok("run", out + c.id, { target: c.name, inner });
    if (b.kind === "server") {
      return ok(
        "run",
        out + b.logs.join("\n") + "\n\n(The container is running in the foreground. In a real terminal you'd press Ctrl+C to stop it.\n In this lab it keeps running. Tip: add -d to run it in the background.)",
        { target: c.name, inner },
      );
    }
    if (b.kind === "crash") {
      return { output: out + b.logs.join("\n"), event: { kind: "run", ok: false, exitCode: b.exitCode, target: c.name, inner } };
    }
    return { output: out + innerOut, event: { kind: "run", ok: b.exitCode === 0 && !b.oom, exitCode: b.exitCode, target: c.name, inner } };
  }

  private execIn(args: string[], fail: Fail): SimResult {
    const rest: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (rest.length === 0 && ["-it", "-ti", "-i", "-t", "-d", "--interactive", "--tty"].includes(a)) continue;
      if (rest.length === 0 && ["-u", "--user", "-w", "--workdir", "-e", "--env"].includes(a)) {
        i++;
        continue;
      }
      rest.push(a);
    }
    const [name, ...cmd] = rest;
    if (!name || cmd.length === 0) return fail("exec", `"docker exec" requires at least 2 arguments.\nUsage:  docker exec CONTAINER COMMAND [ARG...]`);
    const c = this.container(name);
    if (!c) return fail("exec", `Error response from daemon: No such container: ${name}`);
    const st = this.state(c).status;
    if (st === "restarting") return fail("exec", `Error response from daemon: Container ${c.id} is restarting, wait until the container is running`, { target: c.name });
    if (st !== "running") return fail("exec", `Error response from daemon: container ${c.id} is not running`, { target: c.name });
    const r = this.shellIn(c, cmd);
    const isScript = ["sh", "bash", "ash"].includes(cmd[0]) && cmd[1] === "-c";
    return {
      output: r.out,
      event: {
        kind: "exec",
        ok: r.code === 0,
        exitCode: r.code,
        target: c.name,
        inner: { cmd: isScript ? (tokenize(cmd[2] ?? "")[0] ?? cmd[0]) : cmd[0], args: isScript ? [cmd[2] ?? ""] : cmd.slice(1), ok: r.code === 0, out: r.out },
      },
    };
  }

  private lifecycle(action: string, names: string[], fail: Fail): SimResult {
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
      const st = this.state(c).status;
      if (action === "stop") this.stopContainer(c);
      else if (action === "kill") {
        if (st !== "running" && st !== "restarting") {
          out.push(`Error response from daemon: cannot kill container: ${n}: container ${c.id} is not running`);
          allOk = false;
          continue;
        }
        this.stopContainer(c, true);
      } else if (action === "restart") {
        this.stopContainer(c);
        if (!this.containers.includes(c)) {
          out.push(`Error response from daemon: No such container: ${n}`);
          allOk = false;
          continue;
        }
        this.startContainer(c);
      } else if (st !== "running") {
        // start: a running container stays as it is.
        for (const p of c.ports) {
          if (this.containers.some((o) => o !== c && this.running(o) && o.ports.some((q) => q.host === p.host))) {
            out.push(`Error response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint ${c.name}: Bind for 0.0.0.0:${p.host} failed: port is already allocated\nError: failed to start containers: ${n}`);
            allOk = false;
          }
        }
        if (!allOk) continue;
        this.startContainer(c);
      }
      out.push(n);
    }
    return { output: out.join("\n"), event: { kind: action, ok: allOk, exitCode: allOk ? 0 : 1, target } };
  }

  private remove(args: string[], fail: Fail): SimResult {
    const flags = args.filter((a) => a.startsWith("-"));
    const short = (ch: string) => flags.some((f) => /^-[a-z]+$/.test(f) && f.includes(ch));
    const force = short("f") || flags.includes("--force");
    const vols = short("v") || flags.includes("--volumes");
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
      if ((st === "running" || st === "restarting") && !force) {
        out.push(
          `Error response from daemon: cannot remove container "${c.name}": container is ${st}: stop the container before removing or force remove`,
        );
        allOk = false;
        continue;
      }
      if (st === "running") this.stopContainer(c, true);
      this.removeContainer(c, vols);
      target = c.name;
      out.push(n);
    }
    return { output: out.join("\n"), event: { kind: "rm", ok: allOk, exitCode: allOk ? 0 : 1, target, flags: vols ? ["-v"] : [] } };
  }
}

function macFor(ip: string) {
  const [, , c, d] = ip.split(".").map(Number);
  return `02:42:ac:${(c ?? 0).toString(16).padStart(2, "0")}:00:${(d ?? 0).toString(16).padStart(2, "0")}`;
}

function redisTime(t: number) {
  const d = new Date(t);
  const mon = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  return `${String(d.getUTCDate()).padStart(2, "0")} ${mon} ${d.getUTCFullYear()} ${d.toISOString().slice(11, 23)}`;
}
