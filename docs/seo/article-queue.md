# Article queue (SEO-28)

One search article a day. The daily writer (cloud scheduled task "Daily SEO article") takes the **first row
marked `todo`**, writes it by [`article-brief.md`](article-brief.md), appends it to
`backend/app/scripts/data/seo_blog_posts.json` with the next free `publish_on` date, and changes the row's
status to that date. The "Publish the day's article" workflow puts it live at 9:00 IST on that date.

Rules for this list: one search phrase per row; phrases people in India really search; never two rows for the
same phrase; the main page is where the article sends readers (check it exists and is live before writing; if
it's gone or Coming soon, use the topic's path page). Add rows at the end; reorder only `todo` rows.

| # | Slug | Search phrase | Main page to link | Status |
|---|---|---|---|---|
| 1 | devops-roadmap-2027 | devops roadmap 2027 | /learning-paths/devops | 2027-01-01 |
| 2 | devops-course-syllabus | devops course syllabus | /learning-paths/devops | 2027-01-01 |
| 3 | aws-certification-path | aws certification path | /learning-paths/aws, /courses/aws-foundation | 2027-01-02 |
| 4 | cka-exam-questions | cka exam questions | /courses/cka-exam-prep, /mock-tests/kubernetes-cka | 2027-01-03 |
| 5 | az-104-study-plan | az-104 study plan | /courses/microsoft-certified-azure-administrator-associate, /mock-tests/azure-administrator-az-104 | 2027-01-04 |
| 6 | terraform-associate-004 | terraform associate 004 | /courses/hashicorp-certified-terraform-associate, /mock-tests/hashicorp-terraform-associate | 2027-01-05 |
| 7 | how-to-become-devops-engineer-india | how to become a devops engineer in india | /learning-paths/devops | 2027-01-06 |
| 8 | aws-cloud-practitioner-exam-guide | aws cloud practitioner exam (CLF-C02) | /courses/aws-certified-cloud-practitioner, /mock-tests/aws-certified-cloud-practitioner | 2027-01-07 |
| 9 | docker-interview-questions | docker interview questions | /courses/docker-zero-to-pro | todo |
| 10 | az-900-study-plan | az-900 study plan | /courses/microsoft-azure-fundamentals, /mock-tests/azure-fundamentals-az-900 | todo |
| 11 | kubernetes-interview-questions | kubernetes interview questions | /courses/kubernetes-for-beginners | todo |
| 12 | saa-c03-study-plan | saa-c03 study plan | /courses/aws-certified-solutions-architect-associate, /mock-tests/aws-solutions-architect-associate | todo |
| 13 | linux-commands-for-devops | linux commands for devops | /courses/linux-for-beginners | todo |
| 14 | cloud-architect-course-what-to-learn | cloud architect course | /learning-paths/cloud-solutions-architect | todo |
| 15 | terraform-interview-questions | terraform interview questions | /courses/terraform-for-beginners | todo |
| 16 | aws-vs-azure-vs-google-cloud | aws vs azure vs google cloud for beginners | /courses/cloud-computing-fundamentals | todo |
| 17 | devops-interview-questions-freshers | devops interview questions for freshers | /learning-paths/devops | todo |
| 18 | sc-500-exam-guide | sc-500 exam | /courses/microsoft-azure-security-technologies, /certifications/cloud-and-ai-security-engineer-sc-500 | todo |
| 19 | ckad-exam-questions | ckad exam questions | /mock-tests/kubernetes-ckad, /courses/kubernetes-for-beginners | todo |
| 20 | google-cloud-ace-study-plan | google associate cloud engineer study plan | /mock-tests/google-cloud-associate-cloud-engineer, /courses/google-cloud-foundation | todo |
| 21 | kubernetes-roadmap | kubernetes roadmap | /learning-paths/docker-container-orchestration-path | todo |
| 22 | docker-vs-kubernetes | docker vs kubernetes | /courses/docker-zero-to-pro, /courses/kubernetes-for-beginners | todo |
| 23 | aws-ai-practitioner-exam-guide | aws ai practitioner exam (AIF-C01) | /courses/aws-certified-ai-practitioner-exam-prep, /mock-tests/aws-certified-ai-practitioner | todo |
| 24 | az-305-study-plan | az-305 study plan | /courses/microsoft-azure-architect-design, /mock-tests/azure-solutions-architect-expert-az-305 | todo |
| 25 | gitops-argo-cd-tutorial | argo cd tutorial | /courses/gitops-with-argo-cd | todo |
| 26 | prometheus-grafana-tutorial | prometheus and grafana tutorial | /courses/observability-prometheus-grafana-opentelemetry | todo |
| 27 | devsecops-roadmap | devsecops roadmap | /courses/devsecops-secure-the-pipeline | todo |
| 28 | python-for-devops | python for devops | /courses/intro-to-python | todo |
| 29 | networking-basics-for-cloud | networking basics for cloud engineers | /courses/networking-for-cloud-and-devops | todo |
| 30 | terraform-vs-ansible | terraform vs ansible | /courses/terraform-for-beginners | todo |
| 31 | devops-vs-sre-vs-platform-engineering | devops vs sre vs platform engineering | /courses/platform-engineering-and-sre | todo |
| 32 | generative-ai-roadmap | generative ai roadmap for beginners | /learning-paths/ai, /courses/ai-for-beginners | todo |
| 33 | how-to-become-cloud-engineer-india | how to become a cloud engineer in india | /courses/cloud-computing-fundamentals | todo |
| 34 | az-104-exam-questions | az-104 exam questions | /mock-tests/azure-administrator-az-104 | todo |
| 35 | aws-free-tier-projects-for-beginners | aws projects for beginners | /courses/aws-foundation | todo |
