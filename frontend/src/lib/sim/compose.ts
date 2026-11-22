/**
 * A minimal Docker Compose (v2, `docker compose ...`) for the practice
 * labs. It reads one fixed project (the lab's compose.yaml, given as data)
 * and drives the simulator the way Compose drives Docker: a
 * `<project>_default` network where every service name is a DNS name,
 * named volumes `<project>_<volume>`, containers `<project>-<service>-<n>`
 * started in dependency order (waiting for healthy dependencies), and the
 * same progress lines Compose 2.40 prints.
 */

import type { Container, DockerSim, Mount, PortMap, SimEvent, SimResult } from "@/lib/sim/docker-sim";
import { ago, resolvePath, table } from "@/lib/sim/docker-sim";
import { renderTemplate } from "@/lib/sim/go-template";

export type ComposeService = {
  image: string;
  command?: string[];
  ports?: string[];
  environment?: Record<string, string>;
  /** "db-data:/var/lib/postgresql/data", "./app/web:/usr/share/nginx/html:ro" */
  volumes?: string[];
  dependsOn?: Record<string, "service_started" | "service_healthy">;
  healthcheck?: boolean;
  restart?: "no" | "always" | "unless-stopped" | "on-failure";
};

export type ComposeProject = {
  name: string;
  /** File name in the lab's working folder, e.g. "compose.yaml". */
  file: string;
  /** Services in the order they're written in the file. */
  services: Record<string, ComposeService>;
  volumes: string[];
};

const PROJECT = "com.docker.compose.project";
const SERVICE = "com.docker.compose.service";
const NUMBER = "com.docker.compose.container-number";

type Ev = Partial<SimEvent>;

function result(kind: string, ok: boolean, output: string, extra: Ev = {}): SimResult {
  return { output, event: { kind: `compose-${kind}`, ok, exitCode: ok ? 0 : 1, ...extra } };
}

/** Services grouped by start order: dependencies first. */
function levels(project: ComposeProject, only?: string[]): string[][] {
  const want = new Set<string>();
  const add = (s: string) => {
    if (want.has(s) || !project.services[s]) return;
    want.add(s);
    for (const d of Object.keys(project.services[s].dependsOn ?? {})) add(d);
  };
  for (const s of only?.length ? only : Object.keys(project.services)) add(s);
  const depth = new Map<string, number>();
  const level = (s: string): number => {
    if (depth.has(s)) return depth.get(s)!;
    const deps = Object.keys(project.services[s].dependsOn ?? {});
    const d = deps.length ? Math.max(...deps.map(level)) + 1 : 0;
    depth.set(s, d);
    return d;
  };
  const out: string[][] = [];
  for (const s of Object.keys(project.services)) {
    if (!want.has(s)) continue;
    const d = level(s);
    (out[d] ??= []).push(s);
  }
  return out.filter(Boolean);
}

