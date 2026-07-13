"""Third batch import of the legacy WebMagic Informatica course catalog,
pulled directly from the source WordPress/LearnPress database (not scraped
HTML) into the new LMS's Course/Section/Lesson tables. See
import_webmagic_courses.py and import_webmagic_courses_2.py for the first
two batches and shared conventions.

Curriculum, pricing (_lp_price meta), and course slugs come straight from
the LearnPress tables (wp_learnpress_sections / wp_learnpress_section_items
joined to wp_posts) on webmagic-vm-01, matched against the 5 course slugs
that a WordPress user-enrollment import (import_wordpress_users.py) found
enrollments for but that didn't exist in this catalog yet. Google Cloud
Digital Leader has no curriculum on the source site — imported as an empty
DRAFT course rather than faked PUBLISHED content, same precedent as batch 2.
docker-certified-associate was intentionally excluded — not migrated.

Usage: docker compose exec backend python -m app.scripts.import_webmagic_courses_3
"""

import asyncio

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus, Lesson, LessonType, Section, SectionLesson
from app.models.user import User

IMPORT_INSTRUCTOR_EMAIL = "instructor@example.com"


def L(title: str, minutes: int | None = None) -> dict:
    return {"title": title, "duration_seconds": minutes * 60 if minutes else None}


PLACEHOLDER_BODY = "<p>Content migration pending — imported from legacy WebMagic Informatica site.</p>"

