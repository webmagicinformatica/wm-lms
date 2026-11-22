import type { ComposeProject } from "@/lib/sim/compose";
import type { DockerSim } from "@/lib/sim/docker-sim";
import { SHOPKART_APP_FILES } from "@/lib/sim/labs/shopkart-files";
import type { DockerLabDef } from "@/lib/sim/types";

/** labs/compose/done/compose.yaml from the course repo, with the image
 * already built (no `build:`) and without Part 2's watch and tools profile. */
const COMPOSE_YAML = `# The ShopKart stack: web (nginx), api (FastAPI), db (PostgreSQL), redis.
# The api image (shopkart-api:compose) is already built in this lab.
name: shopkart

services:
  web:
    image: nginx:1.30.7-alpine
    ports:
      - "8080:80"
    volumes:
      - ./app/web:/usr/share/nginx/html:ro
      - ./app/nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      api:
        condition: service_healthy
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1/health"]
      interval: 10s
      timeout: 3s
      retries: 3

  api:
    image: shopkart-api:compose
    environment:
      APP_ENV: compose
      DATABASE_URL: postgresql://shopkart:shopkart@db:5432/shopkart
      REDIS_URL: redis://redis:6379/0
    # No published port: only web talks to the API, so it can scale (--scale api=2)
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=2)"]
      interval: 5s
      timeout: 3s
      start_period: 5s
      retries: 5

  db:
    image: postgres:17.12-alpine
    environment:
      POSTGRES_USER: shopkart
      POSTGRES_PASSWORD: shopkart
      POSTGRES_DB: shopkart
    volumes:
      - db-data:/var/lib/postgresql/data
      - ./app/api/seed.sql:/docker-entrypoint-initdb.d/seed.sql:ro
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "pg_isready", "-h", "127.0.0.1", "-U", "shopkart", "-d", "shopkart"]
      interval: 5s
      timeout: 3s
      retries: 10

  redis:
    image: redis:8.8.4-alpine
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 5

volumes:
  db-data:
`;

/** The same file, as data for the simulated Compose. Keep in sync. */
const PROJECT: ComposeProject = {
  name: "shopkart",
  file: "compose.yaml",
  services: {
    web: {
      image: "nginx:1.30.7-alpine",
      ports: ["8080:80"],
      volumes: ["./app/web:/usr/share/nginx/html:ro", "./app/nginx/default.conf:/etc/nginx/conf.d/default.conf:ro"],
      dependsOn: { api: "service_healthy" },
      restart: "unless-stopped",
      healthcheck: true,
    },
    api: {
      image: "shopkart-api:compose",
      environment: {
        APP_ENV: "compose",
        DATABASE_URL: "postgresql://shopkart:shopkart@db:5432/shopkart",
        REDIS_URL: "redis://redis:6379/0",
      },
      dependsOn: { db: "service_healthy", redis: "service_healthy" },
      restart: "unless-stopped",
      healthcheck: true,
    },
    db: {
      image: "postgres:17.12-alpine",
      environment: { POSTGRES_USER: "shopkart", POSTGRES_PASSWORD: "shopkart", POSTGRES_DB: "shopkart" },
      volumes: ["db-data:/var/lib/postgresql/data", "./app/api/seed.sql:/docker-entrypoint-initdb.d/seed.sql:ro"],
      restart: "unless-stopped",
      healthcheck: true,
    },
    redis: { image: "redis:8.8.4-alpine", restart: "unless-stopped", healthcheck: true },
  },
  volumes: ["db-data"],
};

const SERVICE = "com.docker.compose.service";
const apis = (sim: DockerSim) => sim.containers.filter((c) => c.labels[SERVICE] === "api" && sim.running(c));
const allUp = (sim: DockerSim) =>
  ["web", "api", "db", "redis"].every((s) => sim.containers.some((c) => c.labels[SERVICE] === s && sim.running(c)));
const projectContainers = (sim: DockerSim) => sim.containers.filter((c) => c.labels["com.docker.compose.project"] === "shopkart");
const dbVolume = (sim: DockerSim) => sim.volume("shopkart_db-data");

/** Warm-up for Docker: Zero to Pro › The full stack with Docker Compose
 * (lessons dk5.1–dk5.3, repo labs/compose). */
