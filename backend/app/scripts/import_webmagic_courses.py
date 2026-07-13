"""One-off import of the legacy WebMagic Informatica course catalog
(scraped from https://webmagicinformatica.com/courses/<slug>/) into the
new LMS's Course/Section/Lesson tables.

Lesson bodies are placeholders — the old site only exposed lesson titles
and durations, not real video URLs or lesson text. Re-run is safe: courses
are matched and skipped by slug.

Usage: docker compose exec backend python -m app.scripts.import_webmagic_courses
"""

import asyncio

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus, Lesson, LessonType, Section, SectionLesson
from app.models.user import User

PLACEHOLDER_BODY = "<p>Content migration pending — imported from legacy WebMagic Informatica site.</p>"

IMPORT_INSTRUCTOR_EMAIL = "instructor@example.com"


def L(title: str, minutes: int | None = None) -> dict:
    return {"title": title, "duration_seconds": minutes * 60 if minutes else None}


COURSES = [
    {
        "title": "Docker For Beginners",
        "slug": "docker-for-beginners",
        "description": "Docker is a tool designed to make it easier to create, deploy, and run applications by using containers.",
        "price": 0,
        "sections": [
            ("Introduction", [
                L("Container Overview", 10),
                L("Installing Docker on Linux", 3),
                L("Other Options To Do Labs", 2),
                L("Docker Architecture", 4),
            ]),
            ("Docker Basic Commands", [
                L("Running your first container", 8),
                L("Inspect & Debugging Command", 3),
                L("Run Commands", 8),
                L("Helpful Commands", 3),
            ]),
            ("Docker Images", [
                L("Docker Image Overview", 4),
                L("Writing Dockerfile & Building Container Image", 7),
                L("Pushing image to Docker Hub", 3),
                L("Best Practice To Build Image", 3),
            ]),
            ("Docker Network", [
                L("Docker Network Overview", 8),
                L("Network Commands", 10),
            ]),
            ("Docker Storage", [
                L("Docker Storage Overview", 6),
                L("Storage Commands", 9),
            ]),
            ("Other Important Stuff", [
                L("Docker EntryPoint Overview"),
                L("[LAB] Working with EntryPoint Script"),
            ]),
            ("Docker Compose", [
                L("What is Docker Compose", 2),
                L("Using Docker Compose To Build Application", 5),
            ]),
        ],
    },
    {
        "title": "Docker Swarm For Beginners",
        "slug": "docker-swarm-for-beginners",
        "description": "A comprehensive exploration of container orchestration using Docker Swarm, enabling participants to manage and scale containerized applications across clustered systems.",
        "price": 0,
        "sections": [
            ("Introduction to Containerization and Docker", [
                L("1.0 - What is containerization", 10),
                L("1.1 - Docker architecture", 4),
                L("1.2 - Basic Docker commands", 8),
            ]),
            ("Getting Started with Docker Swarm", [
                L("2.0 - What is Docker Swarm", 2),
                L("2.1 - Docker Swarm Architecture", 2),
                L("2.2 - Setting up a Docker Swarm Cluster", 5),
                L("2.3 - Understanding Services & Tasks", 2),
            ]),
            ("Deploying and Managing Containerized Applications", [
                L("3.0 - Creating Docker Services for Applications", 5),
                L("3.1 - Scaling and Scheduling services", 4),
                L("3.2 - Service Discovery and Networking in Swarm", 4),
                L("3.3 - Docker Compose for Swarm", 4),
            ]),
            ("Test Section", [
                L("4.0 - Test Lesson"),
            ]),
        ],
    },
    {
        "title": "Linux For Beginners",
        "slug": "linux-for-beginners",
        "description": "A foundational course introducing the Linux operating system: Linux fundamentals, distributions, file systems, permissions, and processes.",
        "price": 0,
        "sections": [
            ("Introduction", [
                L("What is Linux?", 6),
                L("Various Options to Run Linux", 2),
                L("Install WSL & Ubuntu on Windows 11", 2),
                L("Creating Ubuntu Server on Cloud"),
            ]),
            ("The Command Line", [
                L("Introduction to the Shell", 5),
                L("Getting Started with Shell", 5),
                L("Getting help with commands", 2),
            ]),
            ("File Permissions and Ownership", [
                L("File System Overview", 5),
                L("Working with Linux File System Permission", 5),
                L("Working with Vim", 6),
            ]),
            ("Software & System Management", [
                L("Software Management in Linux", 5),
                L("Installing software from repositories", 3),
                L("Checking and Adding Repositories", 2),
                L("Installing an Application from a Downloaded Package", 2),
                L("Working on System Configuration and Maintenance", 7),
                L("Working with Cron Jobs", 4),
            ]),
            ("Networking & Security Basics", [
                L("Networking in the Linux", 3),
                L("Configuring Network Interfaces", 7),
                L("Working with Network Security", 3),
                L("Remote Access with SSH", 2),
                L("File Transfer over the Network", 3),
                L("Downloading files in Linux", 3),
                L("Key-based Authentication for SSH", 3),
            ]),
            ("Scripting", [
                L("Introduction to Shell Scripting", 4),
                L("Writing Basic Shell Scripts", 6),
            ]),
        ],
    },
    {
        "title": "Ansible For Beginners",
        "slug": "ansible-for-beginners",
        "description": "A comprehensive introduction to Ansible, a powerful open-source automation tool covering IT orchestration, configuration management, and application deployment.",
        "price": 0,
        "sections": [
            ("Introduction", [
                L("What is Configuration Management", 6),
                L("Ansible Overview", 5),
                L("Ansible Architecture", 3),
            ]),
            ("Setting Up Ansible", [
                L("Installing Ansible on a Control Machine", 2),
                L("Configuring Inventory File", 7),
                L("Configuring Ansible Configuration File", 4),
                L("Ansible Module Overview", 4),
                L("Working with Ansible Module & Ad Hoc Command", 3),
            ]),
            ("Ansible Playbook", [
                L("Ansible Playbook Overview", 2),
                L("Writing & Running Ansible Playbook", 8),
                L("Installing Apache Web Server & PHP using Playbook", 4),
                L("Configuring PHP & Application using Playbook", 4),
                L("Jinja2 Overview", 2),
                L("Configuring HTTPD Load Balancer with Dynamic Configuring", 6),
                L("Congregating Ansible Playbook", 2),
            ]),
            ("Handler, Tags & Variables", [
                L("Service Handlers Overview", 1),
                L("Using Service Handlers in Playbook", 3),
                L("Variables Overview", 3),
                L("Using Variables in Playbook", 2),
                L("Working with Check Mode", 1),
                L("Working with Tags", 2),
                L("Working with Prompts", 2),
            ]),
            ("Ansible Vault", [
                L("Ansible Vault Overview", 2),
                L("Working with Ansible Vault", 3),
            ]),
            ("Ansible Roles", [
                L("Ansibles Roles Overview"),
                L("Configuring MySQL on a Linux Machine using Roles"),
            ]),
        ],
    },
    {
        "title": "Kubernetes For Beginners",
        "slug": "kubernetes-for-beginners",
        "description": "Container orchestration and revolutionizing your approach to deploying and managing applications — from container fundamentals through Kubernetes architecture, cluster setup, workloads, networking, and storage.",
        "price": 0,
        "sections": [
            ("Introduction", [
                L("Container Overview", 5),
                L("Container Orchestration Overview", 5),
                L("Kubernetes Architecture", 5),
            ]),
            ("Setting Up a Kubernetes Cluster", [
                L("Kubernetes Cluster Setup Options", 5),
                L("Creating a Local Kubernetes Using Minikube", 4),
                L("Deploying an EKS Cluster", 3),
                L("Deploying an AKS Cluster", 4),
                L("Deploying a GKE Cluster", 3),
                L("Play with Kubernetes", 3),
                L("Connecting to Kubernetes Cluster Using Kubectl", 6),
            ]),
            ("Kubernetes Workload Core Concepts", [
                L("Workload Overview", 4),
                L("Creating a Pod", 3),
                L("Creating a Pod with YAML", 5),
                L("Workload Management in Kubernetes", 11),
                L("Creating a Deployment", 6),
                L("Scaling Pods with Deployment", 3),
                L("Rolling Update & Rolling Back with Deployment", 4),
                L("Creating a StatefulSet", 3),
                L("Creating a DaemonSet", 3),
                L("Creating a Job & CronJob", 5),
                L("Namespaces Overview", 2),
                L("Working with Namespaces", 3),
                L("ConfigMaps & Secrets Overview", 4),
                L("Working with ConfigMaps", 5),
                L("Working with Secrets", 4),
            ]),
            ("Kubernetes Networking Core Concepts", [
                L("Kubernetes Networks Basics", 5),
                L("Creating a ClusterIP", 7),
                L("Exposing Workload Using NodePort", 4),
                L("Exposing Workload Using LoadBalancer", 3),
            ]),
            ("Kubernetes Storage Core Concepts", [
                L("Kubernetes Storage Basics", 6),
                L("Creating Storage for Workload", 4),
            ]),
            ("Real-World Examples and Case Studies", [
                L("Deploying WordPress and MySQL with Persistent Volumes"),
            ]),
        ],
    },
    {
        "title": "Terraform For Beginners",
        "slug": "terraform-for-beginners",
        "description": "Gain a solid understanding of Terraform's core concepts and functionalities through hands-on exercises.",
        "price": 0,
        "sections": [
            ("Introduction", [
                L("What is Infrastructure as Code", 5),
                L("Introduction to Terraform", 5),
                L("Installation and setup of Terraform on Amazon Linux", 2),
                L("Installation and setup of Terraform on Windows", 2),
            ]),
            ("Understanding Terraform Basics", [
                L("Write Terraform Configuration", 5),
                L("Getting started: Creating EC2 with Terraform", 10),
                L("Terraform variables", 6),
                L("Working with Variables", 7),
                L("Managing Resources using Terraform", 3),
                L("Destroying Resource using Terraform", 2),
            ]),
            ("Terraform State Management", [
                L("Understanding Terraform state", 3),
                L("Working with Terraform State", 6),
            ]),
            ("Terraform Modules", [
                L("Understanding Terraform Module", 4),
                L("Creating a Terraform Module", 5),
                L("Using a Terraform Module", 5),
            ]),
            ("Terraform Workspaces", [
                L("Understanding workspaces", 2),
                L("Creating and managing workspaces", 9),
            ]),
            ("Real-world Examples and Case Studies", [
                L("Deploy serverless applications with AWS Lambda and API Gateway"),
                L("Provision an EKS cluster"),
                L("Manage Azure Virtual Machine Scale Sets with Terraform"),
                L("Write a Review"),
            ]),
        ],
    },
    {
        "title": "Git For Beginners",
        "slug": "git-for-beginners",
        "description": "A comprehensive course empowering learners to master version control, suitable for those with minimal prior experience in this domain.",
        "price": 0,
        "sections": [
            ("Introduction to Version Control Systems and Git", [
                L("Overview Of Version Control Systems", 7),
                L("Introduction To Git", 5),
                L("Installing Git on different platforms", 3),
                L("Configuring Git and setting up user information"),
            ]),
            ("Git Basics", [
                L("Understanding the Git workflow", 2),
                L("Creating a new Git repository"),
                L("Tracking changes with Git: staging and committing"),
                L("Ignoring files with .gitignore"),
            ]),
            ("Working with Branches", [
                L("Introduction to Branches and Their Importance", 9),
                L("Creating and switching branches"),
                L("Merging branches", 2),
                L("Resolving merge conflicts"),
            ]),
            ("Collaborating with Git", [
                L("Introduction To Remote Repo"),
                L("Pushing Changes to Remote Repo", 7),
            ]),
            ("Advanced Git Concepts", [
                L("Git tags: creating and managing releases"),
                L("Git stash: temporarily saving changes"),
                L("Undoing changes with Git"),
            ]),
        ],
    },
    {
        "title": "Designing and Implementing Microsoft DevOps Solutions",
        "slug": "designing-and-implementing-microsoft-devops-solutions",
        "description": "Develop an instrumentation strategy; develop a Site Reliability Engineering (SRE) strategy; develop a security and compliance plan; manage source control; facilitate communication and collaboration; define and implement continuous integration; and define and implement a continuous delivery and release management strategy.",
        "price": 8000,
        "sections": [
            ("Introduction", [
                L("Introduction Azure DevOps Expert Certification", 4),
                L("DevOps Overview", 5),
                L("Azure DevOps Overview", 5),
                L("Azure DevOps Service Pricing", 3),
                L("[LAB] Buying a Domain Name for Entra ID", 4),
                L("[LAB] Creating a Microsoft Account", 6),
                L("Microsoft Entra Overview", 2),
                L("[LAB] Mapping Custom Domain to Entra ID", 4),
                L("[LAB] Creating Users in Entra ID", 1),
                L("Understanding Azure DevOps Resource Hierarchy", 5),
                L("[LAB] Creating an Azure DevOps Organization", 2),
                L("[LAB] Creating an Azure DevOps Project", 3),
                L("Understanding Permission in Azure DevOps", 7),
                L("[LAB] Adding Users to Azure DevOps Organization", 3),
                L("[LAB] Working with Azure DevOps Permission", 2),
            ]),
            ("Planning, Communication & Collaboration", [
                L("Section Introduction", 3),
                L("Traditional Approach", 2),
                L("Modern Approach", 7),
                L("Azure Boards Overview", 5),
                L("[LAB] Exploring Azure Board", 3),
                L("[LAB] Creating Product Backlog & Task", 6),
                L("[LAB] Working with Sprint", 3),
                L("[LAB] Organizing Items in Kanban Board", 2),
                L("[LAB] Creating Feature & Epic", 3),
                L("[LAB] Exploring Azure Board Reports", 2),
                L("[LAB] Creating Queries for Advanced Filtering", 4),
                L("[LAB] Integrating Azure DevOps Board & Slack", 10),
                L("Azure DevOps Wikis Overview", 3),
                L("[LAB] Exploring Azure DevOps Wiki", 2),
            ]),
            ("Source Control Management", [
                L("Section Introduction", 3),
                L("[COURSE] Complete Git for Beginner Course", 90),
                L("Azure Repos Overview", 5),
                L("[LAB] Pushing Commits to Azure Repos", 4),
                L("[LAB] Creating a Pull Request in Azure Repos", 3),
                L("[LAB] Implementing Repos & Branch Policy", 5),
                L("[LAB] Azure Repos Security", 2),
                L("[LAB] Working with Azure Repos from Visual Studio", 1),
                L("[LAB] Creating your First Azure DevOps Pipeline", 8),
            ]),
            ("Continuous Integration", [
                L("Continuous Integration Overview", 5),
                L("Azure DevOps Pipelines Overview", 9),
                L("Requesting Parallelism for New Azure DevOps Account", 3),
                L("Application Build Overview", 3),
                L("[LAB] Creating & Building Dotnet Webapp Application", 3),
                L("[LAB] Creating your First Azure DevOps Pipeline", 8),
                L("[LAB] Using Pipeline Task Editor", 4),
                L("[LAB] What is Azure DevOps Market place", 4),
                L("Microsoft Hosted Agent Overview", 4),
                L("Self-hosted Agents Overview", 3),
                L("[LAB] Deploying & Registering Self Hosted Agents", 10),
                L("Software Testing Overview", 3),
                L("Source Vulnerabilities Overview", 2),
                L("[LAB] Implementation Source Vulnerabilities Scanning using Mend Bolt", 5),
                L("Unit Testing Overview", 4),
                L("[LAB] Adding Unit test to application", 3),
                L("[LAB] Running Unit testing in Pipeline", 5),
                L("Static Code Analysis Overview", 3),
                L("[LAB] Implementing Static Code Analysis with SonarQube in Pipeline", 11),
                L("[LAB] Using Azure DevOps Pipeline with GitHub", 2),
                L("[LAB] Running parallel job", 2),
                L("[LAB] Integrating Pipeline & Slack", 4),
                L("Jenkins Overview", 4),
                L("[LAB] Creating a build pipeline using Jenkins and Azure Repos", 6),
                L("GitHub Actions Overview", 3),
                L("[LAB] Creating a CI pipeline using GitHub Actions", 3),
            ]),
            ("Continuous Deployment", [
                L("Continuous Deployment Overview", 3),
                L("[LAB] Manually deploying application Azure Web App", 5),
                L("Azure Release Pipelines Overview", 3),
                L("[LAB] Deploy to App Service using Azure Release Pipelines", 11),
                L("[LAB] Understanding a Multi-stage Release Pipeline", 2),
                L("Approvals & Gates Overview", 2),
                L("[LAB] Implementing Approvals in Release Pipeline", 2),
                L("[LAB] Implementing Gate with Work Item Query in Release Pipeline", 4),
                L("Deployment Group Overview", 1),
                L("[LAB] Deploying Application to VM using Deployment Group in Release Pipeline", 13),
                L("[LAB] Release Pipeline for Deploying Applications with Database Integration", 21),
                L("[LAB] Associating Release Pipeline with Work item", 2),
                L("[COURSE] Complete Docker for Beginner Course", 120),
                L("[LAB] Creating Build Pipeline To Build And Push Docker Image", 8),
                L("[LAB] Creating Release Pipeline to Deploy Container to Azure Container Instance", 7),
                L("[COURSE] Complete Kubernetes for Beginner Course", 120),
                L("[LAB] Building & Releasing a Microservices App to Kubernetes using Pipeline", 27),
            ]),
            ("IaC & Configuration Management", [
                L("What is IaC", 5),
                L("ARM Template Overview", 3),
                L("[LAB] Deploying App Service using ARM Template", 5),
                L("[LAB] IaC Pipeline using ARM Template", 9),
                L("[COURSE] Complete Terraform for Beginner Course", 120),
                L("[LAB] Deploying Azure Resource using Terraform", 3),
                L("[LAB] Using Terraform in Pipeline", 12),
                L("What is Configuration Management", 5),
                L("Azure Automation Account Overview", 4),
                L("Ansible Overview", 1),
                L("[LAB] Running Ansible playbook with Azure DevOps Pipelines", 13),
            ]),
            ("Package Management", [
                L("Package Management Overview", 3),
                L("[LAB] Creating, Publish & Consume a Package from NuGet", 8),
                L("Azure Artifact Overview", 4),
                L("[LAB] Publish package to Azure Artifact", 6),
                L("[LAB] Downloading Packages from Azure Artifact", 5),
            ]),
            ("Test Management", [
                L("Azure DevOps Test Plans Overview", 5),
                L("[LAB] Creating a Test Plan", 5),
                L("[LAB] Executing a Test Plan", 2),
                L("Selenium Overview", 2),
            ]),
            ("Develop a Security & Compliance Plan", [
                L("Azure Key Vault Overview", 3),
                L("[LAB] Storing Variable in Key Vault using in Pipeline"),
            ]),
            ("Implementation an Instrumentation Strategy", [
                L("Azure Monitor Overview", 5),
                L("[LAB] Creating an Azure Monitor Alert", 4),
                L("[LAB] Working with Log analytics workspace", 6),
                L("Application Insights Overview", 5),
                L("[LAB] Exploring Application Insights", 8),
            ]),
            ("Practice Exam", [
                L("Practice Exam 2", 180),
                L("Practice Exam 3", 180),
                L("Practice Exam 4", 180),
                L("Practice Exam 5", 180),
            ]),
            ("Miscellaneous", [
                L("Generate Azure DevOps Course Completion Certificate", 10),
            ]),
        ],
    },
    {
        "title": "Microsoft Azure Fundamentals",
        "slug": "microsoft-azure-fundamentals",
        "description": "Describe cloud concepts; core Azure services; core solutions and management tools on Azure; general security and network security features; identity, governance, privacy, and compliance features; and Azure cost management and Service Level Agreements.",
        "price": 8000,
        "sections": [
            ("Cloud Concepts", [
                L("Introduction to Azure Fundamentals"),
                L("Fundamental Azure Concepts"),
            ]),
            ("Core Azure Services", [
                L("Core Azure Architectural Components"),
                L("Core Azure Workload Products"),
                L("Azure Networking Services"),
                L("Azure Storage Services"),
                L("Azure Database Services"),
            ]),
            ("Core Solutions and Management Tools", [
                L("Choose the Best Azure IoT Service"),
                L("Choose the Best AI Service"),
                L("Choose the Best Azure Serverless Technology"),
                L("Choose the Best Tools with DevOps and GitHub"),
                L("Choose the Best Management Tools"),
                L("Choose the Best Azure Monitoring Service"),
            ]),
            ("General Security and Network Security Features", [
                L("Security Tools and Features"),
                L("Secure Network Connectivity"),
            ]),
            ("Identity, Governance, Privacy, and Compliance Features", [
                L("Core Azure Identity Services"),
                L("Azure Governance Methodologies"),
                L("Privacy, Compliance, and Data Protection Standards"),
            ]),
            ("Azure Pricing and Lifecycle", [
                L("Planning and Cost Management"),
                L("Azure SLAs and Service Lifecycles"),
            ]),
            ("Practice Exams", [
                L("Practice Exam 1", 75),
                L("Practice Exam 2", 75),
                L("Practice Exam 3", 75),
                L("Practice Exam 4", 75),
                L("Practice Exam 5", 75),
                L("Practice Exam 6", 75),
            ]),
        ],
    },
    {
        "title": "Microsoft Certified Azure Administrator Associate",
        "slug": "microsoft-certified-azure-administrator-associate",
        "description": "Azure cloud platform training including Azure architecture, infrastructure and cloud solutions. Managing and implementing virtual networks in Azure and Azure Active Directory.",
        "price": 8000,
        "sections": [
            ("Identity", [
                L("Azure Active Directory"),
                L("AD DS vs Azure Active Directory"),
                L("Azure AD Join"),
                L("Self-Service Password Reset"),
                L("Managing User Accounts"),
                L("Managing Multiple Directories"),
            ]),
            ("Governance and Compliance", [
                L("Subscriptions and Accounts"),
                L("Azure Subscriptions"),
                L("Cost Management"),
                L("Azure Policy"),
                L("Role-Based Access Control"),
                L("Role Definitions"),
                L("Azure RBAC Roles vs Azure AD Roles"),
            ]),
            ("Azure Administration", [
                L("Resource Manager"),
                L("Terminology"),
                L("Resource Groups"),
                L("Resource Manager Locks"),
                L("Azure Cloud Shell"),
                L("Azure PowerShell and CLI"),
                L("Azure CLI"),
                L("ARM Templates"),
            ]),
            ("Virtual Networking", [
                L("Azure Networking Components"),
                L("IP Addressing"),
                L("Network Security Groups"),
                L("Azure Firewall"),
                L("Azure DNS"),
            ]),
            ("Intersite Connectivity", [
                L("VNet Peering"),
                L("VPN Gateway Connections"),
                L("VPN High Availability Scenarios"),
                L("ExpressRoute Connections"),
                L("Virtual WANs"),
            ]),
            ("Network Traffic Management", [
                L("Network Routing and Endpoints"),
                L("Service Endpoints"),
                L("Private Link"),
                L("Azure Load Balancer"),
                L("Azure Application Gateway"),
            ]),
            ("Azure Storage", [
                L("Storage Accounts"),
                L("Replication Strategies"),
                L("Accessing Storage"),
                L("Blob Storage"),
                L("Storage Security"),
                L("Azure Files"),
                L("Managing Storage"),
            ]),
            ("Azure Virtual Machines", [
                L("Virtual Machine Planning"),
                L("Virtual Machine Sizing"),
                L("Virtual Machine Storage"),
                L("Supported Operating Systems"),
                L("Virtual Machine Availability"),
                L("Scaling Concepts"),
                L("Virtual Machine Extensions"),
            ]),
            ("Serverless Computing", [
                L("Azure App Service Plans"),
                L("App Service Plan Scaling"),
                L("Azure App Services"),
                L("Continuous Deployment"),
                L("Secure an App Service"),
                L("Custom Domain Names"),
                L("Backup an App Service"),
                L("Application Insights"),
                L("Container Services"),
                L("Container Groups"),
                L("Azure Kubernetes Service"),
            ]),
            ("Data Protection", [
                L("File and Folder Backups"),
                L("Implementing On-Premises File and Folder Backups"),
                L("Virtual Machine Backups"),
                L("Azure Backup Server"),
                L("Soft Delete"),
                L("Azure Site Recovery"),
            ]),
            ("Monitoring", [
                L("Azure Monitor"),
                L("Azure Alerts"),
                L("Log Analytics"),
                L("Network Watcher"),
            ]),
            ("Practice Exams", [
                L("Practice Exam 1", 100),
                L("Practice Exam 2", 100),
                L("Practice Exam 3", 100),
                L("Practice Exam 4", 100),
            ]),
        ],
    },
    {
        "title": "Microsoft Certified Azure Developer Associate",
        "slug": "microsoft-certified-azure-developer-associate",
        "description": "Design and build cloud solutions such as applications and services, covering the complete development lifecycle and Azure developer roles through hands-on industry projects.",
        "price": 8000,
        "sections": [
            ("Creating Azure App Service Web Apps", [
                L("Azure App Service core concepts"),
                L("Scaling App Service apps"),
                L("Azure App Service staging environments"),
            ]),
            ("Implement Azure Functions", [
                L("Azure Functions overview"),
                L("Developing Azure Functions"),
                L("Implement Durable Functions"),
            ]),
            ("Develop Solutions Using Blob Storage", [
                L("Azure Blob storage core concepts"),
                L("Managing the Azure Blob storage lifecycle"),
            ]),
            ("Develop Solutions Using Cosmos DB", [
                L("Azure Cosmos DB overview"),
                L("Azure Cosmos DB data structure"),
            ]),
            ("Implement IaaS Solutions", [
                L("Provisioning VMs in Azure"),
                L("Create and deploy ARM templates"),
                L("Create container images for solutions"),
                L("Publish a container image to Azure Container Registry"),
                L("Create and run container images in Azure Container Instances"),
            ]),
            ("Implement User Authentication & Authorization", [
                L("Microsoft Identity Platform v2.0"),
                L("Authentication using the Microsoft Authentication Library"),
                L("Using Microsoft Graph"),
                L("Authorizing data operations in Azure Storage"),
            ]),
            ("Implement Secure Cloud Solutions", [
                L("Manage keys, secrets, and certificates by using the Key Vault API"),
                L("Implement Managed Identities for Azure resources"),
                L("Secure app configuration data by using Azure App Configuration"),
            ]),
            ("Implement API Management", [
                L("API Management overview"),
                L("Defining policies for APIs"),
                L("Securing your APIs"),
            ]),
            ("Develop App Service Logic Apps", [
                L("Azure Logic Apps overview"),
                L("Creating custom connectors for Logic Apps"),
            ]),
            ("Develop Event-Based Solutions", [
                L("Implement solutions that use Azure Event Grid"),
                L("Implement solutions that use Azure Event Hubs"),
                L("Implement solutions that use Azure Notification Hubs"),
            ]),
            ("Develop Message-Based Solutions", [
                L("Implement solutions that use Azure Service Bus"),
                L("Implement solutions that use Azure Queue Storage queues"),
            ]),
            ("Monitor & Optimize Azure Solutions", [
                L("Overview of monitoring in Azure"),
                L("Instrument an app for monitoring"),
                L("Analyzing and troubleshooting apps"),
                L("Implement code that handles transient faults"),
            ]),
            ("Integrate Caching & Content Delivery", [
                L("Develop for Azure Cache for Redis"),
                L("Develop for storage on CDNs"),
            ]),
        ],
    },
]