COURSES = [
    {
        "title": "Microsoft Azure Security Technologies",
        "slug": "microsoft-azure-security-technologies",
        "description": "Covers securing Azure identity and access, platform protection, data and application security, and security operations using Azure AD, Key Vault, Security Center, and Sentinel.",
        "price": 8000,
        "status": CourseStatus.PUBLISHED,
        "sections": [
            ("Manage identity and access", [
                L("Azure Active Directory"),
                L("Azure AD Identity Protection"),
                L("Enterprise Governance"),
                L("Azure AD Privileged Identity Management"),
                L("Hybrid Identity"),
            ]),
            ("Implement platform protection", [
                L("Perimeter Security"),
                L("Network Security"),
                L("Host Security"),
            ]),
            ("Secure data and applications", [
                L("Azure Key Vault"),
                L("Application Security"),
                L("Storage Security"),
                L("Database Security"),
            ]),
            ("Manage security operations", [
                L("Azure Monitor"),
                L("Azure Security Center"),
                L("Azure Sentinel"),
            ]),
            ("Practice Exams", [
                L("Practice Exam 1", 140),
                L("Practice Exam 2", 140),
                L("Practice Exam 3", 140),
                L("Practice Exam 4", 140),
            ]),
        ],
    },
    {
        "title": "AWS Certified Cloud Practitioner",
        "slug": "aws-certified-cloud-practitioner",
        "description": "An entry-level overview of AWS Cloud concepts, core services (compute, storage, networking, databases), security, architecture, pricing, and support, with hands-on labs across the console and CLI.",
        "price": 0,
        "status": CourseStatus.PUBLISHED,
        "sections": [
            ("Define Benefits of AWS Cloud", [
                L("Understanding Traditional IT", 5),
                L("Understanding Cloud Computing", 8),
                L("AWS Overview", 4),
                L("[LAB] Exploring AWS Console", 3),
                L("[LAB] Creating AWS Billing Alarm", 4),
                L("Shared Responsibility Model Overview", 2),
            ]),
            ("Define AWS global infrastructure", [
                L("Regions & Availability Zone Overview", 6),
                L("Edge Location Overview", 4),
                L("Local Zone Overview", 3),
                L("Outpost Overview", 2),
                L("Wavelength Overview", 2),
                L("Why Global Applications"),
            ]),
            ("Identify AWS Access Management Capabilities", [
                L("AWS IAM Overview", 3),
                L("[LAB] Creating IAM User", 5),
                L("[LAB] Creating IAM Group", 2),
                L("IAM Policy Overview", 5),
                L("[LAB] Attaching IAM Policy to Users", 3),
                L("MFA Overview", 2),
                L("[LAB] Configuring MFA for IAM User", 5),
                L("IAM Role Overview", 5),
                L("[LAB] Creating an IAM Role for EC2 Instance", 2),
                L("[LAB] Downloading IAM Credentials Report", 2),
                L("[LAB] IAM Access Advisor", 2),
                L("[LAB] Configuring AWS CLI", 6),
                L("[LAB] AWS Cloudshell", 3),
                L("Shared Responsibility Model For IAM", 2),
                L("Security Token Service Overview", 3),
                L("Amazon Cognito Overview", 3),
                L("AWS Directory Services Overview", 4),
                L("AWS IAM Identity Center Overview", 4),
            ]),
            ("Identify AWS Compute Services", [
                L("Compute Service Overview", 4),
                L("Amazon EC2 Overview", 11),
                L("[LAB] Creating EC2 Instance With Amazon Linux AMI", 8),
                L("[LAB] Connecting EC2 Using SSH Clients", 8),
                L("[LAB] Creating EC2 Instance With Windows 2016 AMI", 5),
                L("[LAB] Working IAM Role On EC2 Instance", 3),
                L("Shared Responsibility Model For EC2", 4),
                L("What Is Docker?", 11),
                L("Amazon ECS, Fargate & ECR Overview", 3),
                L("AWS Lambda Overview", 3),
                L("[LAB] Creating a Hello World Lambda Function", 3),
                L("AWS Batch Overview", 3),
                L("Amazon Lightsail Overview", 2),
                L("[LAB] Creating a Lightsail Instance with WordPress Installation", 3),
            ]),
            ("Identify AWS Storage Services", [
                L("Amazon EBS Overview", 4),
                L("[LAB] Creating & Attaching EBS Volume to EC2 Instance", 4),
                L("[LAB] Backing up EC2 EBS Volume Using Snapshot", 4),
                L("[LAB] Creating an Amazon Machine Image", 2),
                L("Amazon EC2 Instance Store Overview", 1),
                L("Amazon EFS Overview", 6),
                L("Amazon S3 Overview", 3),
                L("[LAB] Creating a S3 Bucket and Exploring It", 5),
                L("[LAB] Enabling S3 Object Versioning and Using It", 4),
                L("[LAB] Working with Object ACL and Bucket ACL", 5),
                L("[LAB] Using Bucket Policy for Allowing Public Access on Objects", 2),
                L("[LAB] Hosting Static Website In S3 Bucket", 6),
                L("[LAB] Configuring S3 Bucket Replication", 5),
                L("[LAB] Configuring S3 Bucket Replication"),
                L("AWS Snow Family Overview", 2),
                L("AWS Storage Gateway Overview", 4),
            ]),
            ("Identify AWS Network Services", [
                L("Amazon VPC Overview", 5),
                L("[LAB] Creating a VPC with Public & Private Subnet", 8),
                L("[LAB] Working with Traffic using Security Group & NACL", 8),
                L("[LAB] Enabling Communication across VPC using Peering", 5),
                L("AWS Transit Gateway Overview", 2),
                L("Amazon Route 53 Overview", 3),
                L("[LAB] DNS Management using Route 53", 8),
                L("Amazon Cloudfront Overview", 3),
                L("[LAB] Using CloudFront CDN for a Website", 5),
                L("AWS Global Accelerator Overview", 3),
            ]),
            ("Identify AWS Database Services", [
                L("Amazon RDS Overview", 3),
                L("[LAB] Creating & Connecting to RDS MySQL Instance", 8),
                L("Amazon DynamoDB Overview", 4),
                L("[LAB] Creating DynamoDB Table and Loading items", 4),
                L("Amazon Elasticache Overview", 3),
                L("Amazon Redshift Overview", 3),
                L("Amazon EMR Overview", 3),
                L("Amazon Athena Overview", 4),
                L("Amazon Quicksight Overview", 3),
                L("Amazon DocumentDB Overview", 3),
                L("Amazon Neptune Overview", 3),
                L("Amazon Timestream Overview", 3),
                L("Amazon QLDB Overview", 2),
                L("Amazon Managed Blockchain Overview", 2),
                L("AWS Glue Overview"),
                L("AWS DMS Overview"),
            ]),
            ("Identify Components & Resources For Security", [
                L("AWS WAF Overview", 3),
                L("AWS Shield Overview", 1),
                L("AWS Network Firewall Overview", 2),
                L("Penetration Testing in AWS", 2),
                L("AWS KMS Overview", 5),
                L("[LAB] Creating an Encryption Key in KMS to Encrypt S3 Objects", 3),
                L("AWS Certificate Manager Overview", 2),
                L("AWS Secrets Manager Overview", 3),
                L("Amazon GuardDuty Overview", 4),
                L("Amazon Macie Overview", 2),
                L("Security Hub Overview", 2),
                L("AWS Abuse", 3),
                L("Root User Privileges", 3),
            ]),
            ("Understand AWS Cloud Security, Governance & Compliance Concepts", [
                L("AWS Config Overview", 2),
                L("AWS Artifact Overview", 1),
                L("AWS Organizations Overview", 4),
                L("[LAB] Setting up AWS Organization", 5),
                L("AWS Control Tower Overview", 2),
                L("AWS Service Catalog Overview", 5),
                L("AWS Service Quotas Overview", 3),
            ]),
            ("Understand Benefits & Strategies For Migration to AWS Cloud", [
                L("6Rs Of Migration", 13),
                L("AWS Application Discovery Service Overview", 2),
                L("AWS Application Migration Service Overview", 2),
                L("AWS Migration Evaluator Overview", 1),
                L("AWS Migration Hub Overview", 1),
                L("AWS Datasync Overview", 2),
            ]),
            ("Define Methods of Deploying & Operating in AWS Cloud", [
                L("AWS Cloudformation Overview", 3),
                L("[LAB] Creating EC2 Instance using CloudFormation", 16),
                L("AWS CDK Overview", 2),
                L("AWS Elastic Beanstalk Overview", 4),
                L("[LAB] Deploy a Java Application using Elastic Beanstalk", 8),
                L("AWS Codedeploy Overview", 4),
                L("AWS Codecommit Overview", 4),
                L("AWS Codebuild Overview", 5),
                L("AWS Codepipeline Overview", 4),
                L("AWS Codeartifact Overview", 2),
                L("AWS CodeStar Overview", 2),
                L("AWS Cloud9 Overview", 2),
                L("[LAB] Setting up Cloud9 IDE", 7),
                L("AWS Systems Manager Overview", 4),
                L("Amazon CloudWatch Overview", 7),
                L("[LAB] Navigating CloudWatch Metrics", 4),
                L("[LAB] Setting up EC2 Instance CPU Usage Alarm", 8),
                L("[LAB] Creating CloudWatch Dashboard", 4),
                L("AWS Eventbridge Overview", 3),
                L("AWS Cloudtrail Overview", 3),
                L("[LAB] Exploring Audit logs in CloudTrail", 2),
                L("AWS X-Ray Overview", 3),
                L("AWS Codeguru Overview", 3),
                L("AWS Health Dashboard", 1),
                L("[LAB] Navigating AWS Health Dashboard", 2),
                L("AWS Backup Overview", 3),
            ]),
            ("Identify AWS Artificial Intelligence & Machine Learning Services & Analytics", [
                L("Amazon Rekognition Overview", 3),
                L("Amazon Transcribe Overview", 2),
                L("Amazon Polly Overview", 2),
                L("Amazon Translate Overview", 3),
                L("Amazon Lex Overview", 3),
                L("Amazon Comprehend Overview", 3),
                L("Amazon Sagemaker Overview", 4),
                L("Amazon Forecast Overview", 2),
                L("Amazon Kendra Overview", 2),
                L("Amazon Personalize Overview", 4),
                L("Amazon Textract Overview", 2),
            ]),
            ("Identify Design Principles Of  AWS Cloud", [
                L("High Availability, Scalability, Elasticity", 6),
                L("AWS Elastic Load Balancing Overview", 6),
                L("Configuring Application Load Balancer", 10),
                L("AWS Auto Scaling Overview", 3),
                L("Configuring AWS Auto Scaling with Dynamic Scaling Policy", 10),
                L("AWS Well-Architected Framework Overview", 5),
            ]),
            ("Understand Concepts of Cloud Economics", [
                L("Estimating Costs In The Cloud - Pricing Calculator", 4),
                L("Tracking Costs In The Cloud - Billing Dashboard, Cost Allocation Tags, Reports", 5),
            ]),
            ("Other Services", [
                L("Amazon SQS Overview", 3),
                L("[LAB] Creating SQS Queue & Queuing Message", 1),
                L("Amazon Kinesis Overview"),
                L("Amazon SNS Overview", 3),
                L("[LAB] Creating SNS Topic & Publishing Message", 2),
                L("Amazon MQ Overview", 3),
                L("Amazon Workspaces Overview", 2),
                L("Amazon Appstream 2.0 Overview", 2),
                L("AWS IoT Core Overview", 2),
                L("AWS AppSync Overview", 3),
                L("AWS Amplify Overview", 3),
                L("AWS Device Farm Overview", 2),
                L("AWS Fault Injection Simulator Overview", 3),
                L("AWS Ground Station Overview", 2),
                L("AWS Pinpoint Overview", 3),
            ]),
            ("Exam Preparation", [
                L("Exam Sample Question Walkthrough", 3),
                L("Exam Walkthrough And Signup", 7),
                L("AWS Certification Paths", 5),
                L("Congratulations - AWS Certified Cloud Practitioner Completed"),
            ]),
            ("Practice Exam", [
                L("Practice Exam 1", 130),
                L("Practice Exam 2", 130),
                L("Practice Exam 3", 130),
                L("Practice Exam 4", 130),
            ]),
        ],
    },
    {
        "title": "HashiCorp Certified: Terraform Associate",
        "slug": "hashicorp-certified-terraform-associate",
        "description": "Covers Infrastructure-as-Code fundamentals with Terraform: CLI workflow, providers and modules, state management, configuration syntax, and Terraform Enterprise/Cloud capabilities.",
        "price": 5000,
        "status": CourseStatus.PUBLISHED,
        "sections": [
            ("Understand Infrastructure-as-Code (IaC) Concepts", [
                L("Explain What IaC Is"),
                L("Describe Advantages of IaC Patterns"),
            ]),
            ("Understand Terraform’s Purpose (vs Other IaC)", [
                L("Multi-Cloud and Provider-Agnostic Benefits"),
                L("Benefits of State"),
            ]),
            ("Understand Terraform Basics", [
                L("Handle Terraform and Provider Installation and Versioning"),
                L("Describing Plugin Based Architecture"),
                L("Using Multiple Providers"),
                L("How Terraform Finds and Fetches Providers"),
                L("When to Use and Not Use Provisioners and When to Use Local-Exec or Remote-Exec"),
            ]),
            ("Use the Terraform CLI (Outside of Core Workflow)", [
                L("Understand the Help Command"),
                L("Use Terraform FMT to Format Code"),
                L("Use Terraform TAINT to Taint Terraform Resources"),
                L("Use Terraform IMPORT to Import Existing Infrastructure into your Terraform State"),
                L("Use Terraform WORKSPACE to Create Workspaces"),
                L("Use Terraform STATE to View Terraform State"),
                L("Enable Verbose Logging and What the Outcome/Value Is"),
            ]),
            ("Interact with Terraform Modules", [
                L("Contrast Module Source Options"),
                L("Interact with Module Inputs and Outputs"),
                L("Variable Scope Within Modules/Child Modules"),
                L("Discover Modules from the Public Module Registry"),
                L("Defining Module Version"),
            ]),
            ("Navigate Terraform Workflow", [
                L("Terraform workflow"),
                L("Initialize a Terraform Working Directory"),
                L("Validate a Terraform Configuration"),
                L("Generate and Review an Execution Plan for Terraform"),
                L("Execute Changes to Infrastructure"),
                L("Destroy Terraform Managed Infrastructure"),
            ]),
            ("Implement and Maintain State", [
                L("Describe Default Local Backend"),
                L("Outline State Locking"),
                L("Handle Backend Authentication Methods"),
                L("Remote State Storage Mechanisms and Supported Standard Backends"),
                L("Effect of Terraform Refresh on State"),
                L("Backend Block in Configuration and Best Practices for Partial Configurations"),
                L("Understand Secret Management in State Files"),
            ]),
            ("Read, Generate, and Modify Configuration", [
                L("Demonstrate Use of Variables and Outputs"),
                L("Secure Secret Injection Best Practice"),
                L("Use of Collection and Structural Types"),
                L("Create and Differentiate Resource and Data Configuration"),
                L("Use Resource Addressing and Resource Parameters to Connect Resources Together"),
                L("Use Terraform Built-In Functions to Write Configuration"),
                L("Configure Resource Using a Dynamic Block"),
                L("Built-In Dependency Management"),
            ]),
            ("Understand Terraform Enterprise Capabilities", [
                L("Benefits of Sentinel, Registry, and Workspaces"),
                L("Differentiate OSS and TFE Workspaces"),
                L("Summarize Features of Terraform Cloud"),
            ]),
        ],
    },
    {
        "title": "Google Cloud Digital Leader",
        "slug": "google-cloud-digital-leader",
        "description": None,
        "price": 0,
        "status": CourseStatus.DRAFT,
        "sections": [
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
            status=course_data["status"],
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
            f"{len(course_data['sections'])} sections, {lesson_count} lessons, status={course_data['status'].value}"
        )


async def main() -> None:
    async with AsyncSessionLocal() as db:
        await import_courses(db)


if __name__ == "__main__":
    asyncio.run(main())