export const dockerComposeBasics: DockerLabDef = {
  kind: "docker",
  slug: "docker-compose-basics",
  title: "Warm-up: The ShopKart stack with Docker Compose",
  summary:
    "Start web, API, PostgreSQL and Redis from one compose.yaml, then work with services: ps, logs, exec, scale, stop and start, and down versus down -v.",
  minutes: 15,
  level: "Intermediate",
  cwd: "/home/learner/shopkart",
  files: { ...SHOPKART_APP_FILES, "compose.yaml": COMPOSE_YAML },
  images: ["shopkart-api:compose", "postgres:17.12-alpine", "redis:8.8.4-alpine", "nginx:1.30.7-alpine"],
  compose: PROJECT,
  intro: "You're in the shopkart folder, next to its compose.yaml. Start with: cat compose.yaml",
  doneTitle: "🎉 You ran the whole stack with Compose!",
  doneBody:
    "One file, one `up`: Compose made the network, the volume and four containers in the right order, waiting for healthy dependencies. You worked by service (logs, exec, stop, start), scaled the API, and saw that `down` keeps named volumes while `down -v` deletes them. In this section's guided lab you write the compose file yourself, in your codespace.",
  steps: [
    {
      title: "Read the file",
      instructions: "Look at `compose.yaml`: four services, a named volume, health checks and `depends_on` conditions.",
      hint: "cat compose.yaml",
      check: (_sim, e) => (e.kind === "cat" && e.ok && !!e.target?.endsWith("compose.yaml")) || (e.kind === "compose-config" && e.ok),
      explain: "A description, not a list of steps: db and redis must be healthy before api starts, and api before web.",
    },
    {
      title: "Up",
      instructions: "Start the whole stack in the background, then list the project's containers.",
      hint: "docker compose up -d && docker compose ps",
      check: (sim, e) => (e.kind === "compose-ps" || e.kind === "ps") && e.ok && allUp(sim),
      explain: "Network, volume, then containers in dependency order (Waiting / Healthy before api and web start). Names are project-service-number, like shopkart-api-1.",
    },
    {
      title: "Use the shop",
      instructions: "Call the health check through nginx on port 8080.",
      hint: "curl -s localhost:8080/health; echo",
      check: (_sim, e) => e.kind === "curl" && e.port === 8080 && e.status === 200,
      explain: "nginx passed /health to `api`, which reached `db` and `redis` by their service names.",
    },
    {
      title: "Logs by service",
      instructions: "Show the last 4 lines of the `api` service's logs.",
      hint: "docker compose logs api --tail 4",
      check: (_sim, e) => e.kind === "compose-logs" && e.ok && e.target === "api",
      explain: "Each line is prefixed with the container (api-1 |). Without a service name you get every service, merged.",
    },
    {
      title: "exec by service",
      instructions: "Count the products with `psql` in the `db` service.",
      hint: "docker compose exec db psql -U shopkart -c 'SELECT count(*) FROM products;'",
      check: (_sim, e) => e.kind === "compose-exec" && e.ok && e.target === "db",
      explain: "8 rows from the seed file. You name the service; Compose finds its container.",
    },
    {
      title: "What Compose created",
      instructions: "List the networks whose name contains `shopkart`.",
      hint: "docker network ls --filter name=shopkart",
      check: (_sim, e) => e.kind === "network-ls" && e.ok,
      explain: "shopkart_default: every service joined it, and every service name is a DNS name on it. You never typed --network.",
    },
    {
      title: "Scale the API",
      instructions: "Run two copies of `api`. (It has no published port, so a second copy doesn't clash.)",
      hint: "docker compose up -d --scale api=2",
      check: (sim) => apis(sim).length === 2,
      explain: "shopkart-api-2 was created; the others just say Running. The name `api` now resolves to two addresses.",
    },
    {
      title: "Let nginx see both",
      instructions:
        "nginx looked up `api` once, when it started. Restart the `web` service, then call `/api/info` twice and compare `host`.",
      hint: "docker compose restart web && curl -s localhost:8080/api/info; echo; curl -s localhost:8080/api/info; echo",
      check: (sim, e) => e.kind === "curl" && e.path === "/api/info" && e.status === 200 && apis(sim).length === 2,
      explain: "Two different hosts: nginx now spreads requests over api-1 and api-2.",
    },
    {
      title: "Back to one",
      instructions: "Run plain `up -d` again. `--scale` was a one-off, so Compose goes back to what the file says.",
      hint: "docker compose up -d",
      check: (sim, e) => e.kind === "compose-up" && e.ok && apis(sim).length === 1,
      explain: "shopkart-api-2 was stopped and removed. To keep two, write it in the file (deploy: replicas: 2).",
    },
    {
      title: "Stop the database",
      instructions: "Stop just the `db` service, then ask for the products.",
      hint: "docker compose stop db && curl -s localhost:8080/api/products; echo",
      check: (_sim, e) => e.kind === "curl" && e.port === 8080 && e.status === 503,
      explain: "\"A backing service is unavailable\" (503): `stop` keeps the container, but the API can't reach PostgreSQL.",
    },
    {
      title: "Start it again",
      instructions: "Start `db` again and ask for product 2.",
      hint: "docker compose start db && curl -s localhost:8080/api/products/2; echo",
      check: (_sim, e) => e.kind === "curl" && e.port === 8080 && e.status === 200 && e.path === "/api/products/2",
      explain: "Running Shoes: the same container came back with the same data, and the API recovered on its own.",
    },
    {
      title: "Add a product",
      instructions: "Add a Diwali Diya Set (id 9, ₹499) with `psql` in the `db` service.",
      hint: `docker compose exec db psql -U shopkart -c "INSERT INTO products VALUES (9, 'Diwali Diya Set', 'Home', 499, 30);"`,
      check: (sim) => !!dbVolume(sim)?.pg?.products?.some((p) => p.id === 9),
      explain: "INSERT 0 1, saved in the named volume shopkart_db-data.",
    },
    {
      title: "down keeps the volume",
      instructions: "Take the stack down, then list the volumes.",
      hint: "docker compose down && docker volume ls",
      check: (sim, e) => e.kind === "volume-ls" && !projectContainers(sim).length && !!dbVolume(sim),
      explain: "Containers and network are gone (in reverse order: web first), but shopkart_db-data is still there.",
    },
    {
      title: "Up again: still there?",
      instructions: "Bring the stack back and ask for product 9.",
      hint: "docker compose up -d && curl -s localhost:8080/api/products/9; echo",
      check: (_sim, e) => e.kind === "curl" && e.path === "/api/products/9" && e.status === 200,
      explain: "The Diwali Diya Set survived `down` + `up`: new containers, same named volume.",
    },
    {
      title: "down -v deletes it",
      instructions: "Now take it down **with** `-v` and list the volumes again.",
      hint: "docker compose down -v && docker volume ls",
      check: (sim, e) => e.kind === "volume-ls" && !projectContainers(sim).length && !dbVolume(sim),
      explain: "The volume is gone, with no confirmation: the next `up` starts from the seed's 8 products. Use plain `down` day to day; `-v` only to wipe.",
    },
  ],
};
