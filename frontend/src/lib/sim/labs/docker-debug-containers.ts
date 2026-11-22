import type { DockerSim } from "@/lib/sim/docker-sim";
import type { DockerLabDef } from "@/lib/sim/types";

const running = (sim: DockerSim, name: string) => {
  const c = sim.container(name);
  return !!c && sim.state(c).status === "running";
};

/** Warm-up for Docker: Zero to Pro › "Debug three broken containers"
 * (same containers, symptoms and fixes as labs/debug-containers). */
export const dockerDebugContainers: DockerLabDef = {
  kind: "docker",
  slug: "docker-debug-containers",
  title: "Warm-up: Debug three broken containers",
  summary:
    "Three ShopKart containers are already running, each broken a different way: a crash loop, a wrong port and an out-of-memory kill. Find each cause with ps, logs, inspect and exec, then fix it.",
  minutes: 15,
  level: "Beginner",
  intro: "Three broken ShopKart containers (sk-db, sk-web, sk-warmup) were just started for you. Start with: docker ps -a",
  setup: [
    "docker run -d --name sk-db --restart on-failure:5 -e POSTGRES_USER=shopkart -e POSTGRES_DB=shopkart postgres:17.12-alpine",
    "docker run -d --name sk-web -p 8081:8080 nginx:1.30.7-alpine",
    "docker run -d --name sk-warmup --memory 64m --memory-swap 64m python:3.12.16-alpine3.24 python -c \"print('Loading 150 MB of cart data...', flush=True); data = bytearray(150 * 1024 * 1024); print('Warm-up done')\"",
  ],
  doneTitle: "🎉 You debugged three broken containers!",
  doneBody:
    "A crash loop (read the logs), a wrong port (match -p to what the app listens on) and an out-of-memory kill (exit 137, OOMKilled=true). Now try the same in your codespace in the guided lab.",
  steps: [
    {
      title: "Survey the damage",
      instructions: "List **all** the containers, including stopped ones. Look at each one's STATUS.",
      hint: "docker ps -a --filter name=sk-",
      check: (_sim, e) => e.kind === "ps" && e.ok && !!e.all,
      explain: "sk-db is Restarting, sk-web says Up (but is it working?), and sk-warmup already Exited (137).",
    },
    {
      title: "Crash loop: read sk-db's logs",
      instructions: "`sk-db` keeps restarting. The reason is almost always in the logs. Read them.",
      hint: "docker logs sk-db",
      check: (_sim, e) => e.kind === "logs" && e.ok && e.target === "sk-db",
      explain: "The same error repeats once per restart: PostgreSQL won't start without a superuser password.",
    },
    {
      title: "Count the restarts",
      instructions: "Use `inspect` with a `--format` template to see the restart count, exit code and restart policy.",
      hint: "docker inspect sk-db --format 'restarts={{.RestartCount}} exit={{.State.ExitCode}} policy={{.HostConfig.RestartPolicy.Name}}'",
      check: (_sim, e) => e.kind === "inspect" && e.ok && e.target === "sk-db",
      explain: "on-failure:5 restarts it up to 5 times, then gives up. Restarting never fixes a config error: it only hides it.",
    },
    {
      title: "Fix sk-db",
      instructions:
        "Remove `sk-db` and run it again with the same options **plus** `-e POSTGRES_PASSWORD=shopkart`.",
      hint: "docker rm -f sk-db && docker run -d --name sk-db --restart on-failure:5 -e POSTGRES_USER=shopkart -e POSTGRES_DB=shopkart -e POSTGRES_PASSWORD=shopkart postgres:17.12-alpine",
      check: (sim) => running(sim, "sk-db"),
      explain: "With a password, PostgreSQL starts and stays Up. `docker logs sk-db` now ends with \"ready to accept connections\".",
    },
    {
      title: "Wrong port: try the page",
      instructions: "`sk-web` says Up. Try to load its page on port 8081.",
      hint: "curl -sS localhost:8081",
      check: (_sim, e) => e.kind === "curl" && e.port === 8081 && !e.ok,
      explain: "Connection reset: something answers on 8081, but nothing inside the container is listening where the traffic goes.",
    },
    {
      title: "Look inside sk-web",
      instructions: "Ask the container which port nginx is really listening on.",
      hint: "docker exec sk-web netstat -tln",
      check: (_sim, e) => e.kind === "exec" && e.ok && e.target === "sk-web",
      explain: "nginx listens on port 80, but the container was started with -p 8081:8080. The right side must match the app.",
    },
    {
      title: "Fix sk-web",
      instructions: "Re-create `sk-web` with `-p 8081:80`, then load the page again to prove it.",
      hint: "docker rm -f sk-web && docker run -d --name sk-web -p 8081:80 nginx:1.30.7-alpine && curl -s localhost:8081 | head -n 4",
      check: (_sim, e) => e.kind === "curl" && e.ok && e.port === 8081,
      explain: "\"Welcome to nginx!\": -p <your port>:<the container's port> now points at the port nginx listens on.",
    },
    {
      title: "Out of memory: inspect sk-warmup",
      instructions: "`sk-warmup` died a second after it started. Check its exit code, whether it was OOM-killed, and its memory limit.",
      hint: "docker inspect sk-warmup --format 'exit={{.State.ExitCode}} OOMKilled={{.State.OOMKilled}} limit={{.HostConfig.Memory}}'",
      check: (_sim, e) => e.kind === "inspect" && e.ok && e.target === "sk-warmup",
      explain: "Exit 137 = 128 + 9 (SIGKILL), and OOMKilled=true: it needed ~150 MB but the limit was 64 MB (67108864 bytes).",
    },
    {
      title: "Fix sk-warmup",
      instructions:
        "Re-run it with a limit that fits the job: `--memory 256m --memory-swap 256m`. Then check its logs for \"Warm-up done\".",
      hint: "docker rm -f sk-warmup && docker run -d --name sk-warmup --memory 256m --memory-swap 256m python:3.12.16-alpine3.24 python -c \"print('Loading 150 MB of cart data...', flush=True); data = bytearray(150 * 1024 * 1024); print('Warm-up done')\" && docker logs sk-warmup",
      check: (sim, e) => {
        const c = sim.container("sk-warmup");
        return e.kind === "logs" && e.target === "sk-warmup" && !!c && sim.state(c).exitCode === 0;
      },
      explain: "With enough memory the job finishes and exits with 0. That's a success, even though it's no longer running.",
    },
    {
      title: "Clean up",
      instructions: "Remove all three containers in one go (`-f` stops them first, `-v` removes their anonymous volumes).",
      hint: "docker rm -fv sk-db sk-web sk-warmup",
      check: (sim) => !sim.container("sk-db") && !sim.container("sk-web") && !sim.container("sk-warmup"),
      explain: "All clean, ready for the next lab.",
    },
  ],
};
