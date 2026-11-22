# Growth plan: where the site is heading (Nov 2026 to Feb 2027)

Source: the review "WebMagic Informatica: Growth, Design & Course Review"
(https://claude.ai/artifact/P4Vh9tcXEHT6QveEkZaDv7), written 22 November 2026
from the live database and a crawl of the live site. This file is the working
copy for everyone building the site: **tick items off here as they ship** and
note the PR next to them.

## The direction in one paragraph

The site sells 3 free AI courses, but its 3,006 students came for DevOps and
cloud: about 4,300 legacy enrollments sit in Docker, Azure, AWS, Kubernetes and
DevOps courses that are now "coming soon". So: ship the DevOps and cloud
courses this audience already wants (short beginner courses first, with
in-browser practice labs), tell them by email, and fix the trust and navigation
gaps that make the site look emptier and less credible than it is.

## Baseline (22 Nov 2026, live database)

| Measure | Value |
| --- | --- |
| Students (accounts) | 3,006 |
| Distinct students with an enrollment | 1,687 (all on the newsletter list: 1,690 emails) |
| Sign-ups, last 7 / 30 days | 33 / 55 |
| Enrollments, last 7 / 30 days | 69 / 103 |
| Active learners, last 30 days | 21 |
| Visitors per day (17 to 21 Nov) | 31 to 91 (spike of 357 on 22 Nov after the Docker WhatsApp share) |
| Visits from search engines (6 days) | about 12 |
| Visits from social or links (6 days) | 3 |
| Push devices / Notify me sign-ups | 7 / 18 |
| Courses: published / coming soon / draft | 3 / 27 / 9 (all published courses are AI) |

Track weekly: active learners (30 days), sign-ups per week, visits from search
and social. Run the **Run a course setup script → site_stats** workflow for a
fresh snapshot.

## Course demand: past enrollments waiting in coming-soon courses

| Course | Group | Active enrollments |
| --- | --- | --- |
| Docker for Beginners | DevOps tools | 593 |
| AWS Solutions Architect Associate | Cloud certification | 507 |
| Azure Administrator (AZ-104) | Cloud certification | 389 |
| Azure Architect Design | Cloud certification | 317 |
| Azure Developer (AZ-204) | Cloud certification | 308 |
| Azure Fundamentals | Cloud certification | 305 |
| Azure Security Technologies | Cloud certification | 288 |
| DevOps: CI and Deployment | DevOps tools | 266 |
| AWS SysOps / CloudOps | Cloud certification | 181 |
| AWS Developer Associate | Cloud certification | 179 |
| Kubernetes for Beginners | DevOps tools | 173 |
| Terraform for Beginners | DevOps tools | 147 |
| Linux for Beginners | DevOps tools | 145 |
| Microsoft DevOps Solutions (AZ-400) | Cloud certification | 106 |
| Google Cloud Associate Engineer | Cloud certification | 93 |
| Google Cloud Professional Architect | Cloud certification | 93 |
| Git for Beginners | DevOps tools | 71 |
| AWS Cloud Practitioner | Cloud certification | 69 |
| Ansible for Beginners | DevOps tools | 30 |
| Docker Swarm for Beginners | DevOps tools | 24 |
| Google Cloud Digital Leader | Cloud certification | 9 |
| Terraform Associate (exam) | Cloud certification | 8 |

## Principles for any change

- **Build for the DevOps and cloud audience first.** New courses, paths, homepage
  sections and emails should serve them before adding more AI courses.
- **Only show what exists.** No empty paths, empty categories, links to pages
  that bounce to login, or mock-ups of courses that can't be taken.
- **Every claim must be true and traceable.** One learner count from the
  database everywhere; reviews tied to real people and the course shown;
  a named instructor instead of "Admin".
- **AI courses keep guided labs** on real tools with the learner's own account.
  In-browser practice labs (`frontend/src/lib/sim`) are for tools that can be
  simulated faithfully: Docker now, Kubernetes, Linux and Git next.
- **Courses stay free.** Monetise later with add-ons (mock exams, graded
  projects), never a wall in front of learning.

## Roadmap

### Days 1 to 30: fix and relaunch

Done when the Docker course is live and the first email is out.

- [ ] Launch Docker: Zero to Pro (skeleton is live as coming soon: `backend/app/scripts/create_docker_zero_to_pro.py`; videos pending)
- [ ] Email all 1,690 newsletter contacts (welcome legacy students back; every course is now free)
- [ ] Real instructor profile (name, photo, short bio, YouTube link) on every course instead of "Admin"
- [ ] Hide empty learning paths (6 of 9 show 0 courses), empty footer categories (Cloud, DevOps, Security, Kubernetes) and the cart icon
- [ ] One true learner count, computed from the database (hero says 5,000+, footer says 10K+)
- [ ] Verify or remove: alumni logos, "4.8 from 230+ Google reviews", generic testimonials
- [ ] Replace the homepage mock-up ("Cloud Fundamentals") and sample certificate ("Docker for Beginners") with a real course
- [ ] New homepage title and description (still "Live Online Training … career support")
- [ ] 301-redirect old WordPress URLs (`/location/...` training pages 404 but still get visits)
- [ ] "Share on WhatsApp" on course pages and the Notify me success screen

### Days 31 to 60: build the DevOps core

Done when 3 DevOps courses are live in one path.

- [ ] Kubernetes for Beginners (with a practice-lab warm-up)
- [ ] Linux for Beginners (with a practice-lab warm-up)
- [ ] DevOps Foundations path: Linux → Git → Docker → Kubernetes → Terraform
- [ ] "Coming soon" row in the catalog with Notify me for all coming-soon courses
- [ ] Certificate "Add to LinkedIn" and share buttons
- [ ] 60 to 90 second course trailers (cut from YouTube) on course pages; link YouTube videos to course pages with UTM tags
- [ ] Cache public pages (time to first byte is 0.65 to 1.7 s today)
- [ ] Ask learners who finish a course for a written review; show the course's own reviews on its page

### Days 61 to 90: grow and certify

Done when a certification-prep course is live and reviews show on course pages.

- [ ] Terraform for Beginners and Git for Beginners
- [ ] One certification-prep course: AZ-104 or AWS Solutions Architect
- [ ] "Start here" quiz on the homepage (goal, experience, time → recommended course or path)
- [ ] Public learner wall of certificates and projects (with permission)
- [ ] One practical blog post per course (the blog has 3 posts)
- [ ] Decide the 9 AI drafts (merge into AI for Beginners / AI Builder, or drop); reposition Prompting for Professionals (0 enrollments)
- [ ] Test one paid add-on (e.g. mock exams)

### Also worth deciding

- Legacy students enrolled in coming-soon courses (e.g. 266 in DevOps CI/CD) still open its lesson pages. If the old videos exist, publish them as "classic" editions instead of coming soon.
- The landing pop-up asks for notifications after 3 seconds; asking on the second page view or after a lesson may convert better.
- A lead magnet (for example a free "DevOps Roadmap" PDF for an email).
