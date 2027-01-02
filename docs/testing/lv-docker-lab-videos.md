# LV-17..19: Docker: Zero to Pro lab videos (2 Jan 2027)

Generated, narrated English videos for all 17 labs of `docker-zero-to-pro`, attached on the site.
Scripts and guide fixes: wm-content #190. Renderer: wm-course-renderer #145 (long terminal lines wrap) and #146
(the 17 job files). Render: `daily.yml` run 53259719838, 17 of 17 succeeded.

## What was run

All 17 guides were run in the labs' own dev container on temporary GitHub runners (not on the site's VM), and the
output on screen comes from those runs, shortened in places. The capstone ran end to end: three image scans passed
the gate, 1.1.0 rolled out, rolled back to 1.0.0 in 26.7 s.

**Not run**, so these scenes follow the guides only: signing in and pushing to GitHub Container Registry, GitHub
Actions runs and package visibility (they need a GitHub account), and opening Adminer in a browser. The
`ghcr.io/learner/...` images in the deploy lab and the capstone were built locally and loaded into the second engine.

## Guide fixes found on the way (live)

| Lab | Fix |
|---|---|
| 13-1 | The web health check used `localhost`, which was refused inside the container, so web stayed unhealthy and `up --wait` failed. Now `127.0.0.1`, with the reason explained |
| 06-2 | Step 6 opens port 8080 once before Adminer, because the API creates the `products` table on its first request (found by reading the code) |
| 03-1 | Step 2 says correctly which packages are pinned |

## Checks

| Check | Result |
|---|---|
| Strict script validation and import dry run (CI on #190) | pass |
| Script lines against the guides and the real output (two scripts) | pass; the remaining flags were looked at one by one (timing, second terminal, shortened commands) |
| Independent review by two agents | must-fix problems in 12 of 17 scripts, all fixed. The fixes were checked by the scripts, CI and previews, not by a second agent review |
| The render run picked only the 17 Docker labs | pass |
| Attached to the right lab, course published, labs used by no other course (database) | 17 of 17 |
| The uploaded files: 1920x1080 H.264, mean volume about -20 dB, no silence of 4 s or more | 17 of 17 |
| Captions load and run to the end; no course name in them | 17 of 17 |
| Stills of the uploaded files at the start, 1/4, middle, 3/4 and end (85) | no cut or overlapping text |

Not done: watching every video from start to end, and playing one in the site's own player as a signed-in learner.

## Lengths

About 71 minutes in total, 3:29 to 4:43 each, and 6:12 for the capstone.
