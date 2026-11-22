import type { DockerSim, SimEvent } from "@/lib/sim/docker-sim";
import { SHOPKART_APP_FILES } from "@/lib/sim/labs/shopkart-files";
import type { DockerLabDef } from "@/lib/sim/types";

const onNetwork = (sim: DockerSim, name: string, net: string) => {
  const c = sim.container(name);
  return !!c && sim.running(c) && c.endpoints.some((e) => e.network === net);
};

const pinged = (e: SimEvent, ok: boolean) => e.inner?.cmd === "ping" && e.inner.ok === ok && (ok || e.inner.out.includes("bad address"));

/** Warm-up for Docker: Zero to Pro › Networking and storage: the default
 * bridge has no names, a user-defined network has DNS (lessons dk4.1–dk4.2,
 * repo labs/network-storage sections A–C). */
export const dockerNetworksByName: DockerLabDef = {
  kind: "docker",
  slug: "docker-networks-by-name",
  title: "Warm-up: Containers that find each other by name",
  summary:
    "See why containers on the default bridge can't find each other by name, create a network with built-in DNS, and connect ShopKart's API to PostgreSQL as `db`.",
  minutes: 15,
  level: "Beginner",
  cwd: "/home/learner/docker-shopkart",
  files: SHOPKART_APP_FILES,
  images: ["shopkart-api:1.1", "postgres:17.12-alpine", "python:3.12.16-alpine3.24"],
  intro:
    "You're in your copy of the course repo (docker-shopkart). The shopkart-api:1.1 image from the Dockerfile lab is already built: see docker images.",
  doneTitle: "🎉 Your containers talk by name!",
  doneBody:
    "The default bridge only knows IP addresses; a network you create has Docker's DNS (127.0.0.11), so the API reaches PostgreSQL as `db` in DATABASE_URL. Names work only inside the network (not from your machine), and `docker network connect` adds a running container to one. This section's guided lab does it for real in your codespace, and keeps the data in a volume.",
  steps: [
    {
      title: "The networks you start with",
      instructions: "List Docker's networks. Every container joins `bridge` unless you say otherwise.",
      hint: "docker network ls",
      check: (_sim, e) => e.kind === "network-ls" && e.ok,
      explain: "Three built-in networks: bridge (the default), host (share the machine's network) and none (no network at all).",
    },
    {
      title: "A database on the default bridge",
      instructions:
        "Run PostgreSQL named `lonely-db` in the background, with `-e POSTGRES_PASSWORD=shopkart` and the image `postgres:17.12-alpine`. No `--network`: it lands on `bridge`.",
      hint: "docker run -d --name lonely-db -e POSTGRES_PASSWORD=shopkart postgres:17.12-alpine",
      check: (sim) => onNetwork(sim, "lonely-db", "bridge"),
      explain: "It's up, with an address like 172.17.0.2 on the default bridge.",
    },
    {
      title: "Ping it by name",
      instructions:
        "From a throwaway container (`--rm`, image `python:3.12.16-alpine3.24`), ping `lonely-db` once with `ping -c 1`.",
      hint: "docker run --rm python:3.12.16-alpine3.24 ping -c 1 lonely-db",
      check: (_sim, e) => e.kind === "run" && pinged(e, false),
      explain: "ping: bad address 'lonely-db'. Containers on the default bridge only know each other's IP addresses, and IPs change.",
    },
    {
      title: "Remove it",
      instructions: "Remove `lonely-db` and its anonymous data volume in one go (`-f` stops it, `-v` removes the volume).",
      hint: "docker rm -fv lonely-db",
      check: (sim) => !sim.container("lonely-db"),
      explain: "Gone, with its volume. Now the right way.",
    },
    {
      title: "Create a network",
      instructions: "Create your own network called `shopkart`.",
      hint: "docker network create shopkart",
      check: (sim) => !!sim.networks.find((n) => n.name === "shopkart"),
      explain: "A user-defined bridge network, with its own subnet and Docker's built-in DNS. The long text is its ID.",
    },
    {
      title: "PostgreSQL on the network",
      instructions:
        "Run the database as `db` on `--network shopkart`, with user, password and database all `shopkart`, and the repo's seed file mounted read-only so it starts with ShopKart's products.",
      hint: 'docker run -d --name db --network shopkart -e POSTGRES_USER=shopkart -e POSTGRES_PASSWORD=shopkart -e POSTGRES_DB=shopkart -v "$PWD/app/api/seed.sql:/docker-entrypoint-initdb.d/seed.sql:ro" postgres:17.12-alpine',
      check: (sim) => onNetwork(sim, "db", "shopkart"),
      explain: "`db` is up on `shopkart`. The seed.sql bind mount runs once, on first start with an empty data folder: 8 products.",
    },
    {
      title: "Ping it by name, again",
      instructions: "Same ping as before, but this time join the throwaway container to `--network shopkart` and ping `db`.",
      hint: "docker run --rm --network shopkart python:3.12.16-alpine3.24 ping -c 1 db",
      check: (_sim, e) => e.kind === "run" && pinged(e, true),
      explain: "Docker's DNS (at 127.0.0.11 inside every container on the network) answered `db` with its current address.",
    },
    {
      title: "Who's on the network?",
      instructions: "Inspect `shopkart` and print just each container's name and address with a `--format` template.",
      hint: "docker network inspect shopkart --format '{{range .Containers}}{{.Name}} {{.IPv4Address}}{{println}}{{end}}'",
      check: (_sim, e) => e.kind === "network-inspect" && e.ok && e.target === "shopkart",
      explain: "Only `db`: the throwaway container was removed when ping finished (--rm).",
    },
    {
      title: "The API finds db by name",
      instructions:
        "Run the API as `api` on `shopkart`, publish port 8000, and give it `DATABASE_URL=postgresql://shopkart:shopkart@db:5432/shopkart` (note `@db`). Then call its health check from your machine.",
      hint: "docker run -d --name api --network shopkart -p 8000:8000 -e DATABASE_URL=postgresql://shopkart:shopkart@db:5432/shopkart shopkart-api:1.1 && curl -s localhost:8000/health; echo",
      check: (sim, e) => e.kind === "curl" && e.port === 8000 && e.status === 200 && onNetwork(sim, "api", "shopkart"),
      explain: "\"db\":\"ok\": the API reached PostgreSQL by its name. Try `curl -s localhost:8000/api/products` for the 8 products.",
    },
    {
      title: "Names live inside the network",
      instructions: "From **your machine** (not a container), try the API by its name: `curl http://api:8000/health`.",
      hint: "curl http://api:8000/health",
      check: (_sim, e) => e.kind === "curl" && e.exitCode === 6,
      explain: "Could not resolve host: api. Container names only work inside the network; from outside, use the published port (localhost:8000).",
    },
    {
      title: "A container on the wrong network",
      instructions:
        "Start a long-running helper `tool` (`python:3.12.16-alpine3.24 sleep 3600`) **without** `--network`, then try to ping `db` from it with `docker exec`.",
      hint: "docker run -d --name tool python:3.12.16-alpine3.24 sleep 3600 && docker exec tool ping -c 1 db",
      check: (_sim, e) => e.kind === "exec" && e.target === "tool" && pinged(e, false),
      explain: "bad address 'db': `tool` is on the default bridge, so Docker's DNS doesn't answer it.",
    },
    {
      title: "Connect it",
      instructions: "Join the running `tool` to `shopkart` with `docker network connect`, then ping `db` again.",
      hint: "docker network connect shopkart tool && docker exec tool ping -c 1 db",
      check: (_sim, e) => e.kind === "exec" && e.target === "tool" && pinged(e, true),
      explain: "No restart needed: `tool` now has a second address on `shopkart`, and `db` resolves.",
    },
    {
      title: "Clean up",
      instructions: "Remove `api`, `db` and `tool` (with their anonymous volumes), then the `shopkart` network.",
      hint: "docker rm -fv api db tool && docker network rm shopkart",
      check: (sim) => !sim.container("api") && !sim.container("db") && !sim.container("tool") && !sim.networks.some((n) => n.name === "shopkart"),
      explain: "A network can only be removed once no running container uses it, which is why the containers go first.",
    },
  ],
};
