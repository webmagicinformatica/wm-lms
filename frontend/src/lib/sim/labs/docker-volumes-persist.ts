import type { DockerSim } from "@/lib/sim/docker-sim";
import { SHOPKART_APP_FILES } from "@/lib/sim/labs/shopkart-files";
import type { DockerLabDef } from "@/lib/sim/types";

const DB_ENV = "-e POSTGRES_USER=shopkart -e POSTGRES_PASSWORD=shopkart -e POSTGRES_DB=shopkart";
const SEED = '-v "$PWD/app/api/seed.sql:/docker-entrypoint-initdb.d/seed.sql:ro"';
const API_RUN =
  "docker run -d --name api --network shopkart -p 8000:8000 -e DATABASE_URL=postgresql://shopkart:shopkart@db:5432/shopkart shopkart-api:1.1";

const dbVolume = (sim: DockerSim) => {
  const db = sim.container("db");
  return db ? sim.volumeAt(db, "/var/lib/postgresql/data") : undefined;
};
const hasBat = (sim: DockerSim) => !!dbVolume(sim)?.pg?.products?.some((p) => p.id === 9);

/** Warm-up for Docker: Zero to Pro › Networking and storage: the writable
 * layer forgets, volumes remember, bind mounts and tmpfs (lessons
 * dk4.3–dk4.4, repo labs/network-storage sections D–F). */
