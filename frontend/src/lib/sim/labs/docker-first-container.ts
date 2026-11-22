import type { DockerSim } from "@/lib/sim/docker-sim";
import type { DockerLabDef } from "@/lib/sim/types";

const webRunning = (sim: DockerSim) => {
  const c = sim.container("web");
  return (
    !!c &&
    sim.state(c).status === "running" &&
    c.image.startsWith("nginx") &&
    c.ports.some((p) => p.host === 8080 && p.container === 80)
  );
};

/** Warm-up for Docker: Zero to Pro › "Your first container" (same commands
 * and image tags as labs/first-container in the course repo). */
export const dockerFirstContainer: DockerLabDef = {
  kind: "docker",
  slug: "docker-first-container",
  title: "Warm-up: Your first container",
  summary:
    "Check Docker, run hello-world, start nginx on port 8080, read its logs and clean up, in a practice terminal right in your browser.",
  minutes: 10,
  level: "Beginner",
  doneTitle: "🎉 You ran your first containers!",
  doneBody:
    "You checked Docker, ran hello-world, started a web server, published a port, read its logs and cleaned up: the everyday Docker loop. Now do the same in your codespace in the guided lab, where it's all real.",
  steps: [
    {
      title: "Check Docker",
      instructions:
        "Ask Docker for its version. Look for two parts: the **Client** (the `docker` command you type) and the **Server** (Docker Engine, which does the work).",
      hint: "docker version",
      check: (_sim, e) => e.kind === "version" && e.ok,
      explain: "Both the Client and the Server answered, so Docker is ready.",
    },
    {
      title: "Hello, world",
      instructions: "Run the tiny `hello-world` image. You don't have it yet; watch what Docker does about that.",
      hint: "docker run hello-world",
      check: (sim, e) => e.kind === "run" && sim.hasImage("hello-world"),
      explain: "Docker pulled the image from Docker Hub, created a container, ran it, and the container exited.",
    },
    {
      title: "Run a web server",
      instructions:
        "Start nginx:\n• in the background (`-d`)\n• named `web` (`--name web`)\n• with port 8080 sent to port 80 inside the container (`-p 8080:80`)\nUse the image `nginx:1.30.7-alpine`.",
      hint: "docker run -d --name web -p 8080:80 nginx:1.30.7-alpine",
      check: (sim) => webRunning(sim),
      explain: "The long text it printed is the new container's ID. nginx is now running in the background.",
    },
    {
      title: "See it running",
      instructions: "List running containers. Check the STATUS and PORTS columns.",
      hint: "docker ps",
      check: (sim, e) => e.kind === "ps" && e.ok && webRunning(sim),
      explain: "STATUS says Up, and PORTS shows 0.0.0.0:8080->80/tcp: port 8080 here goes to nginx's port 80.",
    },
    {
      title: "Open the page",
      instructions: "Fetch the page from port 8080. Add `| head -n 4` to see just the first lines.",
      hint: "curl -s localhost:8080 | head -n 4",
      check: (_sim, e) => e.kind === "curl" && e.ok && e.port === 8080,
      explain: "\"Welcome to nginx!\" came from the web server inside your container.",
    },
    {
      title: "Read the logs",
      instructions: "Show what `web` has printed. Can you find your own request?",
      hint: "docker logs web",
      check: (_sim, e) => e.kind === "logs" && e.ok && e.target === "web",
      explain: "The last line is your curl request: the time, GET /, status 200 and the client.",
    },
    {
      title: "Stop and remove",
      instructions: "Stop `web`, then remove it. (Two commands, or join them with `&&`.)",
      hint: "docker stop web && docker rm web",
      check: (sim) => !sim.container("web"),
      explain: "The container is gone. The nginx image stays downloaded, so the next run starts instantly.",
    },
    {
      title: "Check it's gone",
      instructions: "List **all** containers, including stopped ones, and make sure `web` isn't there.",
      hint: "docker ps -a",
      check: (sim, e) => e.kind === "ps" && e.ok && !!e.all && !sim.container("web"),
      explain: "Only the exited hello-world container is left. `docker ps -a` shows stopped containers too.",
    },
  ],
};
