import type { DockerSim, SimEvent } from "@/lib/sim/docker-sim";

export type LabStep = {
  title: string;
  /** What to do and why, shown above the terminal. Plain text, `code` allowed. */
  instructions: string;
  /** The command that completes the step (shown on "Show hint"). */
  hint: string;
  /** Passes when the learner has done the step. */
  check: (sim: DockerSim, event: SimEvent) => boolean;
  /** One-line "what just happened" shown after the step passes. */
  explain: string;
};

export type SimLab = {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  level: string;
  steps: LabStep[];
};

const webRunning = (sim: DockerSim) => {
  const c = sim.container("web");
  return (
    !!c &&
    c.status === "running" &&
    c.image.startsWith("nginx") &&
    c.ports.some((p) => p.host === 8080 && p.container === 80)
  );
};

export const dockerFirstContainer: SimLab = {
  slug: "docker-first-container",
  title: "Run your first web server with Docker",
  summary:
    "Pull an image, start an nginx container, open it in the browser from the terminal, read its logs and clean up. Everything runs in a safe practice terminal in your browser.",
  minutes: 10,
  level: "Beginner",
  steps: [
    {
      title: "Check that Docker is ready",
      instructions:
        "Every Docker session starts by talking to the Docker engine. Ask it which version is running.",
      hint: "docker version",
      check: (_sim, e) => e.kind === "version" && e.ok,
      explain:
        "The client (your command) and the server (the Docker engine) both answered, so Docker is ready.",
    },
    {
      title: "Download the nginx image",
      instructions:
        "An image is a ready-made package of software. Download the official `nginx` web server image from Docker Hub.",
      hint: "docker pull nginx",
      check: (sim) => sim.hasImage("nginx"),
      explain:
        "Docker downloaded the image in layers and stored it on this machine. No container is running yet.",
    },
    {
      title: "List your images",
      instructions: "See which images are now on this machine.",
      hint: "docker images",
      check: (_sim, e) => e.kind === "images" && e.ok,
      explain:
        "nginx is listed with its tag (latest), a short ID and its size.",
    },
    {
      title: "Start a web server container",
      instructions:
        "Start a container from the nginx image:\n• in the background (`-d`)\n• named `web` (`--name web`)\n• with port 8080 on this machine sent to port 80 inside the container (`-p 8080:80`).",
      hint: "docker run -d --name web -p 8080:80 nginx",
      check: (sim) => webRunning(sim),
      explain:
        "Docker created a container from the image and started it. The long text it printed is the container's ID.",
    },
    {
      title: "See it running",
      instructions:
        "List the running containers. Look at the STATUS and PORTS columns.",
      hint: "docker ps",
      check: (sim, e) => e.kind === "ps" && e.ok && webRunning(sim),
      explain:
        "STATUS says Up, and PORTS shows 0.0.0.0:8080->80/tcp: requests to port 8080 go to nginx inside the container.",
    },
    {
      title: "Open the website",
      instructions: "Request the page on port 8080, the way a browser would.",
      hint: "curl localhost:8080",
      check: (_sim, e) => e.kind === "curl" && e.ok && e.port === 8080,
      explain: "That HTML came from nginx running inside your container.",
    },
    {
      title: "Read the container's logs",
      instructions:
        "Containers keep what their program prints. Show the logs of `web`. Can you spot your request?",
      hint: "docker logs web",
      check: (_sim, e) => e.kind === "logs" && e.ok && e.target === "web",
      explain:
        "The last line is your curl request: the time, GET /, status 200 and the client name.",
    },
    {
      title: "Stop the container",
      instructions: "Stop `web`. It stays on the machine, just not running.",
      hint: "docker stop web",
      check: (sim) =>
        sim.container("web")?.status === "exited" || !sim.container("web"),
      explain: "nginx shut down. `docker ps -a` would still list it as Exited.",
    },
    {
      title: "Remove it",
      instructions: "Remove the stopped container to clean up.",
      hint: "docker rm web",
      check: (sim) => !sim.container("web"),
      explain:
        "The container is gone. The nginx image is still downloaded, so the next `docker run` starts instantly.",
    },
  ],
};
