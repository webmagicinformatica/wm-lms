"""Redesign the "Docker for Beginners" course content in place.

Replaces the legacy 7-section, title-only outline (imported with placeholder
bodies by import_webmagic_courses.py) with a redesigned 8-module + capstone
curriculum: real written lesson/lab content, course-page copy
(who_this_is_for / prerequisites / learning_outcomes / highlights), and a
quiz per module.

Lessons are created as type=VIDEO with video_url left null and body_content
populated -- the lesson viewer renders body_content as a fallback whenever
video_url is empty (frontend/src/app/courses/[slug]/lessons/[lessonId]/page.tsx),
so these read as full lesson notes now and simply gain a video player on top
once video_url is set after recording.

Unlike import_webmagic_courses.py, this is NOT idempotent / re-run-safe in
the "skip if exists" sense -- it deletes and replaces this one course's
sections, lessons, and quizzes every time it runs. Re-running it is safe
(it always ends in the same state) but running it will discard any manual
edits made to this course's curriculum in the meantime.

It refuses (and changes nothing) when learners have progress, notes, bookmarks, ratings, posts, quiz
attempts or other records on what it would delete (P10-06).

Usage: docker compose exec backend python -m app.scripts.update_docker_for_beginners
"""

import asyncio

from sqlalchemy import delete, select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.scripts.import_course_outline import ImportRefused, learner_refs
from app.models.course import (
    Course,
    Lesson,
    LessonType,
    Quiz,
    QuizQuestion,
    QuizQuestionType,
    Section,
    SectionLesson,
    SectionQuiz,
)
from app.models.taxonomy import Tag
from app.models.user import User
from app.services.content_keys import lessons_with_video

COURSE_SLUG = "docker-for-beginners"
IMPORT_INSTRUCTOR_EMAIL = "instructor@example.com"
TAG_SLUGS = ["docker", "containers", "devops", "beginner", "free"]

WHO_THIS_IS_FOR = [
    "Developers who keep hearing \"just Dockerize it\"",
    "Sysadmins and QA engineers moving toward DevOps workflows",
    "Students preparing for the Docker Swarm and Kubernetes follow-on courses",
]

PREREQUISITES = [
    "Comfortable typing commands in a terminal",
    "A computer with 4GB+ RAM (Linux, macOS, or Windows with WSL2)",
    "No prior containers or cloud experience needed",
]

LEARNING_OUTCOMES = [
    "Explain what a container is and why it's lighter than a VM",
    "Install and verify Docker on Linux, macOS, or Windows",
    "Run, inspect, stop, and clean up containers confidently",
    "Write a Dockerfile and build a custom image",
    "Push and pull images via Docker Hub",
    "Configure container networking and persistent storage",
    "Use ENTRYPOINT/CMD and environment variables to build configurable containers",
    "Define and run a multi-container app with Docker Compose",
    "Apply basic container security practices before shipping an image",
]

HIGHLIGHTS = [
    "Downloadable command cheat-sheet",
    "Lifetime access, including future updates",
    "Included free with a Premium subscription",
]

DESCRIPTION = (
    "Docker changed how software gets built, shipped, and run by packaging an application "
    "and everything it needs into one portable unit — a container. This course takes a "
    "complete beginner from first principles through the daily-driver Docker workflow, in "
    "the order you actually need it: run and manage containers, build your own images, "
    "connect and persist them with networking and storage, configure them at runtime, "
    "compose them into multi-container apps, and close with container security basics and "
    "where to go next. Every module pairs short concept lessons with terminal-first labs, "
    "and the course ends with a capstone that mirrors a real task: containerize a small web "
    "app, wire it to a database with Compose, and push the image to Docker Hub."
)


def L(title: str, minutes: int, body: str, is_preview: bool = False) -> dict:
    return {
        "title": title,
        "duration_seconds": minutes * 60,
        "body": body.strip(),
        "is_preview": is_preview,
    }


def MCQ(prompt: str, options: list[str], correct_index: int) -> dict:
    return {
        "type": QuizQuestionType.MCQ,
        "prompt": prompt,
        "data": {"options": options, "correct_index": correct_index},
    }


def TF(prompt: str, correct: bool) -> dict:
    return {"type": QuizQuestionType.TRUE_FALSE, "prompt": prompt, "data": {"correct": correct}}


