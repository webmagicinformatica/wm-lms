# Test report: CB43 "Networking for Cloud and DevOps"

Course `networking-for-cloud-and-devops`, built 24 Dec 2026 in one session from the brief `docs/briefs/cb43.md`.

- **How it was written:** in the session itself, with no API key, at most one subagent at a time, and no paid Curriculum or `mock` run.
- **Not an exam course,** so there is no mock pack.
- **Live** at `/courses/networking-for-cloud-and-devops`, ₹129.

## Research basis

Facts were checked on 24 Dec 2026:

- **Certificate lifetimes** (CA/Browser Forum SC-081): 200 days from 15 Mar 2026, 100 days from 15 Mar 2027 and 47 days from 15 Mar 2029.
- **Azure:**
  - Virtual networks created after 31 Mar 2026 have private subnets by default.
  - New NSG flow logs are blocked since 30 Jun 2025, and NSG flow logs retire on 30 Sep 2027.
- **AWS:**
  - Public IPv4 addresses are charged hourly since Feb 2024.
  - The regional NAT gateway has existed since Nov 2025.
  - The NAT gateway's idle timeout is 350 s.
- **All three clouds:**
  - Reserved addresses per subnet: 5 on AWS, 5 on Azure, 4 on Google Cloud.
  - Each provider's DNS resolver address.
- **Kubernetes:** Ingress NGINX was retired in Mar 2026, which is why Gateway API is the route in.

## Content checks

- **Size:** 13 sections, 50 lessons, 14 labs and 13 quizzes (130 questions).
- **New lessons (27):**
  - 25 new shared lessons `net.01`–`net.25`, registered in `generator/inputs/net-shared.md` (wm-content #92).
  - 2 course lessons: the start-here lesson and the capstone.
- **Reused lessons (23):** from the AWS, Azure, Google Cloud, Kubernetes, Linux and troubleshooting libraries.
- **Labs:**
  - 11 labs run in the learner's own `network-lab` repository in a GitHub Codespace. Lab 01-1 gives the dev container and scripts; the labs use network namespaces, nftables, tcpdump, CoreDNS, nginx (TLS and load balancing), WireGuard, kind, a five-fault troubleshooting drill and a 20-check capstone.
  - 3 optional cloud labs (AWS, Azure, Google Cloud) create only free resources and end with a clean-up.
- **Run for real** in a Linux container (root, `ip netns`, Docker): every namespace, nft, tcpdump, CoreDNS, TLS, load-balancer, drill and capstone step.
  - WireGuard ran on userspace `wireguard-go`; only `ip link add … type wireguard` is untested.
  - Not run:
    - kind (cgroup v1 here).
    - The cloud labs: their commands were checked against the CLIs' own parsers and help only.
- **Narration:** English only. No product logos are drawn; products are named plainly.
- **Checks:**
  - `tools/validate.py`: 0 errors.
  - `python3 -m tools.curriculum check`: 0 problems.
  - wm-content unit tests: OK (4 skipped).
  - "Library checks" and the Import dry run passed on wm-content #100.

## Independent reviews and fixes

Two reviewers each read half of the course: sections 1–7 and sections 8–13. They re-ran the labs, and every finding was fixed. The main fixes:

- **Facts:**
  - Azure's smallest subnet is /29, not /28 (net.04).
  - Google Cloud overrides the local route with policy-based routes (net.07).
  - Not every cloud VPN gives two tunnels by default (net.20).
  - A reset in answer to a SYN shows as `[R.]` (net.24).
- **Commands:**
  - `ss` prints `ESTAB`.
  - curl 8's exact error text.
  - `ipcalc -b`.
  - `curl -m 10` in the drill, so the fault checks don't hang.
- **Quizzes:**
  - The 4-tuple is taught consistently.
  - A distractor that was also a valid IPv6 form was replaced.
  - A Route 53 distractor that could also act as failover was replaced.
  - Correct answers that stood out by length were evened out.
- **Narration:**
  - 23 pronunciations added (AWS, VPN, ACL, CDN).
  - Captions no longer show spelled-out acronyms.
  - Slide quiz answers rotate.
- **Lab 11-1:** it now says that Google Cloud Connectivity Tests may be charged, and points to the pricing page.
- **Left for the owner:** both are in reused lessons that belong to other courses.
  - az-admin.32 has a garbled sentence about the 31 Mar 2026 private-subnet date.
  - aws-net.10 doesn't mention the regional NAT gateway.

## Existing learners

`course_learner_records` (run 51498325269) found an empty Coming soon shell:

- status Coming soon, ₹0;
- 0 sections and 0 lessons;
- 0 enrolments and 0 orders.

Nothing had to be replaced.

## Import

- **Dry run (wm-content #100):**
  - 13 sections, 27 new lessons and 23 shared by key;
  - 14 labs and 13 quizzes (130 questions);
  - 2 free previews.
- **Import:** after the merge, the import made the same changes (run 51515083338).
- **Cover:**
  - House-style cover added in wm-lms #412.
  - The old cover was replaced with `set_course_images --replace` (run 51517454823).

## Videos

- **Rendering:**
  - Renderer #130 added 27 English jobs, all with `course_title: ""`, and put the slug at the end of `jobs/order.txt`.
  - `claim_video_lessons` claimed 27 lessons (run 51516538784).
  - No `daily` run was dispatched by hand: a run was always running or queued, as the queue rule requires. The existing runs published all 27.
  - `course_learner_records` (run 51536198269) then showed 50 of 50 lessons with a video.
- **Reused videos (P10-42):**
  - Opening and end stills of all 23 reused jobs were rendered with the current renderer (`--no-voice`).
  - Title cards show only the brand, the lesson title and the subtitle. No course name appears.
  - A narration search for course names found none.
  - Two reused Linux lessons (linux-for-beginners.12 and .14) end on "Next: Network troubleshooting toolkit" and "Next: Your first bash script". These are their existing shared videos; they name a topic, not a course.

![Reused lessons' opening and end stills, 1 of 2](screenshots/cb43-reused-stills-1.jpg)
![Reused lessons' opening and end stills, 2 of 2](screenshots/cb43-reused-stills-2.jpg)

## Live checks (Playwright, Chromium, logged out, 24 Dec 2026)

Before publishing, the Coming soon course page had no horizontal scroll (1440 = 1440 and 390 = 390) and 0 console errors.

After publishing:

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹129 "Log in to enroll", no Coming soon badge, "50 video lessons", 14 labs, 13 quizzes (130 questions); scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (free preview) | opens logged out, "Free preview", video player (4:09); 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 (free preview) | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A paid lesson | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

No findings.

![Course page, desktop](screenshots/cb43-course-desktop.jpg)
![Course page, iPhone 13](screenshots/cb43-course-iphone13.jpg)
![Lesson 01, logged out, desktop](screenshots/cb43-lesson-desktop.jpg)
![Lesson 01, logged out, iPhone 13](screenshots/cb43-lesson-iphone13.jpg)
![Lab 01-1, logged out, desktop](screenshots/cb43-lab-desktop.jpg)
![Lab 01-1, logged out, iPhone 13](screenshots/cb43-lab-iphone13.jpg)

## Publishing

`set_course_price_and_publish networking-for-cloud-and-devops 129 publish`:

1. **Dry run** (51536272089): price 0.00 → 129 INR, Coming soon → Published, with a launch announcement.
2. **`--apply`** (51536432149): saved the change and sent 1 launch announcement.

The price is ₹129 because the course is medium sized (50 lessons, in the band from about 35 to 50).