export function composeCommand(sim: DockerSim, args: string[]): SimResult {
  // Global options before the subcommand.
  let file: string | null = null;
  let projectName: string | null = null;
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === "-f" || a === "--file") file = args[++i] ?? "";
    else if (a.startsWith("--file=")) file = a.slice(7);
    else if (a === "-p" || a === "--project-name") projectName = args[++i] ?? "";
    else if (a === "--profile" || a === "--env-file" || a === "--project-directory") i++;
    else if (a === "--ansi" || a === "--progress") i++;
    else break;
  }
  const [sub, ...rest] = args.slice(i);
  if (sub === "version" || args.includes("--version")) return result("version", true, "Docker Compose version v2.40.3");
  if (!sub || sub === "help" || sub === "--help") {
    return result(
      "help",
      true,
      "Usage:  docker compose [OPTIONS] COMMAND\n\nCommands in this lab:\n  up [-d] [--wait] [--scale SERVICE=N]   Create and start the services\n  ps [-a]                                List the project's containers\n  logs [SERVICE] [--tail N] [-f]         Show the services' output\n  exec SERVICE COMMAND                   Run a command in a running service\n  stop | start | restart [SERVICE]       Stop, start or restart services\n  down [-v]                              Remove containers and network (and volumes with -v)\n  config [--services]                    Show the file Compose reads\n  ls                                     List running projects",
    );
  }

  const project = sim.compose;
  const want = file ? resolvePath(file, sim.cwd) : null;
  const expected = project ? sim.composePath! : null;
  const dir = expected ? expected.slice(0, expected.lastIndexOf("/")) || "/" : null;
  if (!project || (want ? want !== expected : sim.cwd !== dir)) {
    if (sub === "ls") return result("ls", true, table(["NAME", "STATUS", "CONFIG FILES"], []));
    if (want && !(want in sim.host)) {
      return result(sub, false, `open ${want}: no such file or directory`);
    }
    return result(sub, false, "no configuration file provided: not found");
  }
  const name = projectName || project.name;

  const containersOf = (svc?: string, all = true) =>
    sim.containers
      .filter((c) => c.labels[PROJECT] === name && (!svc || c.labels[SERVICE] === svc) && (all || sim.running(c)))
      .sort((a, b) => Number(a.labels[NUMBER]) - Number(b.labels[NUMBER]));
  const netName = `${name}_default`;
  const volName = (v: string) => `${name}_${v}`;
  const unknown = (svcs: string[]) => svcs.find((s) => !project.services[s]);
  const flagSet = (r: string[]) => r.filter((a) => a.startsWith("-"));
  const positional = (r: string[], valueFlags: string[] = []) => r.filter((a, j) => !a.startsWith("-") && !valueFlags.includes(r[j - 1]));
  const line = (kind: string, id: string, what: string) => ` ${kind} ${id}  ${what}`;

  function specFor(svc: string, n: number) {
    const s = project!.services[svc];
    const ports: PortMap[] = (s.ports ?? []).map((p) => {
      const parts = p.split(":").map(Number);
      return parts.length === 3 ? { host: parts[1], container: parts[2] } : { host: parts[0], container: parts[1] };
    });
    const mounts: Mount[] = (s.volumes ?? []).map((v) => {
      const [src, target, mode = ""] = v.split(":");
      const ro = mode === "ro";
      if (src.startsWith(".") || src.startsWith("/")) return { type: "bind", source: resolvePath(src, sim.cwd), target, ro };
      return { type: "volume", source: volName(src), target, ro };
    });
    return {
      name: `${name}-${svc}-${n}`,
      ref: s.image,
      cmd: s.command ?? [],
      env: Object.entries(s.environment ?? {}).map(([k, v]) => `${k}=${v}`),
      ports,
      mounts,
      network: netName,
      aliases: [svc, `${name}-${svc}-${n}`],
      restart: { name: s.restart ?? "no", max: 0 } as Container["restart"],
      labels: { [PROJECT]: name, [SERVICE]: svc, [NUMBER]: String(n), "com.docker.compose.oneoff": "False" },
      healthcheck: !!s.healthcheck,
    };
  }

  /** Waits for `svc`'s dependencies: prints Waiting/Healthy. Returns an error or null. */
  function waitFor(deps: string[], out: string[], waited: Set<string>): string | null {
    const toWait = deps.flatMap((d) => containersOf(d)).filter((c) => !waited.has(c.name));
    for (const c of toWait) out.push(line("Container", c.name, "Waiting"));
    for (const c of toWait) {
      waited.add(c.name);
      const svc = project!.services[c.labels[SERVICE]];
      if (!sim.running(c)) return `dependency failed to start: container ${c.name} exited (${sim.state(c).exitCode})`;
      if (svc.healthcheck) {
        c.healthyFrom = Math.min(c.healthyFrom, sim.now());
        if (sim.health(c) !== "healthy") return `dependency failed to start: container ${c.name} is unhealthy`;
        out.push(line("Container", c.name, "Healthy"));
      }
    }
    return null;
  }

  switch (sub) {
    case "config": {
      if (rest.includes("--services")) return result("config", true, levels(project).flat().join("\n"));
      if (rest.includes("--volumes")) return result("config", true, project.volumes.join("\n"));
      return result("config", true, sim.host[expected!] ?? "", { target: project.file });
    }
    case "ls": {
      const running = containersOf(undefined, false).length;
      const total = containersOf().length;
      if (!total && !rest.includes("-a")) return result("ls", true, table(["NAME", "STATUS", "CONFIG FILES"], []));
      return result("ls", true, table(["NAME", "STATUS", "CONFIG FILES"], [[name, running ? `running(${running})` : `exited(${total})`, expected!]]));
    }
    case "up": {
      const flags = flagSet(rest);
      const scale: Record<string, number> = {};
      for (let j = 0; j < rest.length; j++) {
        const v = rest[j] === "--scale" ? rest[++j] : rest[j].startsWith("--scale=") ? rest[j].slice(8) : null;
        if (v === null) continue;
        const [s, n] = v.split("=");
        if (!project.services[s]) return result("up", false, `no such service: ${s}`);
        scale[s] = Math.max(0, Number(n) || 0);
      }
      const only = positional(rest, ["--scale", "--timeout", "-t", "--wait-timeout"]);
      const bad = unknown(only);
      if (bad) return result("up", false, `no such service: ${bad}`);
      const detach = flags.some((f) => f === "-d" || f === "--detach" || f === "--wait");
      const wait = flags.includes("--wait");
      const out: string[] = [];
      if (flags.includes("--build")) out.push(" (The ShopKart images are already built in this lab, so there's nothing to build.)");
      const plan = levels(project, only);
      const svcs = plan.flat();
      // Images
      for (const s of svcs) {
        const img = sim.ensureImage(project.services[s].image);
        if (img.error) return result("up", false, `${out.join("\n")}\n ${s} Error pull access denied for ${project.services[s].image}`);
        if (img.out) out.unshift(` ${s} Pulling`, ` ${s} Pulled`);
      }
      if (!sim.network(netName)) {
        out.push(line("Network", netName, "Creating"), line("Network", netName, "Created"));
        sim.createNetwork(netName, { [PROJECT]: name, "com.docker.compose.network": "default" });
      }
      for (const v of project.volumes) {
        if (!sim.volume(volName(v))) {
          out.push(line("Volume", volName(v), "Creating"), line("Volume", volName(v), "Created"));
          sim.createVolume(volName(v), { [PROJECT]: name, "com.docker.compose.volume": v });
        }
      }
      // Ports another (non-project) container already holds.
      for (const s of svcs) {
        for (const p of specFor(s, 1).ports) {
          const holder = sim.containers.find((c) => c.labels[PROJECT] !== name && sim.running(c) && c.ports.some((q) => q.host === p.host));
          if (holder) {
            return result(
              "up",
              false,
              `${out.join("\n")}\nError response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint ${name}-${s}-1: Bind for 0.0.0.0:${p.host} failed: port is already allocated`,
            );
          }
        }
      }
      // Create (and remove extra replicas), level by level.
      const toStart: Container[] = [];
      for (const level of plan) {
        for (const s of level) {
          const n = scale[s] ?? 1;
          const have = containersOf(s);
          for (const c of have) {
            const num = Number(c.labels[NUMBER]);
            if (num > n) {
              out.push(line("Container", c.name, "Stopping"), line("Container", c.name, "Stopped"), line("Container", c.name, "Removing"), line("Container", c.name, "Removed"));
              sim.stopContainer(c);
              sim.removeContainer(c, true);
            } else if (sim.running(c)) out.push(line("Container", c.name, "Running"));
            else toStart.push(c);
          }
          for (let k = 1; k <= n; k++) {
            if (have.some((c) => Number(c.labels[NUMBER]) === k)) continue;
            const spec = specFor(s, k);
            if (k > 1 && spec.ports.length) {
              out.push(line("Container", spec.name, "Creating"), line("Container", spec.name, "Created"));
              const made = sim.createContainer(spec);
              if ("c" in made) toStart.push(made.c);
              continue;
            }
            out.push(line("Container", spec.name, "Creating"));
            const made = sim.createContainer(spec);
            if ("error" in made) return result("up", false, out.join("\n") + "\n" + made.error);
            out.push(line("Container", spec.name, "Created"));
            toStart.push(made.c);
          }
        }
      }
      // Start, level by level, waiting for healthy dependencies.
      const waited = new Set<string>();
      for (const level of plan) {
        const starting = toStart.filter((c) => level.includes(c.labels[SERVICE]));
        if (!starting.length) continue;
        const deps = [...new Set(level.flatMap((s) => Object.entries(project.services[s].dependsOn ?? {}).filter(([, cond]) => cond === "service_healthy").map(([d]) => d)))];
        const err = waitFor(deps, out, waited);
        if (err) return result("up", false, `${out.join("\n")}\n${err}`);
        for (const c of starting) {
          out.push(line("Container", c.name, "Starting"));
          const clash = c.ports.find((p) => sim.containers.some((o) => o !== c && sim.running(o) && o.ports.some((q) => q.host === p.host)));
          if (clash) {
            return result(
              "up",
              false,
              `${out.join("\n")}\nError response from daemon: failed to set up container networking: driver failed programming external connectivity on endpoint ${c.name}: Bind for 0.0.0.0:${clash.host} failed: port is already allocated`,
            );
          }
          sim.startContainer(c);
          out.push(line("Container", c.name, "Started"));
        }
      }
      if (wait) {
        const all = svcs.flatMap((s) => containersOf(s));
        for (const c of all) out.push(line("Container", c.name, "Waiting"));
        for (const c of all) {
          if (!sim.running(c)) return result("up", false, `${out.join("\n")}\ncontainer ${c.name} exited (${sim.state(c).exitCode})`);
          if (project.services[c.labels[SERVICE]].healthcheck) {
            c.healthyFrom = Math.min(c.healthyFrom, sim.now());
            if (sim.health(c) !== "healthy") return result("up", false, `${out.join("\n")}\ncontainer ${c.name} is unhealthy`);
          }
          out.push(line("Container", c.name, "Healthy"));
        }
      } else if (toStart.length) {
        // Docker Compose waits for healthy dependencies anyway; let the rest settle too.
      }
      const note = detach
        ? ""
        : "\n(Without -d, Compose stays attached and streams every service's logs until you press Ctrl+C, which stops them.\n In this lab the services keep running in the background, as with -d.)";
      return result("up", true, out.join("\n") + note, { flags: [...flags, ...Object.keys(scale).map((s) => `--scale=${s}`)] });
    }
    case "ps": {
      const all = rest.includes("-a") || rest.includes("--all");
      const quiet = rest.includes("-q") || rest.includes("--quiet");
      const fi = rest.indexOf("--format");
      const format = fi !== -1 ? (rest[fi + 1] ?? "") : (rest.find((a) => a.startsWith("--format="))?.slice(9) ?? null);
      const only = positional(rest, ["--format", "--filter", "--status"]);
      const bad = unknown(only);
      if (bad) return result("ps", false, `no such service: ${bad}`);
      const list = containersOf(undefined, false)
        .concat(all ? containersOf().filter((c) => !sim.running(c)) : [])
        .filter((c) => !only.length || only.includes(c.labels[SERVICE]))
        .sort((a, b) => a.name.localeCompare(b.name));
      const target = only[0];
      if (quiet) return result("ps", true, list.map((c) => c.id).join("\n"), { target, all });
      if (format !== null) {
        const isTable = /^table\s+/.test(format);
        const fmt = format.replace(/^table\s+/, "");
        let rows: string[];
        try {
          rows = list.map((c) => renderTemplate(fmt, sim.psRow(c)));
        } catch (e) {
          return result("ps", false, (e as Error).message);
        }
        if (!isTable) return result("ps", true, rows.join("\n"), { target, all });
        const header = fmt
          .replace(/\\t/g, "\t")
          .replace(/\{\{\s*\.(\w+)\s*\}\}/g, (_m, k: string) => (k === "RunningFor" ? "CREATED" : k.replace(/([a-z])([A-Z])/g, "$1 $2").toUpperCase()));
        return result("ps", true, table(header.split("\t"), rows.map((r) => r.split("\t"))), { target, all });
      }
      return result(
        "ps",
        true,
        table(
          ["NAME", "IMAGE", "COMMAND", "SERVICE", "CREATED", "STATUS", "PORTS"],
          list.map((c) => [c.name, c.image, c.command, c.labels[SERVICE], `${ago(sim.now() - c.createdAt)} ago`, sim.statusText(c), sim.portsText(c)]),
        ),
        { target, all },
      );
    }
    case "logs": {
      let tail: number | null = null;
      const names: string[] = [];
      for (let j = 0; j < rest.length; j++) {
        if (rest[j] === "--tail" || rest[j] === "-n") tail = rest[++j] === "all" ? null : Number(rest[j]);
        else if (rest[j].startsWith("--tail=")) tail = rest[j].slice(7) === "all" ? null : Number(rest[j].slice(7));
        else if (!rest[j].startsWith("-")) names.push(rest[j]);
      }
      const bad = unknown(names);
      if (bad) return result("logs", false, `no such service: ${bad}`);
      const order = levels(project).flat();
      const list = (names.length ? names : order).flatMap((s) => containersOf(s));
      const noPrefix = rest.includes("--no-log-prefix");
      const labelOf = (c: Container) => `${c.labels[SERVICE]}-${c.labels[NUMBER]}`;
      const width = Math.max(0, ...list.map((c) => labelOf(c).length));
      const lines = list.flatMap((c) => {
        const logs = sim.state(c).logs;
        const shown = tail === null ? logs : tail === 0 ? [] : logs.slice(-tail);
        return shown.map((l) => (noPrefix ? l : `${labelOf(c).padEnd(width)}  | ${l}`));
      });
      const follow = rest.some((a) => a === "-f" || a === "--follow");
      const note = follow ? "\n(Following stops here in this lab: in a real terminal new lines keep appearing until you press Ctrl+C.)" : "";
      return result("logs", true, lines.join("\n") + note, { target: names[0], flags: [...(tail !== null ? ["--tail"] : []), ...(follow ? ["-f"] : [])] });
    }
    case "exec": {
      const args2: string[] = [];
      let index = 1;
      for (let j = 0; j < rest.length; j++) {
        const a = rest[j];
        if (args2.length === 0 && ["-T", "-it", "-i", "-t", "-d", "--detach", "--no-TTY"].includes(a)) continue;
        if (args2.length === 0 && (a === "--index" || a === "-u" || a === "--user" || a === "-w" || a === "-e")) {
          if (a === "--index") index = Number(rest[j + 1]) || 1;
          j++;
          continue;
        }
        if (args2.length === 0 && a.startsWith("--index=")) {
          index = Number(a.slice(8)) || 1;
          continue;
        }
        args2.push(a);
      }
      const [svc, ...cmd] = args2;
      if (!svc || !cmd.length) return result("exec", false, `"docker compose exec" requires at least 2 arguments.\nUsage:  docker compose exec [OPTIONS] SERVICE COMMAND [ARGS...]`);
      if (!project.services[svc]) return result("exec", false, `service "${svc}" is not running`, { target: svc });
      const c = containersOf(svc).find((x) => Number(x.labels[NUMBER]) === index);
      if (!c || !sim.running(c)) return result("exec", false, `service "${svc}" is not running`, { target: svc });
      const r = sim.shellIn(c, cmd);
      const isScript = ["sh", "bash"].includes(cmd[0]) && cmd[1] === "-c";
      return {
        output: r.out,
        event: {
          kind: "compose-exec",
          ok: r.code === 0,
          exitCode: r.code,
          target: svc,
          inner: { cmd: isScript ? (cmd[2] ?? "").trim().split(/\s+/)[0] : cmd[0], args: isScript ? [cmd[2] ?? ""] : cmd.slice(1), ok: r.code === 0, out: r.out },
        },
      };
    }
    case "stop":
    case "start":
    case "restart": {
      const only = positional(rest, ["-t", "--timeout"]);
      const bad = unknown(only);
      if (bad) return result(sub, false, `no such service: ${bad}`);
      const plan = levels(project, only).filter(Boolean);
      const order = (sub === "stop" ? [...plan].reverse() : plan).map((l) => l.filter((s) => !only.length || only.includes(s)));
      const out: string[] = [];
      for (const level of order) {
        const cs = level.flatMap((s) => containersOf(s));
        if (sub === "stop") {
          for (const c of cs) out.push(line("Container", c.name, "Stopping"));
          for (const c of cs) {
            sim.stopContainer(c);
            out.push(line("Container", c.name, "Stopped"));
          }
        } else if (sub === "start") {
          for (const c of cs.filter((x) => !sim.running(x))) {
            out.push(line("Container", c.name, "Starting"));
            sim.startContainer(c);
            out.push(line("Container", c.name, "Started"));
          }
        } else {
          for (const c of cs) {
            out.push(line("Container", c.name, "Restarting"));
            sim.stopContainer(c);
            sim.startContainer(c);
            out.push(line("Container", c.name, "Started"));
          }
        }
      }
      if (sub !== "stop" && !containersOf().length) return result(sub, false, "service \"" + (only[0] ?? Object.keys(project.services)[0]) + "\" has no container to start");
      return result(sub, true, out.join("\n"), { target: only[0] });
    }
    case "down": {
      const vols = rest.includes("-v") || rest.includes("--volumes");
      const out: string[] = [];
      for (const level of [...levels(project)].reverse()) {
        for (const c of level.flatMap((s) => containersOf(s))) {
          out.push(line("Container", c.name, "Stopping"), line("Container", c.name, "Stopped"), line("Container", c.name, "Removing"));
          sim.stopContainer(c);
          sim.removeContainer(c, vols);
          out.push(line("Container", c.name, "Removed"));
        }
      }
      if (vols) {
        for (const v of project.volumes) {
          const vol = sim.volume(volName(v));
          if (!vol) continue;
          out.push(line("Volume", volName(v), "Removing"));
          sim.volumes = sim.volumes.filter((x) => x !== vol);
          out.push(line("Volume", volName(v), "Removed"));
        }
      }
      const net = sim.network(netName);
      if (net && net.name === netName) {
        out.push(line("Network", netName, "Removing"));
        sim.networks = sim.networks.filter((x) => x !== net);
        out.push(line("Network", netName, "Removed"));
      }
      return result("down", true, out.join("\n"), { flags: vols ? ["-v"] : [] });
    }
    case "run":
    case "watch":
    case "build":
    case "pull":
    case "push":
      return result(sub, false, `(docker compose ${sub} isn't part of this practice lab. You'll use it in the guided lab.)`);
    default:
      return result("unknown", false, `unknown docker command: "compose ${sub}"\nType "docker compose help" for the commands in this lab.`);
  }
}