async def import_courses(db) -> None:
    instructor = await db.scalar(select(User).where(User.email == IMPORT_INSTRUCTOR_EMAIL))
    if instructor is None:
        raise RuntimeError(f"instructor '{IMPORT_INSTRUCTOR_EMAIL}' not found — run app.seed first")

    for course_data in COURSES:
        existing = await db.scalar(select(Course).where(Course.slug == course_data["slug"]))
        if existing is not None:
            print(f"skip (exists): course '{course_data['slug']}'")
            continue

        course = Course(
            title=course_data["title"],
            slug=course_data["slug"],
            description=course_data["description"],
            price=course_data["price"],
            currency="INR",
            status=CourseStatus.PUBLISHED,
            instructor_id=instructor.id,
        )
        db.add(course)
        await db.flush()

        lesson_count = 0
        for section_order, (section_title, lessons) in enumerate(course_data["sections"]):
            section = Section(course_id=course.id, title=section_title, order=section_order)
            db.add(section)
            await db.flush()

            for lesson_order, lesson_data in enumerate(lessons):
                lesson = Lesson(
                    instructor_id=instructor.id,
                    title=lesson_data["title"],
                    type=LessonType.TEXT,
                    body_content=PLACEHOLDER_BODY,
                    duration_seconds=lesson_data["duration_seconds"],
                )
                db.add(lesson)
                await db.flush()
                db.add(SectionLesson(section_id=section.id, lesson_id=lesson.id, order=lesson_order))
                lesson_count += 1

        await db.commit()
        print(
            f"created: course '{course_data['slug']}' with "
            f"{len(course_data['sections'])} sections, {lesson_count} lessons"
        )


async def main() -> None:
    async with AsyncSessionLocal() as db:
        await import_courses(db)


if __name__ == "__main__":
    asyncio.run(main())