def FILL(prompt: str, options: list[str], correct_index: int) -> dict:
    return {
        "type": QuizQuestionType.FILL_BLANK,
        "prompt": prompt,
        "data": {"options": options, "correct_index": correct_index},
    }


SECTIONS = [
    {
        "title": "Container Fundamentals",
        "lessons": [
            L("Why Containers?", 8, """
                <p>Every application needs the same three things to run: an OS, the right runtime
                versions, and its dependencies exactly as it was built against. Get any of those
                slightly wrong on a new machine and "works on my laptop" turns into a support
                ticket.</p>
                <p>A container packages an app together with everything it needs — down to the
                exact library versions — into a single, portable unit. Unlike a virtual machine, a
                container doesn't bundle its own operating system; it shares the host machine's
                kernel and only isolates the process, filesystem, and network it needs. That's why a
                container image is typically megabytes, not gigabytes, and why a container starts in
                under a second instead of the minute or more a VM takes to boot.</p>
                <p>By the end of this course you'll be able to package, run, and ship any app this
                way — starting with what "container" actually means at the OS level.</p>
            """, is_preview=True),
            L("Docker Architecture", 4, """
                <p>Docker isn't one program — it's a small system of cooperating pieces:</p>
                <ul>
                <li><strong>Docker Engine (daemon)</strong> — a background process (<code>dockerd</code>)
                that does the real work: building images, starting and stopping containers, managing
                networks and volumes.</li>
                <li><strong>Docker CLI</strong> — the <code>docker</code> command you type. It doesn't
                do any work itself; it sends requests to the daemon's REST API.</li>
                <li><strong>Images</strong> — read-only templates a container is created from.</li>
                <li><strong>Containers</strong> — a running (or stopped) instance of an image.</li>
                <li><strong>Registries</strong> — where images are stored and shared, like Docker Hub.</li>
                </ul>
                <p>Every command you'll run in this course — <code>docker run</code>,
                <code>docker build</code>, <code>docker ps</code> — is really the CLI asking the
                daemon to do something on your behalf.</p>
            """),
            L("Installing Docker on Linux", 3, """
                <p>On Linux, Docker Engine installs as a native system service — no separate desktop
                app required. The steps, using Ubuntu/Debian as the reference:</p>
                <pre><code># Add Docker's official APT repository, then:
sudo apt-get update
sudo apt-get install docker-ce docker-ce-cli containerd.io

# Let your user run docker without sudo:
sudo usermod -aG docker $USER
newgrp docker</code></pre>
                <p>Confirm it worked with <code>docker version</code> — you should see both a
                "Client" and a "Server" section, proving the CLI can reach the daemon.</p>
            """),
            L("Installing Docker on macOS & Windows", 3, """
                <p>macOS and Windows can't run Linux containers natively, so Docker Desktop installs
                a small managed Linux VM in the background and gives you the same <code>docker</code>
                CLI on top of it. On Windows, install with WSL2 as the backend for near-native
                performance rather than the older Hyper-V mode.</p>
                <p>Don't have admin rights to install anything locally? Play with Docker gives you a
                free, temporary Docker host in the browser — every lab in this course works there
                too.</p>
            """),
            L("[LAB] Run Your First Container", 6, """
                <p>Time to run something. In your terminal:</p>
                <pre><code>docker run hello-world</code></pre>
                <p>Docker didn't have that image locally, so it pulled it from Docker Hub, created a
                container from it, ran it (it just prints a message and exits), and left the stopped
                container behind. Confirm what happened:</p>
                <pre><code>docker ps        # nothing — no containers running
docker ps -a     # your hello-world container, exited</code></pre>
                <p><strong>Goal:</strong> understand the pull → create → run → exit lifecycle before
                moving on — every container you'll ever run follows this same sequence.</p>
            """),
        ],
        "quiz": [
            MCQ(
                "What's the main advantage of a container over a virtual machine?",
                ["It includes a full guest OS", "It shares the host kernel and starts in milliseconds",
                 "It requires no host OS at all", "It's always larger in size"],
                1,
            ),
            TF("Docker Desktop is required to run Docker on a Linux server.", False),
            MCQ(
                "Which component receives commands from the docker CLI and manages containers?",
                ["Docker Hub", "The Docker daemon (dockerd)", "Docker Compose", "A Dockerfile"],
                1,
            ),
            FILL(
                "The command to check your installed Docker version is `docker ____`.",
                ["version", "info", "ps"],
                0,
            ),
        ],
    },
    {
        "title": "Working with Containers",
        "lessons": [
            L("docker run Deep Dive", 8, """
                <p>Most of the time you don't want a container that exits immediately. Key
                <code>docker run</code> flags:</p>
                <ul>
                <li><code>-d</code> — detached: run in the background and hand your terminal back.</li>
                <li><code>-it</code> — interactive + a TTY: attach to the container's terminal (for
                shells).</li>
                <li><code>--name my-app</code> — give it a memorable name instead of a random one.</li>
                <li><code>-p 8080:80</code> — publish container port 80 on host port 8080.</li>
                </ul>
                <pre><code>docker run -d --name web -p 8080:80 nginx</code></pre>
                <p>Visit <code>http://localhost:8080</code> and you're talking to nginx running
                inside the container.</p>
            """),
            L("Container Lifecycle", 6, """
                <p>A container moves through a small set of states, and each has its own command:</p>
                <pre><code>docker stop web      # graceful shutdown (SIGTERM, then SIGKILL after a timeout)
docker start web     # start it again, same container, same filesystem changes
docker restart web
docker rm web        # remove a stopped container permanently</code></pre>
                <p><code>docker stop</code> doesn't delete anything — the container's filesystem
                changes are still there when you <code>start</code> it again. Only <code>rm</code> is
                destructive. Exit codes matter too: <code>docker ps -a</code> shows a non-zero exit
                code when a container crashed, which is your first clue when debugging.</p>
            """),
            L("Inspecting & Debugging", 5, """
                <p>Three commands cover most debugging:</p>
                <ul>
                <li><code>docker logs web</code> — see everything the container printed to
                stdout/stderr (add <code>-f</code> to follow live).</li>
                <li><code>docker exec -it web sh</code> — open a shell inside a <em>running</em>
                container to poke around.</li>
                <li><code>docker inspect web</code> — dump the container's full config as JSON: its
                IP address, mounts, environment variables, and more.</li>
                </ul>
                <p><code>exec</code> only works on a running container — if it already exited, you
                need <code>docker logs</code> to see what happened.</p>
            """),
            L("Resource Limits, Stats & Cleanup", 5, """
                <p><code>docker stats</code> shows live CPU, memory, and network use for every
                running container — useful for spotting a runaway process. You can also cap what a
                container is allowed to use up front:</p>
                <pre><code>docker run -d --memory=256m --cpus=0.5 nginx</code></pre>
                <p>Over time, stopped containers, unused networks, and old images pile up.
                <code>docker system df</code> shows how much space they're using;
                <code>docker system prune</code> removes anything not currently in use (it asks for
                confirmation before deleting).</p>
            """),
            L("[LAB] Manage a Fleet of Containers", 7, """
                <p>Run three named containers from the same image:</p>
                <pre><code>docker run -d --name web1 -p 8081:80 nginx
docker run -d --name web2 -p 8082:80 nginx
docker run -d --name web3 -p 8083:80 nginx</code></pre>
                <p>Check each one's logs, inspect <code>web2</code>'s IP address with
                <code>docker inspect</code>, then stop and remove all three in one pass with
                <code>docker rm -f web1 web2 web3</code>.</p>
                <p><strong>Goal:</strong> get comfortable managing several containers at once, the
                way you would in a real project.</p>
            """),
        ],
        "quiz": [
            MCQ("Which flag runs a container in the background and prints only its ID?",
                ["-it", "-d", "-p", "--rm"], 1),
            MCQ("Which command shows only currently running containers, not stopped ones?",
                ["docker ps -a", "docker ps", "docker container ls -a", "docker images"], 1),
            TF("`docker exec` starts a brand-new container.", False),
            MCQ("Which command frees disk space by removing unused containers, networks, and dangling images?",
                ["docker stats", "docker system prune", "docker inspect", "docker top"], 1),
        ],
    },
    {
        "title": "Working with Images",
        "lessons": [
            L("Image Anatomy & Layers", 4, """
                <p>An image is built as a stack of read-only layers, each one the filesystem diff
                produced by a single Dockerfile instruction. Docker caches each layer by its inputs
                — if a layer's instruction and everything above it in the file hasn't changed, a
                rebuild reuses the cached layer instead of redoing the work. That's why instruction
                order in a Dockerfile matters for build speed, not just correctness.</p>
                <p>An image ID is a hash of its layers; a tag (like <code>nginx:1.27</code>) is just
                a human-friendly pointer to a specific image ID.</p>
            """),
            L("Writing Your First Dockerfile", 7, """
                <pre><code>FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
CMD ["node", "server.js"]</code></pre>
                <p><code>FROM</code> picks the base image, <code>WORKDIR</code> sets the working
                directory for everything after it, <code>COPY</code> brings files in from your build
                context, <code>RUN</code> executes a command <em>during the build</em> (baked into
                the image), and <code>CMD</code> is what runs when a container starts. Build it
                with:</p>
                <pre><code>docker build -t my-app:1.0 .</code></pre>
            """),
            L("Tagging & Pushing to Docker Hub", 5, """
                <p>Docker Hub images are namespaced as <code>username/repo:tag</code>. To publish
                your own:</p>
                <pre><code>docker login
docker tag my-app:1.0 yourusername/my-app:1.0
docker push yourusername/my-app:1.0</code></pre>
                <p>Anyone (or any server) can now run it with
                <code>docker pull yourusername/my-app:1.0</code> — no source code required, just the
                image.</p>
            """),
            L("Image Best Practices", 4, """
                <p>Three habits keep images small and builds fast:</p>
                <ul>
                <li>Start from a slim/alpine base image instead of a full OS image when you can.</li>
                <li>Order Dockerfile instructions from least-to-most frequently changing, so
                cache-friendly steps (like <code>npm install</code>) sit above your source code
                <code>COPY</code>.</li>
                <li>Add a <code>.dockerignore</code> (like <code>.gitignore</code>, but for the
                build) to keep <code>node_modules</code>, <code>.git</code>, and build artifacts out
                of the image entirely.</li>
                </ul>
            """),
            L("[LAB] Multi-stage Builds", 6, """
                <p>Compiled apps often need a heavy toolchain to build but almost nothing to run. A
                multi-stage Dockerfile keeps the build tools out of your final image:</p>
                <pre><code>FROM golang:1.22 AS build
WORKDIR /src
COPY . .
RUN go build -o app .

FROM alpine:3.20
COPY --from=build /src/app /app
CMD ["/app"]</code></pre>
                <p>Build it, then compare <code>docker images</code> against a single-stage version —
                the multi-stage image is typically a fraction of the size, since the Go toolchain
                never makes it into the final layer.</p>
            """),
        ],
        "quiz": [
            MCQ("In a Dockerfile, which instruction is cached least effectively if placed too early?",
                ["FROM", "COPY of frequently-changing source files", "WORKDIR", "EXPOSE"], 1),
            MCQ("What does a .dockerignore file do?",
                ["Lists files to exclude from the build context", "Lists containers to ignore",
                 "Lists images to delete", "Sets the ENTRYPOINT"], 0),
            TF("A multi-stage build can produce a smaller final image by discarding build-only dependencies.", True),
            MCQ("Which command pushes a locally built image to Docker Hub?",
                ["docker push", "docker upload", "docker send", "docker deploy"], 0),
        ],
    },
    {
        "title": "Networking",
        "lessons": [
            L("Network Drivers Overview", 6, """
                <p>Docker ships three network drivers you'll actually use:</p>
                <ul>
                <li><strong>bridge</strong> — the default; an isolated private network on the host,
                containers get their own IP.</li>
                <li><strong>host</strong> — no isolation; the container shares the host's network
                stack directly.</li>
                <li><strong>none</strong> — no networking at all, for containers that shouldn't talk
                to anything.</li>
                </ul>
                <p>The default <code>bridge</code> network exists automatically, but containers on it
                can only reach each other by IP, not by name — for that you need a <em>custom</em>
                bridge network, next.</p>
            """),
            L("Creating & Managing Custom Networks", 6, """
                <pre><code>docker network create app-net
docker run -d --name db --network app-net postgres
docker network inspect app-net</code></pre>
                <p>Any container started with <code>--network app-net</code> can now reach
                <code>db</code> by that name — Docker runs a built-in DNS server on custom networks
                that resolves container names automatically, something the default bridge network
                doesn't do.</p>
            """),
            L("[LAB] Connect a Two-Tier App", 8, """
                <p>Create a network, then start a Postgres container and an app container on it:</p>
                <pre><code>docker network create two-tier
docker run -d --name db --network two-tier -e POSTGRES_PASSWORD=pass postgres
docker run -d --name api --network two-tier -e DB_HOST=db my-api-image</code></pre>
                <p>Inside <code>api</code>, connecting to host <code>db</code> reaches the database
                container — no IP addresses hard-coded anywhere.</p>
                <p><strong>Goal:</strong> see container-name resolution work end to end, the pattern
                every multi-container app relies on.</p>
            """),
        ],
        "quiz": [
            MCQ("Which Docker network driver is the default for standalone containers on a single host?",
                ["host", "none", "bridge", "overlay"], 2),
            TF("Containers on the default bridge network can resolve each other by container name automatically.", False),
            MCQ("Which command creates a new custom network?",
                ["docker network ls", "docker network create mynet", "docker network connect", "docker inspect"], 1),
        ],
    },
    {
        "title": "Storage & Persistence",
        "lessons": [
            L("Why Containers Are Ephemeral", 5, """
                <p>A container's writable layer sits on top of its image's read-only layers.
                Anything a process writes goes into that thin writable layer — and when the
                container is removed with <code>docker rm</code>, that layer is deleted with it.
                This is deliberate: it's what makes containers cheap to throw away and recreate. But
                it means a database container with no other storage attached loses all its data the
                moment it's removed.</p>
            """),
            L("Volumes vs. Bind Mounts", 6, """
                <p>Two ways to give a container storage that outlives it:</p>
                <ul>
                <li><strong>Named volume</strong> — storage Docker manages for you, living outside
                any container's writable layer: <code>docker volume create mydata</code>, then
                <code>-v mydata:/var/lib/data</code>.</li>
                <li><strong>Bind mount</strong> — maps a specific path on the host straight into the
                container: <code>-v /home/me/data:/var/lib/data</code>. Useful for local development,
                since you can edit files on the host and see changes instantly inside the
                container.</li>
                </ul>
                <p>For anything you want Docker to manage and back up — like a database's data
                directory — prefer named volumes.</p>
            """),
            L("[LAB] Persist a Database's Data", 7, """
                <pre><code>docker volume create pgdata
docker run -d --name db -v pgdata:/var/lib/postgresql/data -e POSTGRES_PASSWORD=pass postgres
# ...create some data in the database...
docker rm -f db
docker run -d --name db -v pgdata:/var/lib/postgresql/data -e POSTGRES_PASSWORD=pass postgres
# ...the data is still there</code></pre>
                <p><strong>Goal:</strong> prove to yourself that removing and recreating the
                container doesn't touch the volume — the data and the container's lifecycle are
                fully independent.</p>
            """),
        ],
        "quiz": [
            MCQ("Where does data go if written inside a container with no volume attached, after the container is removed?",
                ["Backed up automatically", "It's lost", "Moved into the image", "Sent to Docker Hub"], 1),
            MCQ("Which of these is managed entirely by Docker rather than tied to a host path you choose?",
                ["Bind mount", "Named volume", "tmpfs mount", ".dockerignore"], 1),
            TF("The -v flag can be used for both bind mounts and named volumes.", True),
        ],
    },
    {
        "title": "Runtime Configuration",
        "lessons": [
            L("ENTRYPOINT vs. CMD", 5, """
                <p><code>CMD</code> sets a default command that's easy to override (anything after
                the image name in <code>docker run</code> replaces it). <code>ENTRYPOINT</code> sets
                the command that always runs — arguments you pass at the command line get appended
                to it instead of replacing it. Most production images combine both:
                <code>ENTRYPOINT</code> fixes the executable, <code>CMD</code> supplies default
                arguments to it that a user can still override.</p>
                <pre><code>ENTRYPOINT ["python", "app.py"]
CMD ["--port", "8000"]
# docker run myimage --port 9000   ->  python app.py --port 9000</code></pre>
            """),
            L("Environment Variables at Runtime", 3, """
                <p>Bake defaults into an image with <code>ENV</code>, but override them per-container
                at run time instead of rebuilding:</p>
                <pre><code>docker run -e PORT=9000 -e LOG_LEVEL=debug my-app
docker run --env-file .env my-app</code></pre>
                <p><code>-e</code> values set at <code>docker run</code> always win over an image's
                baked-in <code>ENV</code> defaults — the same image can behave differently in dev,
                staging, and production without ever being rebuilt.</p>
            """),
            L("[LAB] Build a Configurable Entrypoint Script", 10, """
                <p>Write an <code>entrypoint.sh</code> that reads an environment variable and acts on
                it before handing off to the main process:</p>
                <pre><code>#!/bin/sh
set -e
echo "Starting in ${APP_ENV:-development} mode"
exec "$@"</code></pre>
                <pre><code>COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
ENTRYPOINT ["/entrypoint.sh"]
CMD ["node", "server.js"]</code></pre>
                <p>Run it with <code>docker run -e APP_ENV=production my-image</code> and watch the
                script react to the variable before your app even starts.</p>
                <p><strong>Goal:</strong> build an image that adapts to its environment instead of
                needing a rebuild for every setting.</p>
            """),
        ],
        "quiz": [
            MCQ("What happens to CMD arguments when ENTRYPOINT is also set (exec form)?",
                ["They're ignored", "They're passed as default arguments to ENTRYPOINT",
                 "They overwrite ENTRYPOINT", "They cause a build error"], 1),
            MCQ("Which flag passes a single environment variable to a container at runtime?",
                ["--env-file", "-e", "--var", "--config"], 1),
            TF("Environment variables set with -e override ones baked into the image with ENV.", True),
        ],
    },
    {
        "title": "Docker Compose",
        "lessons": [
            L("What Is Compose & Why It Matters", 3, """
                <p>A real app is rarely one container — it's an API, a database, maybe a cache, all
                wired together. Recreating that by hand with a string of <code>docker run</code>
                commands (right flags, right order, right network) doesn't scale past a couple of
                containers. Docker Compose lets you describe the whole thing — services, networks,
                volumes — in one YAML file, then bring it all up or down with a single command.</p>
            """),
            L("Writing a docker-compose.yml", 5, """
                <pre><code>services:
  api:
    build: .
    ports:
      - "8000:8000"
    depends_on:
      - db
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: pass
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:</code></pre>
                <p>Each top-level entry under <code>services</code> becomes a container; Compose
                automatically creates a shared network so <code>api</code> can reach <code>db</code>
                by name, exactly like the custom network you built by hand in Module 4.</p>
            """),
            L("Compose Commands & Workflow", 4, """
                <pre><code>docker compose up -d      # build (if needed) and start everything
docker compose ps         # see what's running
docker compose logs -f api
docker compose down       # stop and remove containers + the default network</code></pre>
                <p>This four-command loop is the day-to-day rhythm of working with a Compose project
                — <code>up</code> to start your whole stack, <code>logs</code> to debug it,
                <code>down</code> when you're done.</p>
            """),
            L("Environment Files in Compose", 3, """
                <p>Hard-coding a password into <code>docker-compose.yml</code> means it ends up in
                version control. Instead, reference a local <code>.env</code> file (git-ignored) and
                let Compose substitute values in:</p>
                <pre><code># .env
DB_PASSWORD=supersecret</code></pre>
                <pre><code>services:
  db:
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD}</code></pre>
            """),
            L("[LAB] Compose a Multi-Container App", 8, """
                <p>Write a <code>docker-compose.yml</code> for an app + Postgres database, using a
                named volume for the database and a <code>.env</code> file for its password. Bring it
                up with <code>docker compose up -d</code>, confirm both containers are running with
                <code>docker compose ps</code>, then tear it down with <code>docker compose
                down</code>.</p>
                <p><strong>Goal:</strong> reproduce, in one file, everything you built by hand across
                Modules 4–6.</p>
            """),
        ],
        "quiz": [
            MCQ("Which command starts all services defined in docker-compose.yml in the background?",
                ["docker-compose start", "docker compose up -d", "docker-compose run", "docker-compose build"], 1),
            MCQ("In Compose, what lets you keep secrets out of docker-compose.yml?",
                [".gitignore", "a .env file", "the Dockerfile", "volumes"], 1),
            TF("`docker compose down` removes containers and networks created by up, but not named volumes by default.", True),
            MCQ("Which top-level key in a Compose file lists the containers to run?",
                ["containers", "services", "apps", "images"], 1),
        ],
    },
    {
        "title": "Security & Next Steps",
        "lessons": [
            L("Container Security Basics", 6, """
                <p>A few habits meaningfully reduce risk without much extra effort:</p>
                <ul>
                <li>Don't run as root inside the container — add a dedicated user in your Dockerfile
                with <code>USER appuser</code>.</li>
                <li>Use a minimal base image (fewer installed packages means a smaller attack
                surface).</li>
                <li>Pin image tags (avoid a floating <code>:latest</code> in production) so you know
                exactly what's deployed.</li>
                </ul>
                <p>Tools like Docker Scout or Trivy scan an image's installed packages against
                known-vulnerability databases before it ships — worth wiring into a build pipeline
                once you're past the basics.</p>
            """),
            L("Docker in CI/CD Pipelines", 4, """
                <p>In a typical pipeline, <code>docker build</code> and <code>docker push</code> are
                the "package" step: code is compiled/tested, packaged into an image, tagged with the
                commit SHA or version, and pushed to a registry. Deployment then just means telling
                wherever the app runs to pull that new tag — the image itself is the artifact that
                moves through every environment unchanged.</p>
            """),
            L("Where to Go Next: Swarm & Kubernetes", 3, """
                <p>Everything in this course runs containers on a single host. The moment you need
                containers spread across multiple machines — with automatic restarts, rolling
                updates, and load balancing between them — you need an orchestrator. <em>Docker
                Swarm for Beginners</em> picks up right where this course ends with Docker's own
                built-in orchestrator; <em>Kubernetes for Beginners</em> covers the industry-standard
                alternative most companies run in production.</p>
            """),
        ],
        "quiz": [
            TF("Running a container process as root inside the container is a security best practice.", False),
            MCQ("What's the purpose of scanning an image before deploying it?",
                ["Increase build speed", "Detect known vulnerabilities in installed packages",
                 "Reduce image size", "Auto-generate documentation"], 1),
            MCQ("Which tool would you reach for to run the same containerized app across a cluster of multiple machines?",
                ["docker-compose", "Docker Desktop", "Kubernetes or Docker Swarm", ".dockerignore"], 2),
        ],
    },
]