export const dockerVolumesPersist: DockerLabDef = {
  kind: "docker",
  slug: "docker-volumes-persist",
  title: "Warm-up: Keep your data with volumes",
  summary:
    "Watch a container forget its files when it's removed, lose a product when the database is recreated, then keep it with a named volume. Plus a bind mount and tmpfs.",
  minutes: 15,
  level: "Beginner",
  cwd: "/home/learner/docker-shopkart",
  files: SHOPKART_APP_FILES,
  images: ["shopkart-api:1.1", "postgres:17.12-alpine", "python:3.12.16-alpine3.24", "nginx:1.30.7-alpine"],
  setup: [
    "docker network create shopkart",
    `docker run -d --name db --network shopkart ${DB_ENV} ${SEED} postgres:17.12-alpine`,
    API_RUN,
  ],
  intro:
    "ShopKart is running for you: `db` (PostgreSQL, seeded with 8 products) and `api` on the `shopkart` network, API on port 8000. Start with: docker ps",
  doneTitle: "🎉 Your data survives now!",
  doneBody:
    "The writable layer survives stop and restart but goes with `docker rm`. PostgreSQL's image declares a volume, so without a name you get anonymous volumes that are left behind and never reused; a named volume (`-v shopkart-db:...`) comes back with every new container. Bind mounts bring your own folders in, tmpfs lives in memory. This section's guided lab does it all for real in your codespace.",
  steps: [
    {
      title: "Write into the writable layer",
      instructions:
        "Inside `api`, write \"remember me\" to `/tmp/note.txt` and read it back. Use `sh -c '...'` so the `>` happens inside the container.",
      hint: `docker exec api sh -c 'echo "remember me" > /tmp/note.txt && cat /tmp/note.txt'`,
      check: (_sim, e) => e.kind === "exec" && e.ok && e.target === "api" && !!e.inner?.out.includes("remember me"),
      explain: "The file went into the container's own thin writable layer, on top of the read-only image.",
    },
    {
      title: "See what changed",
      instructions: "Ask Docker which files in `api` differ from its image.",
      hint: "docker diff api",
      check: (_sim, e) => e.kind === "diff" && e.ok && e.target === "api",
      explain: "C = changed, A = added: /tmp changed because note.txt was added. The image itself never changes.",
    },
    {
      title: "Restart keeps it",
      instructions: "Restart `api`, then read the note again.",
      hint: "docker restart api && docker exec api cat /tmp/note.txt",
      check: (_sim, e) => e.kind === "exec" && e.ok && e.target === "api" && e.inner?.cmd === "cat",
      explain: "Still there: stop, start and restart keep the same container, and so the same writable layer.",
    },
    {
      title: "Remove forgets",
      instructions: "Remove `api` and run it again with the same command, then look for the note.",
      hint: `docker rm -f api && ${API_RUN} && docker exec api cat /tmp/note.txt`,
      check: (_sim, e) => e.kind === "exec" && !e.ok && e.target === "api" && e.inner?.cmd === "cat",
      explain: "No such file: a new container starts with an empty writable layer. Delete the container, and its layer goes with it.",
    },
    {
      title: "Add a product",
      instructions: "Add a Cricket Bat (id 9, ₹1,999) to the products table with `psql` inside `db`.",
      hint: `docker exec db psql -U shopkart -c "INSERT INTO products VALUES (9, 'Cricket Bat', 'Sports', 1999, 15);"`,
      check: (sim) => hasBat(sim),
      explain: "INSERT 0 1: one row added.",
    },
    {
      title: "The shop sees it",
      instructions: "Ask the API for product 9.",
      hint: "curl -s localhost:8000/api/products/9; echo",
      check: (_sim, e) => e.kind === "curl" && e.path === "/api/products/9" && e.status === 200,
      explain: "The Cricket Bat, straight from PostgreSQL.",
    },
    {
      title: "\"Upgrade\" the database",
      instructions:
        "A security fix is out, so replace `db` with a new container: remove it, run it again with the same options, then ask for product 9.",
      hint: `docker rm -f db && docker run -d --name db --network shopkart ${DB_ENV} ${SEED} postgres:17.12-alpine && curl -s localhost:8000/api/products/9; echo`,
      check: (_sim, e) => e.kind === "curl" && e.path === "/api/products/9" && e.status === 404,
      explain: "Product not found: the shop is back with the 8 seed products, and no bat. Nothing crashed. It forgot.",
    },
    {
      title: "Where did the bat go?",
      instructions: "List Docker's volumes.",
      hint: "docker volume ls",
      check: (_sim, e) => e.kind === "volume-ls" && e.ok,
      explain:
        "Two long nameless volumes. The postgres image declares VOLUME /var/lib/postgresql/data, so each container got a new anonymous one; `rm -f` left the old one (with the bat) behind, and nothing will ever use it again.",
    },
    {
      title: "Use a named volume",
      instructions:
        "Recreate `db` once more, this time with a **named** volume: add `-v shopkart-db:/var/lib/postgresql/data`. Docker creates it if it's missing.",
      hint: `docker rm -f db && docker run -d --name db --network shopkart ${DB_ENV} -v shopkart-db:/var/lib/postgresql/data ${SEED} postgres:17.12-alpine`,
      check: (sim) => dbVolume(sim)?.name === "shopkart-db" && !!sim.container("db") && sim.running(sim.container("db")!),
      explain: "`db` now keeps its data in `shopkart-db`, a volume you can find by name.",
    },
    {
      title: "Add the bat again",
      instructions: "Insert the Cricket Bat again, into the new database.",
      hint: `docker exec db psql -U shopkart -c "INSERT INTO products VALUES (9, 'Cricket Bat', 'Sports', 1999, 15);"`,
      check: (sim) => hasBat(sim) && dbVolume(sim)?.name === "shopkart-db",
      explain: "Saved, this time in the named volume.",
    },
    {
      title: "Replace db, keep the data",
      instructions:
        "Remove `db` and run a new one with the **same** named volume (no seed needed: the data is already there). Then ask for product 9.",
      hint: `docker rm -f db && docker run -d --name db --network shopkart ${DB_ENV} -v shopkart-db:/var/lib/postgresql/data postgres:17.12-alpine && curl -s localhost:8000/api/products/9; echo`,
      check: (sim, e) => e.kind === "curl" && e.path === "/api/products/9" && e.status === 200 && dbVolume(sim)?.name === "shopkart-db",
      explain: "The Cricket Bat survived. `docker rm` never deletes a named volume, and the API found the new `db` by name without a restart.",
    },
    {
      title: "Inspect the volume",
      instructions: "Show the volume's name, driver and where it lives on the host.",
      hint: "docker volume inspect shopkart-db --format '{{.Name}} {{.Driver}} {{.Mountpoint}}'",
      check: (_sim, e) => e.kind === "volume-inspect" && e.ok && e.target === "shopkart-db",
      explain: "A local volume under /var/lib/docker/volumes: Docker manages it, and it outlives every container.",
    },
    {
      title: "A bind mount",
      instructions:
        "Serve the repo's own `app/web` folder with nginx: run `web` on port 8080 with `-v \"$PWD/app/web:/usr/share/nginx/html:ro\"`, then fetch the first lines of the page.",
      hint: 'docker run -d --name web -p 8080:80 -v "$PWD/app/web:/usr/share/nginx/html:ro" nginx:1.30.7-alpine && curl -s localhost:8080 | head -n 6',
      check: (sim, e) => e.kind === "curl" && e.port === 8080 && e.status === 200 && !!sim.container("web")?.mounts.some((m) => m.type === "bind"),
      explain: "<title>ShopKart</title>: nginx serves your folder, not the image's page. Edit a file on your machine and the container sees it at once; `:ro` stops the container writing to it.",
    },
    {
      title: "tmpfs: memory only",
      instructions: "Run a throwaway container with a 16 MB tmpfs at `/scratch` and show its size with `df -h`.",
      hint: "docker run --rm --tmpfs /scratch:size=16m python:3.12.16-alpine3.24 df -h /scratch",
      check: (_sim, e) => e.kind === "run" && e.inner?.cmd === "df" && e.inner.ok && e.inner.out.includes("tmpfs"),
      explain: "tmpfs lives in memory: fast, never written to disk, emptied whenever the container stops.",
    },
    {
      title: "Clean up",
      instructions:
        "Remove `api`, `db` and `web` (`-v` also removes anonymous volumes), the named volume, the orphaned anonymous volumes (`docker volume prune -f` deletes unused anonymous ones only) and the network.",
      hint: "docker rm -fv api db web && docker volume rm shopkart-db && docker volume prune -f && docker network rm shopkart",
      check: (sim) => !sim.containers.length && !sim.volumes.length && !sim.networks.some((n) => n.name === "shopkart"),
      explain: "All clean. Named volumes are only ever deleted when you ask for them by name (or with `prune -a`).",
    },
  ],
};
