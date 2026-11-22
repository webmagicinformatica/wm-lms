import type { DockerSim } from "@/lib/sim/docker-sim";
import type { DockerLabDef } from "@/lib/sim/types";

const status = (sim: DockerSim, name: string) => {
  const c = sim.container(name);
  return c ? sim.state(c) : null;
};

/** Warm-up for Docker: Zero to Pro › Containers in practice: the lifecycle
 * (create, start, stop, kill, rm, exit codes) and the five commands that
 * look inside a container (logs, exec, inspect, top, stats). Same images
 * and names as the course's lessons dk1.1–dk1.4. */
export const dockerLifecycleInspect: DockerLabDef = {
  kind: "docker",
  slug: "docker-lifecycle-inspect",
  title: "Warm-up: The container lifecycle, inside and out",
  summary:
    "Create, start, stop, kill and remove containers, read their exit codes, then look inside a running one with logs, exec, inspect, top and stats.",
  minutes: 15,
  level: "Beginner",
  doneTitle: "🎉 You've taken containers through their whole life!",
  doneBody:
    "create → start → stop / kill → start again → rm, with exit codes 0, 137, 1 and 125 along the way. Then logs (what it said), exec (look around inside), inspect (how it was set up and how it ended), top and stats (what it's using). Then try it for real in this section's guided lab, in your codespace.",
  steps: [
    {
      title: "Create, don't start",
      instructions:
        "`docker run` is really two steps: **create** + **start**. Do just the first: create a container named `cart` from `redis:8.8.4-alpine`, then list **all** containers.",
      hint: "docker create --name cart redis:8.8.4-alpine && docker ps -a",
      check: (sim) => status(sim, "cart")?.status === "created",
      explain: "STATUS says Created: the container exists (name, settings, an empty writable layer), but nothing runs in it yet.",
    },
    {
      title: "Start it",
      instructions: "Start `cart` and check that it's running.",
      hint: "docker start cart && docker ps",
      check: (sim) => status(sim, "cart")?.status === "running",
      explain: "Up: Redis is now the container's main process (PID 1). The container lives exactly as long as that process.",
    },
    {
      title: "Stop it gracefully",
      instructions: "Stop `cart`, then list all containers. What exit code does it show?",
      hint: "docker stop cart && docker ps -a",
      check: (sim) => status(sim, "cart")?.status === "exited" && status(sim, "cart")?.exitCode === 0,
      explain: "`docker stop` sends SIGTERM (\"please finish up\"); Redis saved and exited cleanly: Exited (0). The container still exists, only `ps -a` shows it.",
    },
    {
      title: "Start again, then kill",
      instructions:
        "Start the **same** container again (it keeps its ID and files), then `kill` it instead of stopping it.",
      hint: "docker start cart && docker kill cart",
      check: (sim) => status(sim, "cart")?.status === "exited" && status(sim, "cart")?.exitCode === 137,
      explain: "kill sends SIGKILL at once, with no chance to finish up. Exit code 137 = 128 + 9 (signal 9 is SIGKILL).",
    },
    {
      title: "Read the exit code",
      instructions: "Ask `inspect` for just the state and the exit code with a `--format` template.",
      hint: "docker inspect cart --format '{{.State.Status}} {{.State.ExitCode}}'",
      check: (_sim, e) => e.kind === "inspect" && e.ok && e.target === "cart" && !!e.flags?.includes("--format"),
      explain: "exited 137. inspect reads Docker's stored record of the container: how it was set up and how it ended.",
    },
    {
      title: "An app that fails",
      instructions:
        "Run PostgreSQL named `db` from `postgres:17.12-alpine` in the foreground, **without** a password, and read what it says.",
      hint: "docker run --name db postgres:17.12-alpine",
      check: (sim) => status(sim, "db")?.status === "exited" && status(sim, "db")?.exitCode === 1,
      explain: "The app itself refused to start and exited with 1: small numbers are the program's own errors.",
    },
    {
      title: "Logs outlive the process",
      instructions: "`db` has stopped, but its output is still kept. Read its logs.",
      hint: "docker logs db",
      check: (_sim, e) => e.kind === "logs" && e.ok && e.target === "db",
      explain: "Logs survive a stop; they're only deleted with the container. (`docker exec` would fail here: the container isn't running.)",
    },
    {
      title: "Exit code 125",
      instructions:
        "Try to run `db` again, this time with `-e POSTGRES_PASSWORD=shopkart`, and print the exit code with `echo $?`.",
      hint: "docker run -d --name db -e POSTGRES_PASSWORD=shopkart postgres:17.12-alpine; echo $?",
      check: (_sim, e) => e.kind === "run" && !e.ok && e.exitCode === 125,
      explain: "125 means Docker itself failed, before your app ran: the name `db` still belongs to the stopped container. `docker run` always makes a new container.",
    },
    {
      title: "Remove, then run it right",
      instructions: "Remove the old `db`, then run it again in the background with the password.",
      hint: "docker rm db && docker run -d --name db -e POSTGRES_PASSWORD=shopkart postgres:17.12-alpine",
      check: (sim) => status(sim, "db")?.status === "running",
      explain: "Up. With a password PostgreSQL initialises its data and keeps running.",
    },
    {
      title: "Up, but is it working?",
      instructions:
        "Start nginx as `web` on port 8080 (`-p 8080:80`, image `nginx:1.30.7-alpine`), then ask it for the new offers page, `/offers.html`.",
      hint: "docker run -d --name web -p 8080:80 nginx:1.30.7-alpine && curl -s localhost:8080/offers.html",
      check: (sim, e) => e.kind === "curl" && e.port === 8080 && e.status === 404 && status(sim, "web")?.status === "running",
      explain: "404 Not Found. `docker ps` would say Up: alive isn't the same as working. Time to look inside.",
    },
    {
      title: "logs: what it said",
      instructions:
        "Show only the last 2 lines of `web`'s logs with `--tail`. (Add `-f` to keep following new lines; in a real terminal Ctrl+C stops following.)",
      hint: "docker logs --tail 2 web",
      check: (_sim, e) => e.kind === "logs" && e.ok && e.target === "web" && !!e.flags?.includes("--tail"),
      explain: "nginx's error log says it: open() \"/usr/share/nginx/html/offers.html\" failed (No such file or directory), then the 404 in the access log.",
    },
    {
      title: "exec: look around inside",
      instructions: "List the files nginx serves, in `/usr/share/nginx/html` inside `web`.",
      hint: "docker exec web ls /usr/share/nginx/html",
      check: (_sim, e) => e.kind === "exec" && e.ok && e.target === "web" && e.inner?.cmd === "ls",
      explain: "Only 50x.html and index.html: the file never got into the container. (The real fix is to build it into the image: the Dockerfile module.)",
    },
    {
      title: "top and stats: what it's using",
      instructions: "Show `web`'s processes with `top`, then one snapshot of its CPU and memory with `stats --no-stream`.",
      hint: "docker top web && docker stats --no-stream web",
      check: (_sim, e) => e.kind === "stats" && e.ok && e.target === "web",
      explain: "top: the nginx master and its workers. stats: MEM USAGE / LIMIT, and with no limit set, LIMIT is the whole machine.",
    },
    {
      title: "Clean up",
      instructions:
        "Try `docker rm web` first: a running container can't be removed. Then remove `web`, `db` and `cart` with `-f`.",
      hint: "docker rm web; docker rm -f web db cart",
      check: (sim) => !sim.container("web") && !sim.container("db") && !sim.container("cart"),
      explain: "rm refuses a running container (\"stop the container before removing or force remove\"); -f stops it first. All gone.",
    },
  ],
};