CAPSTONE_SECTION = {
    "title": "Capstone: Containerize & Ship a Full-Stack App",
    "lessons": [
        L("Final Project", 35, """
            <p>Take a small provided web app (a Node/Express or Flask API with a Postgres
            dependency) and, using nothing but what you learned in this course:</p>
            <ol>
            <li>Write a Dockerfile for the app, using a multi-stage build if it has a compile
            step.</li>
            <li>Write a <code>docker-compose.yml</code> that runs the app and a Postgres database
            on a shared network.</li>
            <li>Persist the database with a named volume so data survives a restart.</li>
            <li>Move the database password into a <code>.env</code> file.</li>
            <li>Tag and push the finished app image to your own Docker Hub account.</li>
            </ol>
            <p>This mirrors the real task you'll be handed on the job: "containerize this app" —
            every step you've practiced in isolation, combined into one working project.</p>
        """),
    ],
    "quiz": None,
}

ALL_SECTIONS = SECTIONS + [CAPSTONE_SECTION]


async def update_course(db) -> None:
    instructor = await db.scalar(select(User).where(User.email == IMPORT_INSTRUCTOR_EMAIL))
    if instructor is None:
        raise RuntimeError(f"instructor '{IMPORT_INSTRUCTOR_EMAIL}' not found — run app.seed first")

    course = await db.scalar(
        select(Course).where(Course.slug == COURSE_SLUG).options(selectinload(Course.tags))
    )
    if course is None:
        raise RuntimeError(f"course '{COURSE_SLUG}' not found — run import_webmagic_courses first")

    # -- course-page copy --
    course.description = DESCRIPTION
    course.who_this_is_for = WHO_THIS_IS_FOR
    course.prerequisites = PREREQUISITES
    course.learning_outcomes = LEARNING_OUTCOMES
    course.highlights = HIGHLIGHTS

    tags = (await db.scalars(select(Tag).where(Tag.slug.in_(TAG_SLUGS)))).all()
    course.tags = list(tags)

    # -- wipe the old curriculum for this course --
    old_sections = (
        await db.scalars(select(Section).where(Section.course_id == course.id))
    ).all()
    old_section_ids = [s.id for s in old_sections]
    old_lesson_ids: set = set()
    if old_section_ids:
        old_lesson_ids = set(
            (
                await db.scalars(
                    select(SectionLesson.lesson_id).where(SectionLesson.section_id.in_(old_section_ids))
                )
            ).all()
        )
        old_quiz_ids = set(
            (
                await db.scalars(
                    select(SectionQuiz.quiz_id).where(SectionQuiz.section_id.in_(old_section_ids))
                )
            ).all()
        )
        # P10-06: stop before deleting anything a learner has touched (progress, notes, attempts, ...)
        refs = await learner_refs(db, list(old_lesson_ids), list(old_quiz_ids), old_section_ids)
        if refs:
            found = ", ".join(f"{n} {name}" for name, n in refs.most_common())
            raise ImportRefused(
                f"refused: {COURSE_SLUG} has learner records on its current lessons ({found}); this script deletes "
                "and rebuilds the whole curriculum, so nothing was changed. Update the course from wm-content instead."
            )
        for section in old_sections:
            await db.delete(section)  # cascades SectionLesson / SectionQuiz join rows
        await db.flush()

        if old_lesson_ids:
            still_used = set(
                (
                    await db.scalars(
                        select(SectionLesson.lesson_id).where(SectionLesson.lesson_id.in_(old_lesson_ids))
                    )
                ).all()
            )
            orphaned = old_lesson_ids - still_used
            # never delete a lesson that has a video (P10-02): it stays, unlinked, with a warning
            kept = await lessons_with_video(db, orphaned)
            if kept:
                print(f"warning: {len(kept)} old lessons have a video: unlinked from the course, not deleted")
            orphaned -= kept
            if orphaned:
                await db.execute(delete(Lesson).where(Lesson.id.in_(orphaned)))

        if old_quiz_ids:
            still_used_quizzes = set(
                (
                    await db.scalars(
                        select(SectionQuiz.quiz_id).where(SectionQuiz.quiz_id.in_(old_quiz_ids))
                    )
                ).all()
            )
            orphaned_quizzes = old_quiz_ids - still_used_quizzes
            if orphaned_quizzes:
                await db.execute(delete(Quiz).where(Quiz.id.in_(orphaned_quizzes)))

        await db.flush()

    # -- build the redesigned curriculum --
    lesson_count = 0
    quiz_count = 0
    question_count = 0
    for section_order, section_data in enumerate(ALL_SECTIONS):
        section = Section(course_id=course.id, title=section_data["title"], order=section_order)
        db.add(section)
        await db.flush()

        for lesson_order, lesson_data in enumerate(section_data["lessons"]):
            lesson = Lesson(
                instructor_id=instructor.id,
                title=lesson_data["title"],
                type=LessonType.VIDEO,
                body_content=lesson_data["body"],
                duration_seconds=lesson_data["duration_seconds"],
                is_preview=lesson_data["is_preview"],
            )
            db.add(lesson)
            await db.flush()
            db.add(SectionLesson(section_id=section.id, lesson_id=lesson.id, order=lesson_order))
            lesson_count += 1

        if section_data["quiz"]:
            quiz = Quiz(
                instructor_id=instructor.id,
                title=f"{section_data['title']} Quiz",
            )
            db.add(quiz)
            await db.flush()
            for q_order, q in enumerate(section_data["quiz"]):
                db.add(
                    QuizQuestion(
                        quiz_id=quiz.id,
                        type=q["type"],
                        prompt=q["prompt"],
                        data=q["data"],
                        order=q_order,
                    )
                )
                question_count += 1
            db.add(SectionQuiz(section_id=section.id, quiz_id=quiz.id, order=0))
            quiz_count += 1

    await db.commit()
    print(
        f"updated: course '{COURSE_SLUG}' with {len(ALL_SECTIONS)} sections, "
        f"{lesson_count} lessons, {quiz_count} quizzes ({question_count} questions)"
    )


async def main() -> None:
    async with AsyncSessionLocal() as db:
        try:
            await update_course(db)
        except ImportRefused as e:
            raise SystemExit(str(e)) from None


if __name__ == "__main__":
    asyncio.run(main())
