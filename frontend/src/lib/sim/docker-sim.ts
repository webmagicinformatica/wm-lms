/**
 * A pretend Docker that runs entirely in the learner's browser: no server,
 * no real containers. It keeps a small model of images and containers and
 * answers the everyday commands the way real Docker does (same table
 * layouts, same error messages), so a lab can teach and check `docker run`,
 * `ps`, `logs`, `stop`, `rm`... without any infrastructure.
 *
 * It only knows the commands below; anything else gets a helpful
 * "not available in this lab" message instead of a fake success.
 */

export type SimEvent = {
  /** Which command ran, e.g. "run", "ps", "curl", "logs". */
  kind: string;
  ok: boolean;
  /** Container the command acted on, when there is one. */
  target?: string;
  /** Host port for curl. */
  port?: number;
};

export type SimResult = { output: string; clear?: boolean; event: SimEvent };

type Image = {
  repo: string;
  tag: string;
  id: string;
  size: string;
  createdDaysAgo: number;
};

type PortMap = { host: number; container: number };

type Container = {
  id: string;
  name: string;
  image: string;
  command: string;
  createdAt: number;
  startedAt: number;
  status: "running" | "exited" | "created";
  exitedAt?: number;
  exitCode?: number;
  ports: PortMap[];
  env: string[];
  logs: string[];
  autoRemove: boolean;
};

/** Images the pretend Docker Hub has. */
const REGISTRY: Record<
  string,
  { size: string; command: string; port?: number; createdDaysAgo: number }
> = {
  nginx: {
    size: "192MB",
    command: '"/docker-entrypoint.…"',
    port: 80,
    createdDaysAgo: 12,
  },
  httpd: {
    size: "148MB",
    command: '"httpd-foreground"',
    port: 80,
    createdDaysAgo: 20,
  },
  redis: {
    size: "117MB",
    command: '"docker-entrypoint.s…"',
    port: 6379,
    createdDaysAgo: 9,
  },
  alpine: { size: "7.8MB", command: '"/bin/sh"', createdDaysAgo: 40 },
  ubuntu: { size: "78.1MB", command: '"/bin/bash"', createdDaysAgo: 25 },
  "hello-world": { size: "13.3kB", command: '"/hello"', createdDaysAgo: 180 },
};

const ADJECTIVES = [
  "brave",
  "eager",
  "happy",
  "jolly",
  "kind",
  "lucid",
  "quirky",
  "sharp",
  "vibrant",
  "zen",
];
const NOUNS = [
  "turing",
  "hopper",
  "lovelace",
  "ritchie",
  "torvalds",
  "knuth",
  "bose",
  "raman",
  "kalam",
  "ramanujan",
];

function hex(n: number) {
  let s = "";
  while (s.length < n) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

function pad(text: string, width: number) {
  return text.length >= width
    ? `${text}   `
    : text + " ".repeat(width - text.length);
}

function table(headers: string[], rows: string[][]) {
  const widths = headers.map(
    (h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)) + 3,
  );
  const line = (cells: string[]) =>
    cells
      .map((c, i) => (i === cells.length - 1 ? c : pad(c, widths[i])))
      .join("");
  return [line(headers), ...rows.map(line)].join("\n");
}

