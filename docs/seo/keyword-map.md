# Keyword map: one search job per page (SEO-09)

Each page targets one search phrase, so our own pages don't compete with each other and Google can tell them apart.
Plan: BLUEPRINT "SEO strategy" (v84 and later). The leader course of a topic gets the broad phrase; every other page
gets a narrower one and links to the leader.

**Rules for every page**

- The search title starts with the phrase; about 40 characters (the site adds " | WebMagic Informatica").
- The description is 150–160 characters, a full sentence first, and says what is different about this page.
- One exam has up to three pages, and each has its own job:
  - **course** → "<code> course" / "<code> training": learning it, with labs;
  - **certification page** → "<code> exam": what the exam is, its topics, fee, length, how to prepare;
  - **mock test** → "<code> practice test" / "<code> questions".
- Two pages for the same exam are one too many: the older one redirects to the one with the mock test (AUD-06, #440).

## Azure (leader: Azure Foundation, decided 24 Dec)

| Page | Search phrase | Status 24 Dec |
|---|---|---|
| `/courses/azure-foundation` | Azure course, Azure training with hands-on labs | title done (SEO-05); description stops claiming AZ-104 with wm-content #106 |
| `/learning-paths/azure-cloud-path` | Azure learning path, Azure certification path | title "Microsoft Azure Learning Path" (SEO-22, not "courses": that is Azure Foundation's); Azure Foundation first (PATH-05) |
| `/courses/microsoft-azure-fundamentals` | AZ-900 course | title starts "Azure Fundamentals (AZ-900) Exam Prep Course": good |
| `/certifications/azure-fundamentals-az-900` | AZ-900 exam | facts filled; title lacks "exam" (SEO-23) |
| `/mock-tests/azure-fundamentals-az-900` | AZ-900 practice test | good |
| `/courses/microsoft-certified-azure-administrator-associate` | AZ-104 course | good title; Google crawled it and left it out (24 Dec): recheck after the cert page fix |
| `/certifications/azure-administrator-az-104` | AZ-104 exam | was empty; facts filled 24 Dec (SEO-20); title lacks "exam" (SEO-23) |
| `/mock-tests/azure-administrator-az-104` | AZ-104 practice test | good |
| `/courses/microsoft-certified-azure-developer-associate` | AI-200 course | good |
| `/courses/microsoft-azure-architect-design` | AZ-305 course | good |
| `/certifications/azure-solutions-architect-expert-az-305` | AZ-305 exam | the duplicate page redirects here (#440); title has no "AZ-305" (SEO-23) |
| `/courses/microsoft-azure-security-technologies` | SC-500 course (AZ-500 successor) | good |
| `/courses/designing-and-implementing-microsoft-devops-solutions` | AZ-401 course (AZ-400 successor) | good |
| `/courses/azure-ai-fundamentals-ai-901-exam-prep` | AI-901 course | good |
| `/courses/azure-ai-apps-and-agents-developer-ai-103-exam-prep` | AI-103 course | good |

## All topics (decided 25 Dec, SEO-09)

Leaders as in BLUEPRINT v92: the topic's beginner course owns "<topic> course"; exam courses own "<code> course";
a path made mostly of exam courses owns "<topic> certification" (title "… Certification Path", SEO-25), the others
"<topic> learning path". Course titles below are the search titles (wm-content `page.seo_title`, ≤ about 40
characters so Google shows them whole after " | WebMagic Informatica").

| Topic | Leader course → search phrase | Path page → search phrase | Exam courses |
|---|---|---|---|
| AWS | `aws-foundation` "AWS Course for Beginners with Labs" → AWS course, AWS training | `/learning-paths/aws` "AWS Certification Path" → AWS certification, AWS certification course (Google showed the homepage for these: 1,009 impressions, position 7) | each its code: CLF-C02, SAA-C03, DVA-C03, SOA-C03, SAP-C03, DOP-C02, AIF-C01, AIP-C01, SCS-C03 |
| Azure | `azure-foundation` (above) | "Microsoft Azure Certification Path" → Azure certification path | as above |
| Google Cloud | `google-cloud-foundation` "Google Cloud Course with Hands-On Labs" → Google Cloud course | "Google Cloud Certification Path" → Google Cloud certification | Digital Leader, ACE, PCA, DevOps Engineer, Generative AI Leader, Agentic Architect |
| Kubernetes | `kubernetes-for-beginners` "Kubernetes Course with Hands-On Labs" → Kubernetes course | "Kubernetes and Containers Certification Path" → Kubernetes certification | KCNA, CKA, CKAD, CKS, CAPA |
| Docker | `docker-zero-to-pro` "Docker Course with Hands-On Labs" → Docker course | (starts the Kubernetes path) | – |
| DevOps | no single course: the **path** owns "DevOps course" | "DevOps Learning Path" → DevOps course online, DevOps learning path; the old "devops-training-online" classroom page (position 6 for "devops training online") now forwards here (SEO-24) | – |
| Linux | `linux-for-beginners` "Linux Course for Beginners with Labs" → Linux course | (in the DevOps path) | LFCS |
| Terraform | `terraform-for-beginners` "Terraform Course with Hands-On Labs" → Terraform course | (in the DevOps path) | Terraform Associate (mock test), Vault Associate |
| AI | `ai-for-beginners` "AI Course for Beginners, No Coding Needed" → AI course for beginners | "Generative AI Learning Path" → generative AI learning path; the career path `generative-ai-engineer` keeps "AI engineer course" (position 10 today) | AWS AIF-C01, AI-901, AI-103, Google Generative AI Leader |
| Security | `devsecops-secure-the-pipeline` "DevSecOps Course: Secure CI/CD" → DevSecOps course | – | SCS-C03, CKS, SC-500, GH-500 |
| Cloud basics | `cloud-computing-fundamentals` "Cloud Computing Course for Beginners" → cloud computing course | – | – |
| Python | `intro-to-python` "Python Course for Cloud, DevOps and AI" → Python for DevOps | – | – |
| Networking | `networking-for-cloud-and-devops` "Networking Course for Cloud and DevOps" → networking for DevOps | – | – |
| GitHub | `git-for-beginners` (text unchanged: the GitHub courses are not edited) | "GitHub Learning Path" | GH-900, GH-200, GH-300, GH-500, GH-100 |

**The 60% line:** GitHub has 5 exam courses of 9 (56%), so it stays "GitHub Learning Path"; one more GitHub exam course would turn it into "GitHub Certification Path". Kubernetes' title (44 characters) is cut short in Google; acceptable.

**Known overlap left as is:** "CI/CD with GitHub Actions | Course and GH-200 Prep" also claims GH-200, which the GH-200
course owns. It is one of the GitHub courses, which are not edited (brief, 22 Dec); waiting on the owner (Y-51).