function ago(ms: number) {
  const s = Math.max(1, Math.round(ms / 1000));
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

function splitImage(ref: string) {
  const [repo, tag = "latest"] = ref.split(":");
  return {
    repo: repo
      .replace(/^library\//, "")
      .replace(/^docker\.io\/(library\/)?/, ""),
    tag,
  };
}

const NGINX_PAGE = `<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, the nginx web server is successfully installed and
working. Further configuration is required.</p>
</body>
</html>`;

const HELP = `Commands you can use in this lab:

  docker version                     Show the Docker version
  docker pull IMAGE                  Download an image (try nginx, httpd, redis, alpine, ubuntu)
  docker images                      List downloaded images
  docker run [OPTIONS] IMAGE         Create and start a container
      -d                             run in the background
      -p HOST:CONTAINER              publish a port, e.g. -p 8080:80
      --name NAME                    give the container a name
      -e KEY=VALUE                   set an environment variable
      --rm                           remove the container when it stops
  docker ps [-a]                     List running (or all) containers
  docker logs NAME                   Show a container's output
  docker stop | start | restart NAME
  docker rm [-f] NAME                Remove a container
  docker rmi IMAGE                   Remove an image
  docker exec NAME COMMAND           Run a command inside a running container
  docker inspect NAME                Show a container's details
  curl localhost:PORT                Open a published port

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
    return this.containers.find(
      (c) => c.name === ref || (ref.length >= 3 && c.id.startsWith(ref)),
    );
  }

  exec(line: string): SimResult {
    const args = tokenize(line.trim());
    const ok = (
      kind: string,
      output: string,
      extra: Partial<SimEvent> = {},
    ): SimResult => ({
      output,
      event: { kind, ok: true, ...extra },
    });
    const fail = (
      kind: string,
      output: string,
      extra: Partial<SimEvent> = {},
    ): SimResult => ({
      output,
      event: { kind, ok: false, ...extra },
    });

    if (args.length === 0) return ok("empty", "");
    const [cmd, ...rest] = args;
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
      case "sudo":
        return rest.length
          ? this.exec(rest.join(" "))
          : fail("sudo", "usage: sudo command");
      case "curl":
        return this.curl(rest);
      case "docker":
        return this.docker(rest, ok, fail);
      case "kubectl":
        return fail(
          "unknown",
          "kubectl isn't part of this lab. A Kubernetes lab is coming soon.",
        );
      default:
        return fail(
          "unknown",
          `${cmd}: command not found. Type "help" to see what you can use in this lab.`,
        );
    }
  }

  private curl(args: string[]): SimResult {
    const url = args.find((a) => !a.startsWith("-"));
    if (!url)
      return {
        output: "curl: try 'curl localhost:8080'",
        event: { kind: "curl", ok: false },
      };
    const m = url.match(
      /^(?:https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0)(?::(\d+))?(\/.*)?$/,
    );
    if (!m) {
      return {
        output: `curl: (6) Could not resolve host: ${url.replace(/^https?:\/\//, "").split("/")[0]}\n(This lab has no internet access. Try curl localhost:PORT)`,
        event: { kind: "curl", ok: false },
      };
    }
    const port = Number(m[2] ?? 80);
    const path = m[3] ?? "/";
    const target = this.containers.find(
      (c) => c.status === "running" && c.ports.some((p) => p.host === port),
    );
    if (!target) {
      return {
        output: `curl: (7) Failed to connect to localhost port ${port} after 0 ms: Connection refused`,
        event: { kind: "curl", ok: false, port },
      };
    }
    const repo = splitImage(target.image).repo;
    const stamp = new Date(this.now())
      .toUTCString()
      .replace(/^\w+, /, "")
      .replace(" GMT", " +0000");
    let body = "";
    let status = 200;
    if (repo === "nginx")
      body =
        path === "/"
          ? NGINX_PAGE
          : "<html><body><h1>404 Not Found</h1></body></html>";
    else if (repo === "httpd")
      body =
        path === "/"
          ? "<html><body><h1>It works!</h1></body></html>"
          : "Not Found";
    else body = "curl: (52) Empty reply from server";
    if (path !== "/") status = 404;
    if (repo === "nginx" || repo === "httpd") {
      target.logs.push(
        `172.17.0.1 - - [${stamp}] "GET ${path} HTTP/1.1" ${status} ${body.length} "-" "curl/8.5.0" "-"`,
      );
    }
    return {
      output: body,
      event: { kind: "curl", ok: status === 200, target: target.name, port },
    };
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
            ? `Client:\n Version:           27.3.1\n API version:       1.47\n OS/Arch:           linux/amd64\n\nServer: Docker Engine - Community\n Engine:\n  Version:          27.3.1\n  OS/Arch:          linux/amd64`
            : "Docker version 27.3.1, build ce12230",
        );
      case "pull":
        return this.pull(rest[0], ok, fail);
      case "images":
      case "image":
        if (sub === "image" && rest[0] !== "ls")
          return fail("images", `Try "docker images".`);
        return ok(
          "images",
          table(
            ["REPOSITORY", "TAG", "IMAGE ID", "CREATED", "SIZE"],
            this.images.map((i) => [
              i.repo,
              i.tag,
              i.id,
              `${i.createdDaysAgo} days ago`,
              i.size,
            ]),
          ),
        );
      case "run":
        return this.run(rest, ok, fail);
      case "ps":
      case "container": {
        if (sub === "container" && rest[0] !== "ls")
          return fail("ps", `Try "docker ps".`);
        const all = rest.includes("-a") || rest.includes("--all");
        const quiet = rest.includes("-q");
        const list = this.containers.filter(
          (c) => all || c.status === "running",
        );
        if (quiet)
          return ok("ps", list.map((c) => c.id.slice(0, 12)).join("\n"), {
            target: all ? "all" : "",
          });
        return ok(
          "ps",
          table(
            [
              "CONTAINER ID",
              "IMAGE",
              "COMMAND",
              "CREATED",
              "STATUS",
              "PORTS",
              "NAMES",
            ],
            list.map((c) => [
              c.id.slice(0, 12),
              c.image,
              c.command,
              `${ago(this.now() - c.createdAt)} ago`,
              c.status === "running"
                ? `Up ${ago(this.now() - c.startedAt)}`
                : c.status === "created"
                  ? "Created"
                  : `Exited (${c.exitCode ?? 0}) ${ago(this.now() - (c.exitedAt ?? this.now()))} ago`,
              c.status === "running"
                ? c.ports
                    .map((p) => `0.0.0.0:${p.host}->${p.container}/tcp`)
                    .join(", ") ||
                  (REGISTRY[splitImage(c.image).repo]?.port
                    ? `${REGISTRY[splitImage(c.image).repo]!.port}/tcp`
                    : "")
                : "",
              c.name,
            ]),
          ),
          { target: all ? "all" : "" },
        );
      }
      case "logs": {
        const name = rest.filter((a) => !a.startsWith("-"))[0];
        if (!name)
          return fail(
            "logs",
            `"docker logs" requires exactly 1 argument.\nUsage:  docker logs CONTAINER`,
          );
        const c = this.container(name);
        if (!c)
          return fail(
            "logs",
            `Error response from daemon: No such container: ${name}`,
          );
        return ok("logs", c.logs.join("\n"), { target: c.name });
      }
      case "stop":
      case "start":
      case "restart":
      case "kill":
        return this.lifecycle(
          sub,
          rest.filter((a) => !a.startsWith("-")),
          ok,
          fail,
        );
      case "rm":
        return this.remove(rest, ok, fail);
      case "rmi": {
        const ref = rest.filter((a) => !a.startsWith("-"))[0];
        if (!ref)
          return fail("rmi", `"docker rmi" requires at least 1 argument.`);
        const { repo, tag } = splitImage(ref);
        const img = this.images.find(
          (i) => (i.repo === repo && i.tag === tag) || i.id.startsWith(ref),
        );
        if (!img)
          return fail(
            "rmi",
            `Error response from daemon: No such image: ${ref}`,
          );
        const user = this.containers.find(
          (c) => splitImage(c.image).repo === img.repo,
        );
        if (user && !rest.includes("-f")) {
          return fail(
            "rmi",
            `Error response from daemon: conflict: unable to remove repository reference "${ref}" (must force) - container ${user.id.slice(0, 12)} is using its referenced image ${img.id}`,
          );
        }
        this.images = this.images.filter((i) => i !== img);
        return ok(
          "rmi",
          `Untagged: ${img.repo}:${img.tag}\nDeleted: sha256:${img.id}${hex(52)}`,
          { target: img.repo },
        );
      }
      case "exec":
        return this.execIn(rest, ok, fail);
      case "inspect": {
        const name = rest.filter((a) => !a.startsWith("-"))[0];
        const c = name ? this.container(name) : undefined;
        if (!c) return fail("inspect", `Error: No such object: ${name ?? ""}`);
        return ok(
          "inspect",
          JSON.stringify(
            [
              {
                Id: c.id,
                Name: `/${c.name}`,
                Image: c.image,
                State: {
                  Status: c.status,
                  Running: c.status === "running",
                  ExitCode: c.exitCode ?? 0,
                },
                Config: { Env: c.env, Cmd: c.command.replace(/"/g, "") },
                NetworkSettings: {
                  IPAddress:
                    c.status === "running"
                      ? `172.17.0.${2 + this.containers.indexOf(c)}`
                      : "",
                  Ports: Object.fromEntries(
                    c.ports.map((p) => [
                      `${p.container}/tcp`,
                      [{ HostIp: "0.0.0.0", HostPort: String(p.host) }],
                    ]),
                  ),
                },
              },
            ],
            null,
            4,
          ),
          { target: c.name },
        );
      }
      default:
        return fail(
          "unknown",
          `docker: '${sub}' is not a docker command (in this lab).\nType "help" to see the commands you can use.`,
        );
    }
  }

  private pull(
    ref: string | undefined,
    ok: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
    fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
  ): SimResult {
    if (!ref)
      return fail(
        "pull",
        `"docker pull" requires exactly 1 argument.\nUsage:  docker pull NAME[:TAG]`,
      );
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
      return ok(
        "pull",
        `${tag}: Pulling from library/${repo}\nDigest: sha256:${digest}\nStatus: Image is up to date for ${repo}:${tag}\ndocker.io/library/${repo}:${tag}`,
        { target: repo },
      );
    }
    this.images.push({
      repo,
      tag,
      id: hex(12),
      size: known.size,
      createdDaysAgo: known.createdDaysAgo,
    });
    const layers = Array.from(
      { length: repo === "hello-world" ? 1 : 4 },
      () => `${hex(12)}: Pull complete`,
    ).join("\n");
    return ok(
      "pull",
      `${ref.includes(":") ? "" : `Using default tag: ${tag}\n`}${tag}: Pulling from library/${repo}\n${layers}\nDigest: sha256:${digest}\nStatus: Downloaded newer image for ${repo}:${tag}\ndocker.io/library/${repo}:${tag}`,
      { target: repo },
    );
  }

  private run(
    args: string[],
    ok: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
    fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
  ): SimResult {
    let detach = false;
    let name: string | undefined;
    let autoRemove = false;
    const ports: PortMap[] = [];
    const env: string[] = [];
    let i = 0;
    for (; i < args.length; i++) {
      const a = args[i];
      if (!a.startsWith("-")) break;
      const take = () => {
        if (a.includes("=") && a.startsWith("--"))
          return a.split("=").slice(1).join("=");
        return args[++i];
      };
      if (a === "-d" || a === "--detach") detach = true;
      else if (a === "-it" || a === "-ti" || a === "-i" || a === "-t") continue;
      else if (a === "-dit" || a === "-itd" || a === "-dt" || a === "-td")
        detach = true;
      else if (a === "--rm") autoRemove = true;
      else if (a === "--name" || a.startsWith("--name=")) name = take();
      else if (a === "-e" || a === "--env" || a.startsWith("--env="))
        env.push(take() ?? "");
      else if (a === "-p" || a === "--publish" || a.startsWith("--publish=")) {
        const spec = take() ?? "";
        const m = spec.match(/^(?:[\d.]+:)?(\d+):(\d+)(?:\/tcp)?$/);
        if (!m)
          return fail(
            "run",
            `docker: invalid publish spec "${spec}". Use HOST:CONTAINER, e.g. -p 8080:80`,
          );
        ports.push({ host: Number(m[1]), container: Number(m[2]) });
      } else {
        return fail(
          "run",
          `unknown flag: ${a}\nSee 'docker run --help' (or type "help").`,
        );
      }
    }
    const ref = args[i];
    if (!ref)
      return fail(
        "run",
        `"docker run" requires at least 1 argument.\nUsage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]`,
      );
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
      out +=
        `Unable to find image '${repo}:${tag}' locally\n` +
        this.pull(`${repo}:${tag}`, ok, fail).output.replace(
          /^Using default tag: .*\n/,
          "",
        ) +
        "\n";
    }
    if (name && this.containers.some((c) => c.name === name)) {
      const other = this.containers.find((c) => c.name === name)!;
      return fail(
        "run",
        `${out}docker: Error response from daemon: Conflict. The container name "/${name}" is already in use by container "${other.id}". You have to remove (or rename) that container to be able to reuse that name.`,
      );
    }
    for (const p of ports) {
      if (
        this.containers.some(
          (c) =>
            c.status === "running" && c.ports.some((q) => q.host === p.host),
        )
      ) {
        return fail(
          "run",
          `${out}docker: Error response from daemon: driver failed programming external connectivity on endpoint: Bind for 0.0.0.0:${p.host} failed: port is already allocated.`,
        );
      }
    }
    const now = this.now();
    const c: Container = {
      id: hex(64),
      name:
        name ||
        `${ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]}_${NOUNS[Math.floor(Math.random() * NOUNS.length)]}`,
      image: tag === "latest" ? repo : `${repo}:${tag}`,
      command: cmdArgs.length
        ? `"${cmdArgs.join(" ").slice(0, 19)}${cmdArgs.join(" ").length > 19 ? "…" : ""}"`
        : known.command,
      createdAt: now,
      startedAt: now,
      status: "running",
      ports,
      env,
      logs: [],
      autoRemove,
    };

    // Short-lived images: run, print, exit.
    if (
      repo === "hello-world" ||
      ((repo === "alpine" || repo === "ubuntu") && (cmdArgs.length || !detach))
    ) {
      const printed =
        repo === "hello-world"
          ? '\nHello from Docker!\nThis message shows that your installation appears to be working correctly.\n\nTo generate this message, Docker:\n 1. pulled the "hello-world" image from Docker Hub,\n 2. created a new container from that image,\n 3. ran the program inside it, which printed this message,\n 4. and streamed the output to your terminal.\n'
          : cmdArgs[0] === "echo"
            ? cmdArgs.slice(1).join(" ")
            : cmdArgs.length
              ? this.shellOutput(cmdArgs, c)
              : "(An interactive shell would open here. In this lab, add a command instead, e.g. docker run alpine echo hi)";
      c.status = "exited";
      c.exitCode = 0;
      c.exitedAt = now;
      c.logs.push(printed);
      if (!autoRemove) this.containers.push(c);
      return ok("run", out + (detach ? c.id : printed), { target: c.name });
    }

    if (repo === "nginx") {
      c.logs.push(
        "/docker-entrypoint.sh: Configuration complete; ready for start up",
        `${new Date(now).toISOString().slice(0, 19).replace("T", " ")} [notice] 1#1: nginx/1.27.2`,
        `${new Date(now).toISOString().slice(0, 19).replace("T", " ")} [notice] 1#1: start worker processes`,
      );
    } else if (repo === "httpd") {
      c.logs.push(
        `AH00558: httpd: Could not reliably determine the server's fully qualified domain name`,
        "[mpm_event:notice] AH00489: Apache/2.4.62 (Unix) configured -- resuming normal operations",
      );
    } else if (repo === "redis") {
      c.logs.push(
        "1:C * Redis version=7.4.1, bits=64, commit=00000000, modified=0, pid=1, just started",
        "1:M * Ready to accept connections tcp",
      );
    }
    this.containers.push(c);
    if (detach) return ok("run", out + c.id, { target: c.name });
    return ok(
      "run",
      out +
        c.logs.join("\n") +
        "\n\n(The container is running in the foreground. In a real terminal you'd press Ctrl+C to stop it.\n In this lab it keeps running. Tip: add -d to run it in the background.)",
      { target: c.name },
    );
  }

  private shellOutput(cmd: string[], c: Container): string {
    const [p, ...a] = cmd;
    if (p === "echo") return a.join(" ");
    if (p === "hostname") return c.id.slice(0, 12);
    if (p === "whoami") return "root";
    if (p === "pwd") return "/";
    if (p === "ls")
      return "bin\ndev\netc\nhome\nlib\nmedia\nmnt\nopt\nproc\nroot\nrun\nsbin\nsrv\nsys\ntmp\nusr\nvar";
    if (p === "env")
      return [
        "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
        `HOSTNAME=${c.id.slice(0, 12)}`,
        ...c.env,
      ].join("\n");
    if (p === "cat" && a[0] === "/etc/os-release")
      return splitImage(c.image).repo === "ubuntu"
        ? 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"'
        : 'NAME="Alpine Linux"\nID=alpine\nVERSION_ID=3.20.3\nPRETTY_NAME="Alpine Linux v3.20"';
    if (
      p === "cat" &&
      a[0]?.endsWith("index.html") &&
      splitImage(c.image).repo === "nginx"
    )
      return NGINX_PAGE;
    if (p === "nginx" && a[0] === "-v") return "nginx version: nginx/1.27.2";
    if (p === "redis-cli" && a[0]?.toLowerCase() === "ping") return "PONG";
    if (p === "sh" || p === "bash")
      return "(Interactive shells aren't available in this lab. Run one command at a time, e.g. docker exec web ls)";
    return `${p}: command not found (in this lab)`;
  }

  private execIn(
    args: string[],
    ok: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
    fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
  ): SimResult {
    const rest = args.filter((a) => !["-it", "-ti", "-i", "-t"].includes(a));
    const [name, ...cmd] = rest;
    if (!name || cmd.length === 0)
      return fail(
        "exec",
        `"docker exec" requires at least 2 arguments.\nUsage:  docker exec CONTAINER COMMAND [ARG...]`,
      );
    const c = this.container(name);
    if (!c)
      return fail(
        "exec",
        `Error response from daemon: No such container: ${name}`,
      );
    if (c.status !== "running")
      return fail(
        "exec",
        `Error response from daemon: container ${c.id} is not running`,
        { target: c.name },
      );
    return ok("exec", this.shellOutput(cmd, c), { target: c.name });
  }

  private lifecycle(
    action: string,
    names: string[],
    ok: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
    fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
  ): SimResult {
    if (!names.length)
      return fail(action, `"docker ${action}" requires at least 1 argument.`);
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
        if (c.status === "running") {
          c.status = "exited";
          c.exitCode = action === "kill" ? 137 : 0;
          c.exitedAt = now;
          if (splitImage(c.image).repo === "nginx")
            c.logs.push(
              "[notice] 1#1: signal 3 (SIGQUIT) received, shutting down",
              "[notice] 1#1: exit",
            );
          if (c.autoRemove)
            this.containers = this.containers.filter((x) => x !== c);
        }
      } else {
        c.status = "running";
        c.startedAt = now;
        c.exitCode = undefined;
      }
      out.push(n);
    }
    return {
      output: out.join("\n"),
      event: { kind: action, ok: allOk, target },
    };
  }

  private remove(
    args: string[],
    ok: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
    fail: (k: string, o: string, e?: Partial<SimEvent>) => SimResult,
  ): SimResult {
    const force = args.includes("-f") || args.includes("--force");
    const names = args.filter((a) => !a.startsWith("-"));
    if (!names.length)
      return fail(
        "rm",
        `"docker rm" requires at least 1 argument.\nUsage:  docker rm [OPTIONS] CONTAINER [CONTAINER...]`,
      );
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
      if (c.status === "running" && !force) {
        out.push(
          `Error response from daemon: cannot remove container "/${c.name}": container is running: stop the container before removing or force remove`,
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
