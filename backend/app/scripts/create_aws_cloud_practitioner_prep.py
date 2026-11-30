"""Creates or updates the "AWS Cloud Practitioner (CLF-C02) Prep" course.

A free, self-paced, written exam-prep course: one section per official CLF-C02 exam
domain (the same domain names as data/mock_tests/aws-certified-cloud-practitioner.json,
so the mock-test study plan can match them), written lessons, a 5-question quiz per
section and a closing "Check your readiness" lesson. Content follows the CLF-C02 exam
guide (version 1.0) and was checked against it in November 2026.

The course is linked to the "aws-certified-cloud-practitioner" certification (as the
"Exam prep" step) when that certification exists; otherwise a warning is printed.

Safe to re-run: everything is updated in place and nothing is duplicated or deleted
(see prep_course_common.py).

Usage: docker compose exec backend python -m app.scripts.create_aws_cloud_practitioner_prep
"""

import asyncio

from app.scripts.prep_course_common import PrepSection, Q, code, sync_prep_course, table, tip, trap

SLUG = "aws-cloud-practitioner-clf-c02-prep"
CERT_SLUG = "aws-certified-cloud-practitioner"

COPY = {
    "title": "AWS Cloud Practitioner (CLF-C02) Prep",
    "description": (
        "<p>A free, self-paced study course for the <strong>AWS Certified Cloud Practitioner (CLF-C02)</strong> exam. "
        "It follows the official exam guide domain by domain: cloud concepts, security and compliance, cloud technology "
        "and services, and billing, pricing and support.</p>"
        "<p>Each lesson explains what the exam expects you to recognise, with comparison tables, real AWS CLI and "
        "CloudFormation examples, exam tips and the traps that catch candidates. Every section ends with a five-question "
        "quiz with explained answers, and the course finishes with a readiness plan that links to our full-length "
        "practice exams and the free 15-question readiness check.</p>"
    ),
    "highlights": [
        "Follows the official CLF-C02 exam guide, one section per exam domain",
        "18 written lessons with tables, CLI and CloudFormation examples, exam tips and common traps",
        "A 5-question quiz with explanations at the end of every domain",
        "Ends with a readiness plan, full practice exams and a free 15-question readiness check",
        "Free, self-paced and no AWS experience needed",
    ],
    "who_this_is_for": [
        "Anyone new to cloud who wants a recognised AWS credential",
        "Sales, project, finance and support professionals who work with AWS teams",
        "Developers and IT staff who want a solid base before AWS Associate certifications",
    ],
    "prerequisites": [
        "No AWS or cloud experience needed",
        "Comfort with basic IT ideas (servers, networks, databases) helps but is not required",
        "A free AWS account is optional, for trying the examples",
    ],
    "learning_outcomes": [
        "Explain the benefits of the AWS Cloud and the six Well-Architected pillars",
        "Describe the shared responsibility model and how it shifts between EC2, RDS and Lambda",
        "Use IAM correctly: least privilege, roles, MFA and protecting the root user",
        "Pick the right AWS service for compute, storage, database, networking, analytics and AI needs",
        "Describe Regions, Availability Zones and edge locations and design for high availability",
        "Compare pricing models, estimate and control costs, and choose a Support plan",
        "Plan your last weeks of revision from your practice exam scores",
    ],
    "seo_title": "AWS Cloud Practitioner CLF-C02 Prep Course | Free Study Guide and Quizzes",
    "seo_description": (
        "Free AWS Certified Cloud Practitioner (CLF-C02) prep course: lessons for every exam domain, section quizzes "
        "with explanations, and a link to full practice exams and a free readiness check."
    ),
}

TOOLS = ["AWS", "Amazon EC2", "Amazon S3", "AWS IAM", "AWS CloudFormation", "AWS CLI"]

# ---------------------------------------------------------------- Domain 1
D1_LESSONS = [
    (
        "Why the Cloud? Benefits of the AWS Cloud",
        "<p>The exam opens with the <strong>value proposition</strong> of cloud computing. AWS lists six advantages. "
        "Learn them by name, because questions describe a business situation and ask which one applies.</p>"
        "<h3>The six advantages of cloud computing</h3>"
        + table(
            ["Advantage", "What it means", "Typical wording in a question"],
            [
                ["Trade fixed expense for variable expense", "No up-front hardware purchase; pay for what you use", "\"avoid a large capital investment\", \"pay as you go\""],
                ["Benefit from massive economies of scale", "AWS aggregates huge usage, so prices per unit fall", "\"lower pay-as-you-go prices\""],
                ["Stop guessing capacity", "Scale up and down to match demand", "\"unpredictable traffic\", \"seasonal spikes\""],
                ["Increase speed and agility", "New resources in minutes, so experiments are cheap", "\"launch faster\", \"try new ideas quickly\""],
                ["Stop spending money running and maintaining data centers", "AWS handles racks, power, cooling, hardware", "\"focus on business, not infrastructure\""],
                ["Go global in minutes", "Deploy to Regions worldwide with a few clicks", "\"serve customers in another continent\""],
            ],
        )
        + "<h3>Three words that are not synonyms</h3>"
        "<ul>"
        "<li><strong>Elasticity</strong>: resources grow <em>and shrink</em> automatically with demand, so you pay for what you need now.</li>"
        "<li><strong>Scalability</strong>: the ability to handle a larger load by adding resources (vertical: bigger machine, horizontal: more machines).</li>"
        "<li><strong>High availability</strong>: the workload keeps running when a component fails, usually by spreading across several Availability Zones.</li>"
        "<li><strong>Agility</strong>: how quickly you can provision and change resources.</li>"
        "</ul>"
        + tip("If the scenario says demand rises <em>and falls</em> and the bill should follow, the answer is elasticity. If it only says \"handle more users\", scalability fits.")
        + "<h3>Service models and deployment models</h3>"
        + table(
            ["Model", "You manage", "AWS example"],
            [
                ["IaaS", "OS, runtime, apps, data", "Amazon EC2"],
                ["PaaS", "Your code and data", "AWS Elastic Beanstalk, Amazon RDS"],
                ["SaaS", "Just use the software", "Amazon Connect (cloud contact center); SaaS products bought through AWS Marketplace"],
            ],
        )
        + "<p>Deployment models: <strong>cloud</strong> (everything on AWS), <strong>hybrid</strong> (cloud connected to on-premises, for example with "
        "AWS Outposts, which brings AWS infrastructure to your own site) and <strong>on-premises</strong> (a private data center, sometimes called a private cloud).</p>"
        + trap("\"Stop paying for software licences\" is not one of the six advantages, and AWS does not remove all licence costs."),
    ),
    (
        "The Well-Architected Framework: Six Pillars",
        "<p>The <strong>AWS Well-Architected Framework</strong> is a set of best practices for designing and reviewing workloads. "
        "It has six pillars, and the exam expects you to tell them apart.</p>"
        + table(
            ["Pillar", "Core question", "Example design principle"],
            [
                ["Operational excellence", "Can we run and improve it safely?", "Perform operations as code; make small, reversible changes"],
                ["Security", "Is data and access protected?", "Implement a strong identity foundation; enable traceability"],
                ["Reliability", "Does it recover and meet demand?", "Automatically recover from failure; scale horizontally"],
                ["Performance efficiency", "Are we using the right resources?", "Go global in minutes; use serverless architectures"],
                ["Cost optimization", "Are we avoiding waste?", "Adopt a consumption model; measure efficiency"],
                ["Sustainability", "Are we minimising environmental impact?", "Maximise utilisation; use managed services"],
            ],
        )
        + "<h3>Matching a statement to a pillar</h3>"
        "<ul>"
        "<li>\"Deploy infrastructure with templates so changes are repeatable\" is <strong>operational excellence</strong> (operations as code).</li>"
        "<li>\"Spread the workload over two Availability Zones\" is <strong>reliability</strong>.</li>"
        "<li>\"Choose the instance family that fits the workload and revisit as new types launch\" is <strong>performance efficiency</strong>.</li>"
        "<li>\"Turn off development environments at night\" is <strong>cost optimization</strong>.</li>"
        "<li>\"Encrypt data and apply least privilege\" is <strong>security</strong>.</li>"
        "</ul>"
        "<p>You can review a workload against the pillars for free with the <strong>AWS Well-Architected Tool</strong> in the console. "
        "It asks questions, flags high-risk issues and suggests improvements.</p>"
        + tip("Sustainability is the newest pillar. Remember all six names; a question may list five and ask which pillar is missing.")
        + trap("Do not confuse the Well-Architected <em>Framework</em> (best practices) with the Well-Architected <em>Tool</em> (the console service that applies them), or with the Cloud Adoption Framework (migration and transformation).")
    ),
    (
        "Migrating to AWS: Cloud Adoption Framework and the 7 Rs",
        "<p>Moving to the cloud is a business change as much as a technical one. Two ideas cover most exam questions: the "
        "<strong>AWS Cloud Adoption Framework (AWS CAF)</strong> and the migration strategies, known as the <strong>7 Rs</strong>.</p>"
        "<h3>AWS CAF: six perspectives</h3>"
        + table(
            ["Perspective", "Focus"],
            [
                ["Business", "Strategy, value, alignment of cloud with business outcomes"],
                ["People", "Culture, training, organisational change"],
                ["Governance", "Portfolio and risk management, programme management"],
                ["Platform", "Architecture and implementation of the cloud environment"],
                ["Security", "Controls, data protection, threat detection"],
                ["Operations", "Running, monitoring and improving workloads"],
            ],
        )
        + "<p>Benefits AWS highlights: reduced business risk, better environmental, social and governance (ESG) performance, "
        "increased revenue and higher operational efficiency.</p>"
        "<h3>The 7 Rs of migration</h3>"
        + table(
            ["Strategy", "Meaning", "Example"],
            [
                ["Retire", "Switch off what is no longer needed", "An unused reporting server"],
                ["Retain", "Keep it where it is for now", "A system with a compliance block"],
                ["Rehost (lift and shift)", "Move as-is to EC2", "A VM moved with AWS Application Migration Service"],
                ["Relocate", "Move at hypervisor level with no changes", "VMware workloads to VMware Cloud on AWS"],
                ["Repurchase", "Switch to a different product, usually SaaS", "Replace an in-house CRM with a SaaS CRM"],
                ["Replatform (lift, tinker and shift)", "Small optimisations, same core design", "Move a self-managed database to Amazon RDS"],
                ["Refactor / re-architect", "Redesign to be cloud-native", "Break a monolith into Lambda functions"],
            ],
        )
        + "<h3>Tools that help</h3>"
        "<ul>"
        "<li><strong>AWS Migration Hub</strong>: one place to track migrations.</li>"
        "<li><strong>AWS Application Migration Service</strong>: rehost servers.</li>"
        "<li><strong>AWS Database Migration Service (DMS)</strong>: move databases with continuous replication; the <strong>Schema Conversion Tool (SCT)</strong> converts schemas between engines.</li>"
        "<li><strong>AWS DataSync</strong>: move large amounts of file data over the network, the recommended choice for new customers.</li>"
        "<li><strong>AWS Snowball Edge</strong>: a physical device for offline transfer and edge computing. The exam guide still names it, but since November 2025 it is available only to existing customers (Snowcone and Snowmobile are retired); AWS now points new customers to DataSync, AWS Data Transfer Terminal or partner solutions.</li>"
        "</ul>"
        + tip("Same engine, different location (for example Oracle to Oracle on RDS) uses DMS alone. A different engine (Oracle to Aurora PostgreSQL) needs SCT for the schema plus DMS for the data.")
    ),
    (
        "Cloud Economics: Costs, Licensing and Automation",
        "<p>Domain 1 also tests whether you understand <strong>why</strong> the cloud can cost less, and where it does not automatically.</p>"
        "<h3>On-premises costs people forget</h3>"
        "<ul>"
        "<li>Hardware purchase and refresh cycles, plus spare capacity bought \"just in case\"</li>"
        "<li>Data center space, power, cooling and physical security</li>"
        "<li>Staff to install, patch and replace equipment</li>"
        "<li>Software licences and support contracts</li>"
        "</ul>"
        "<p>This full picture is the <strong>total cost of ownership (TCO)</strong>. In the cloud, much of it becomes a variable operating cost.</p>"
        "<h3>Licensing: BYOL or licence included</h3>"
        "<p><strong>Bring Your Own Licence (BYOL)</strong> reuses licences you already own, useful for existing enterprise agreements. "
        "<strong>Licence included</strong> bundles the licence in the hourly price, useful when you have no licence or want pure pay-as-you-go. "
        "Both appear for Windows Server, SQL Server and Oracle on EC2 and RDS.</p>"
        "<h3>Rightsizing</h3>"
        "<p><strong>Rightsizing</strong> means matching instance type and size to the real workload. An instance at 5 percent CPU all month "
        "is a smaller instance waiting to happen. <strong>AWS Compute Optimizer</strong> and <strong>Cost Explorer</strong> make recommendations from usage data.</p>"
        "<h3>Automation with infrastructure as code</h3>"
        "<p><strong>AWS CloudFormation</strong> builds resources from a template, so environments are repeatable, reviewable and deletable in one action:</p>"
        + code(
            """
AWSTemplateFormatVersion: "2010-09-09"
Description: A versioned, private bucket for course notes
Resources:
  NotesBucket:
    Type: AWS::S3::Bucket
    Properties:
      VersioningConfiguration:
        Status: Enabled
      PublicAccessBlockConfiguration:
        BlockPublicAcls: true
        BlockPublicPolicy: true
        IgnorePublicAcls: true
        RestrictPublicBuckets: true
Outputs:
  BucketName:
    Value: !Ref NotesBucket
"""
        )
        + code("aws cloudformation deploy --template-file notes.yaml --stack-name notes-dev")
        + "<h3>Managed services</h3>"
        "<p>Services such as <strong>Amazon RDS, Amazon DynamoDB, Amazon ECS, Amazon EKS and AWS Lambda</strong> shift patching, backups "
        "and scaling work to AWS. That lowers operational effort and usually total cost, even if the unit price looks higher than a self-built equivalent.</p>"
        + trap("\"Cheapest\" is not always \"smallest\". Rightsizing means <em>fit</em>; cutting capacity below demand harms reliability.")
        + tip("CloudFormation is the exam's standard example of automation for provisioning and configuration management.")
    ),
]

D1_QUIZ = [
    Q(
        "A news site sees traffic spike during elections and drop to a trickle afterwards. It wants capacity to follow demand in both directions automatically. Which cloud property describes this?",
        ["Elasticity", "Durability", "Data sovereignty", "Fault isolation"],
        0,
        "Elasticity is automatic growth and shrinkage with demand. Durability is about not losing data, data sovereignty is about where data lives, and fault isolation is about limiting the blast radius of failures.",
    ),
    Q(
        "A team reviews a workload and decides to define all infrastructure in templates so every change is repeatable and peer reviewed. Which Well-Architected pillar does this most directly support?",
        ["Cost optimization", "Operational excellence", "Sustainability", "Performance efficiency"],
        1,
        "\"Perform operations as code\" is a design principle of operational excellence. Templates also help other pillars, but this is where AWS places the principle.",
    ),
    Q(
        "A company moves a self-managed MySQL server running on a VM to Amazon RDS for MySQL without changing the application. Which migration strategy is this?",
        ["Retire", "Rehost", "Replatform", "Repurchase"],
        2,
        "Moving to a managed database with minor optimisation and no re-architecture is replatform (lift, tinker and shift). Rehost would move the VM as it is, and repurchase would swap to a different product.",
    ),
    Q(
        "Which AWS CAF perspective focuses on training staff and managing organisational change?",
        ["Platform", "Operations", "People", "Governance"],
        2,
        "The People perspective covers culture, skills and change management. Platform is architecture, Operations is running workloads, and Governance is portfolio and risk management.",
    ),
    Q(
        "Which statement about moving to managed services such as Amazon RDS is MOST accurate?",
        [
            "You remain responsible for patching the database engine",
            "AWS takes over tasks such as patching and backups, reducing operational effort",
            "They cannot be used with existing licences",
            "They require you to rebuild the application in a new language",
        ],
        1,
        "With managed services AWS handles routine administration such as engine patching and automated backups. You still manage your data, access and configuration. RDS supports both licence-included and bring-your-own-licence options for some engines, and no rewrite is required.",
    ),
]

# ---------------------------------------------------------------- Domain 2
D2_LESSONS = [
    (
        "The Shared Responsibility Model",
        "<p>The shared responsibility model is the most tested idea in the whole exam. The one-line version is: "
        "<strong>AWS is responsible for security <em>of</em> the cloud; the customer is responsible for security <em>in</em> the cloud.</strong></p>"
        + table(
            ["AWS (of the cloud)", "Customer (in the cloud)"],
            [
                ["Physical data centers, power, cooling", "Your data and how it is classified"],
                ["Hardware, storage and network devices", "Identity and access management (IAM users, roles, policies)"],
                ["Virtualisation layer (hypervisor)", "Guest OS patching on EC2"],
                ["Managed service software (for example the RDS engine host)", "Network and firewall configuration (security groups, NACLs)"],
                ["Global infrastructure: Regions, AZs, edge locations", "Encryption choices for data at rest and in transit"],
            ],
        )
        + "<h3>Responsibility shifts with the service</h3>"
        + table(
            ["Service", "AWS also manages", "You still manage"],
            [
                ["Amazon EC2 (IaaS)", "Host, hypervisor, hardware", "Guest OS, patches, apps, firewall, data, IAM"],
                ["Amazon RDS (managed)", "OS and database engine patching, backups tooling", "Data, users and permissions, security groups, parameter settings"],
                ["AWS Lambda (serverless)", "OS, runtime, scaling, infrastructure", "Your function code, its IAM role, data it handles"],
                ["Amazon S3", "Storage infrastructure and durability", "Bucket policies, access, encryption settings, what you store"],
            ],
        )
        + "<h3>Shared controls</h3>"
        "<p>Some controls apply to both sides, each in its own scope:</p>"
        "<ul>"
        "<li><strong>Patch management</strong>: AWS patches the infrastructure; you patch your guest OS and applications.</li>"
        "<li><strong>Configuration management</strong>: AWS configures its infrastructure devices; you configure your OS, databases and applications.</li>"
        "<li><strong>Awareness and training</strong>: AWS trains its employees; you train yours.</li>"
        "</ul>"
        + tip("The more managed the service, the less you operate. But <em>data</em>, <em>identity</em> and <em>access</em> are always yours, at every level.")
        + trap("\"Who patches the operating system?\" depends on the service: you on EC2, AWS on RDS and Lambda.")
    ),
    (
        "IAM: Users, Roles, Policies and the Root User",
        "<p><strong>AWS Identity and Access Management (IAM)</strong> controls who can do what in your account. It is free and global (not tied to one Region).</p>"
        "<h3>The building blocks</h3>"
        + table(
            ["Item", "What it is", "Use it for"],
            [
                ["User", "A person or application with long-term credentials", "Individual access (prefer federation or Identity Center for people)"],
                ["Group", "A collection of users that share permissions", "Giving a team the same permissions"],
                ["Role", "An identity with temporary credentials that anyone authorised can assume", "EC2 instances, Lambda functions, cross-account access, federated users"],
                ["Policy", "A JSON document that allows or denies actions", "Defining permissions"],
            ],
        )
        + "<p>A policy that lets someone read one bucket and nothing else:</p>"
        + code(
            """
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:ListBucket"],
      "Resource": [
        "arn:aws:s3:::course-notes-example",
        "arn:aws:s3:::course-notes-example/*"
      ]
    }
  ]
}
"""
        )
        + "<p>Evaluation rule: everything is denied by default, an explicit <strong>Allow</strong> grants access, and an explicit <strong>Deny</strong> always wins.</p>"
        "<h3>Principle of least privilege</h3>"
        "<p>Grant only the permissions needed, and nothing more. Start narrow and widen when needed, not the other way round. "
        "Prefer <strong>AWS managed policies</strong> for common job functions and write <strong>customer managed policies</strong> when you need something specific.</p>"
        "<h3>The root user</h3>"
        "<ul>"
        "<li>It is the identity created with the account email and has unrestricted access that cannot be limited by IAM policies.</li>"
        "<li>Enable <strong>MFA</strong>, do not create access keys for it, and do not use it for daily work.</li>"
        "<li>Some tasks need the root user, for example: changing account settings (name, email, root password), closing the account, "
        "changing or cancelling an AWS Support plan, and restoring IAM permissions when an administrator has locked everyone out.</li>"
        "</ul>"
        "<h3>Getting access safely</h3>"
        "<ul>"
        "<li><strong>MFA</strong> adds a second factor to sign-in.</li>"
        "<li><strong>AWS IAM Identity Center</strong> (the successor to AWS Single Sign-On) gives workforce users single sign-on across accounts and applications.</li>"
        "<li><strong>Federation</strong> lets users sign in with an external identity provider.</li>"
        "<li><strong>Access keys</strong> are for programmatic access; rotate them, never commit them to code, and prefer roles.</li>"
        "<li><strong>AWS Secrets Manager</strong> stores and rotates database passwords and API keys; <strong>Systems Manager Parameter Store</strong> stores configuration and secrets.</li>"
        "</ul>"
        + code("aws sts get-caller-identity   # which identity am I using?")
        + tip("EC2 instance needs to call S3? Attach an <strong>IAM role</strong> through an instance profile. Never bake access keys into the instance or the code.")
    ),
    (
        "Threat Detection and Protection Services",
        "<p>The exam gives you a symptom or a need and asks for the AWS service. This lesson is a decoder.</p>"
        + table(
            ["Need", "Service", "Remember it as"],
            [
                ["Detect threats such as compromised instances or unusual API calls", "Amazon GuardDuty", "Threat detection from CloudTrail, VPC Flow Logs and DNS logs"],
                ["Scan EC2, container images and Lambda for software vulnerabilities", "Amazon Inspector", "Vulnerability scanning"],
                ["See security findings from many services in one place", "AWS Security Hub", "Central dashboard and checks against standards"],
                ["Find sensitive data (personal data) in S3", "Amazon Macie", "Data discovery in S3"],
                ["Investigate the root cause of a security finding", "Amazon Detective", "Investigation"],
                ["Stop DDoS attacks", "AWS Shield", "Standard is free and automatic; Advanced is paid"],
                ["Block web exploits such as SQL injection and cross-site scripting", "AWS WAF", "Layer 7 web application firewall"],
                ["Manage WAF and firewall rules across accounts", "AWS Firewall Manager", "Central policy"],
                ["Check best-practice gaps in cost, security, performance, fault tolerance", "AWS Trusted Advisor", "Recommendations"],
            ],
        )
        + "<h3>Network-level controls</h3>"
        + table(
            ["", "Security group", "Network ACL"],
            [
                ["Applies to", "An instance or network interface", "A subnet"],
                ["State", "Stateful: return traffic is allowed automatically", "Stateless: allow return traffic explicitly"],
                ["Rules", "Allow rules only", "Allow and deny rules"],
                ["Default", "Denies all inbound, allows all outbound", "Default NACL allows all"],
            ],
        )
        + "<h3>A security group rule from the CLI</h3>"
        + code(
            """
aws ec2 authorize-security-group-ingress \\
  --group-id sg-0123456789abcdef0 \\
  --protocol tcp --port 443 --cidr 0.0.0.0/0
"""
        )
        + tip("\"Block a specific malicious IP address\" points to a <strong>network ACL</strong> deny rule, because security groups cannot deny.")
        + trap("GuardDuty <em>detects</em> threats; it does not block them. Inspector <em>scans for vulnerabilities</em> in workloads; it does not look at account activity. WAF filters web requests; Shield handles DDoS.")
    ),
    (
        "Encryption, Logging and Compliance",
        "<h3>Encryption</h3>"
        "<ul>"
        "<li><strong>In transit</strong>: protects data moving between systems, using TLS/HTTPS. <strong>AWS Certificate Manager (ACM)</strong> provisions and renews TLS certificates.</li>"
        "<li><strong>At rest</strong>: protects stored data. S3, EBS, RDS and DynamoDB support encryption, usually with keys in <strong>AWS Key Management Service (KMS)</strong>.</li>"
        "<li><strong>AWS CloudHSM</strong>: dedicated hardware security modules when you need single-tenant control of keys.</li>"
        "</ul>"
        "<h3>Who did what, and what changed?</h3>"
        + table(
            ["Service", "Answers", "Example"],
            [
                ["AWS CloudTrail", "Who called which API, when and from where", "Who deleted this bucket?"],
                ["AWS Config", "How resources are configured and how that changed over time; compliance with rules", "Which security groups allow SSH from anywhere?"],
                ["Amazon CloudWatch", "Metrics, logs and alarms for performance and operations", "Alarm when CPU stays above 80 percent"],
                ["AWS Audit Manager", "Gathers evidence continuously for audits", "Prepare for a compliance audit"],
            ],
        )
        + code("aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,AttributeValue=DeleteBucket")
        + "<h3>Compliance and governance</h3>"
        "<ul>"
        "<li><strong>AWS Artifact</strong> is the portal for AWS audit reports (such as SOC and ISO) and for accepting agreements. It is the answer to \"where do I download AWS's compliance reports?\".</li>"
        "<li><strong>AWS compliance programs</strong> list which services are in scope for standards (PCI DSS, HIPAA, GDPR support and others). Compliance requirements vary by service and by country.</li>"
        "<li><strong>AWS Organizations</strong> groups accounts; <strong>service control policies (SCPs)</strong> set the maximum permissions for accounts in the organisation. <strong>AWS Control Tower</strong> sets up a governed multi-account environment.</li>"
        "<li>Data stays in the Region you choose unless you move it, which supports data residency requirements.</li>"
        "</ul>"
        "<h3>Where to learn more about security</h3>"
        "<p>AWS Security Center, the AWS Security Blog, the AWS Knowledge Center and AWS re:Post. To report abuse of AWS resources (spam, attacks from AWS IP ranges), contact the <strong>AWS Trust and Safety</strong> team. Third-party security products are available in <strong>AWS Marketplace</strong>.</p>"
        + tip("CloudTrail = <em>who</em> (API activity). Config = <em>what</em> (configuration state). CloudWatch = <em>how it performs</em> (metrics and logs).")
        + trap("An SCP never <em>grants</em> permissions; it only limits what IAM can then allow.")
    ),
]

D2_QUIZ = [
    Q(
        "A company runs a database on Amazon RDS. Which task is the company's responsibility under the shared responsibility model?",
        ["Patching the database engine software", "Replacing failed storage hardware", "Deciding who can connect and which data to store", "Maintaining the hypervisor"],
        2,
        "For RDS, AWS patches the engine and runs the hardware and hypervisor. The customer remains responsible for access, security group settings and the data itself.",
    ),
    Q(
        "A developer accidentally pushed an IAM user's access keys to a public code repository. What should be done FIRST?",
        ["Deactivate and delete the exposed access keys, then issue new credentials if still needed", "Make the repository private and keep using the same keys", "Enable versioning on every S3 bucket", "Ask AWS Support to change the account ID"],
        0,
        "Exposed keys must be treated as compromised: deactivate and delete them immediately, then review CloudTrail for misuse. Hiding the repository does not undo the leak, S3 versioning is unrelated, and account IDs cannot be changed. Better still, use IAM roles so long-term keys are not needed.",
    ),
    Q(
        "Which service continuously analyses CloudTrail events, VPC Flow Logs and DNS logs to identify potential threats such as unusual API activity?",
        ["Amazon Inspector", "Amazon GuardDuty", "AWS Artifact", "AWS Shield Standard"],
        1,
        "Amazon GuardDuty is the threat detection service built on those data sources. Inspector scans workloads for vulnerabilities, Artifact provides compliance reports, and Shield protects against DDoS.",
    ),
    Q(
        "A security team needs to find out which IAM user deleted an S3 bucket yesterday. Which service records this?",
        ["AWS Config", "Amazon CloudWatch metrics", "AWS CloudTrail", "AWS Trusted Advisor"],
        2,
        "CloudTrail records API calls with identity, time and source IP. Config tracks resource configuration changes, CloudWatch handles metrics and alarms, and Trusted Advisor gives best-practice recommendations.",
    ),
    Q(
        "Which of the following can only be done with the AWS account root user?",
        ["Launching an EC2 instance", "Creating an IAM user", "Closing the AWS account", "Creating an S3 bucket"],
        2,
        "Closing the account requires the root user, as do changing account settings and the Support plan. IAM users with the right permissions can launch instances, create users and create buckets.",
    ),
]

# ---------------------------------------------------------------- Domain 3
D3_LESSONS = [
    (
        "Deploying and Operating: Console, CLI, SDKs and IaC",
        "<p>There are four main ways to work with AWS. The exam asks you to pick the right one for a situation, and to decide between a one-time action and a repeatable process.</p>"
        + table(
            ["Method", "Best for", "Notes"],
            [
                ["AWS Management Console", "Exploring, learning, one-off tasks", "Web UI; easy but manual and not repeatable"],
                ["AWS CLI", "Scripting and automation from a terminal", "Same operations as the API, one command each"],
                ["SDKs", "Calling AWS from application code", "Python (Boto3), JavaScript, Java, .NET, Go and more"],
                ["Infrastructure as code", "Repeatable, version-controlled environments", "AWS CloudFormation, AWS CDK"],
            ],
        )
        + "<p>All of them call the same underlying <strong>AWS APIs</strong>. <strong>AWS CloudShell</strong> is a browser-based shell with the CLI already authenticated, so you can run commands without installing anything.</p>"
        + code(
            """
# CLI
aws s3 mb s3://course-notes-example-2026
aws ec2 describe-instances --query "Reservations[].Instances[].InstanceId"
"""
        )
        + code(
            """
# SDK (Python / Boto3)
import boto3
s3 = boto3.client("s3")
for bucket in s3.list_buckets()["Buckets"]:
    print(bucket["Name"])
"""
        )
        + "<h3>One-time or repeatable?</h3>"
        "<ul><li>Trying something once: console or CLI.</li>"
        "<li>Same environment for dev, test and production, or recreate it after a disaster: <strong>IaC</strong>.</li>"
        "<li>The <strong>AWS CDK</strong> lets you define the infrastructure in a programming language and synthesises CloudFormation templates.</li></ul>"
        "<h3>Deployment models and connectivity</h3>"
        + table(
            ["Option", "What it gives you"],
            [
                ["Public internet", "Simple and cheap, no guaranteed performance"],
                ["AWS Site-to-Site VPN", "Encrypted tunnel over the internet, quick to set up"],
                ["AWS Direct Connect", "Dedicated private network connection from your site to AWS, consistent performance, not encrypted by default"],
                ["AWS Outposts", "AWS infrastructure and services running in your own data center (hybrid)"],
            ],
        )
        + tip("\"Consistent, private, high-bandwidth connection\" is Direct Connect. \"Quick, encrypted, over the internet\" is Site-to-Site VPN.")
    ),
    (
        "AWS Global Infrastructure",
        "<p>AWS is built from <strong>Regions</strong>, <strong>Availability Zones</strong> and <strong>edge locations</strong>.</p>"
        + table(
            ["Piece", "What it is", "Why it matters"],
            [
                ["Region", "A geographic area with multiple, isolated Availability Zones", "Choose for latency, data residency, service availability and price"],
                ["Availability Zone (AZ)", "One or more discrete data centers with independent power, cooling and networking, connected by low-latency links", "Spread across AZs for high availability; AZs do not share single points of failure"],
                ["Edge location", "A site used by Amazon CloudFront and AWS Global Accelerator to serve users closely", "Lower latency for content delivery"],
                ["Local Zone", "An extension of a Region closer to a large city", "Single-digit millisecond latency for specific locations"],
                ["Wavelength Zone", "AWS compute inside telecom 5G networks", "Ultra-low latency for mobile applications"],
            ],
        )
        + "<h3>Choosing a Region</h3>"
        "<ol><li><strong>Compliance and data residency</strong>: data does not leave a Region unless you move it.</li>"
        "<li><strong>Latency</strong>: pick a Region close to users.</li>"
        "<li><strong>Service availability</strong>: not every service or feature launches everywhere at once.</li>"
        "<li><strong>Price</strong>: it varies by Region.</li></ol>"
        "<p>Compliance comes first: price and latency matter only among Regions that are allowed.</p>"
        "<h3>High availability and multiple Regions</h3>"
        "<ul><li><strong>Multi-AZ</strong> within one Region protects against a data center or AZ failure (for example, RDS Multi-AZ, instances behind a load balancer in two AZs).</li>"
        "<li><strong>Multi-Region</strong> is for disaster recovery, lower latency for a global audience and data sovereignty.</li></ul>"
        + code("aws ec2 describe-availability-zones --region ap-south-1 --query \"AvailabilityZones[].ZoneName\"")
        + "<h3>Edge services</h3>"
        "<ul><li><strong>Amazon CloudFront</strong> is a content delivery network that caches content at edge locations.</li>"
        "<li><strong>AWS Global Accelerator</strong> routes users over the AWS global network to the nearest healthy endpoint, improving performance for TCP and UDP applications.</li></ul>"
        + trap("An edge location is <em>not</em> an Availability Zone, and you cannot launch EC2 instances in one. Data centers hold your workloads; edge locations cache and accelerate.")
    ),
    (
        "Compute: EC2, Containers and Serverless",
        "<h3>Amazon EC2 instance families</h3>"
        + table(
            ["Family", "Optimised for", "Typical use"],
            [
                ["General purpose (M, T)", "Balance of compute, memory, network", "Web servers, small databases, dev/test"],
                ["Compute optimized (C)", "High CPU", "Batch processing, gaming servers, media encoding"],
                ["Memory optimized (R, X)", "Large in-memory data sets", "In-memory databases, real-time analytics"],
                ["Storage optimized (I, D)", "High disk throughput and IOPS", "Data warehouses, NoSQL, log processing"],
                ["Accelerated computing (P, G)", "GPUs and custom chips", "Machine learning, graphics"],
            ],
        )
        + "<h3>Elasticity and load balancing</h3>"
        "<ul><li><strong>Amazon EC2 Auto Scaling</strong> adds or removes instances based on demand or a schedule. This is how elasticity is delivered.</li>"
        "<li><strong>Elastic Load Balancing (ELB)</strong> spreads traffic across healthy targets in several AZs. Application Load Balancer handles HTTP/HTTPS; Network Load Balancer handles very high TCP/UDP throughput.</li></ul>"
        + code("aws ec2 run-instances --image-id ami-0abcdef1234567890 --instance-type t3.micro --count 1")
        + "<h3>Containers and serverless</h3>"
        + table(
            ["Service", "What it is"],
            [
                ["Amazon ECS", "AWS-native container orchestration"],
                ["Amazon EKS", "Managed Kubernetes"],
                ["AWS Fargate", "Serverless compute for containers: no servers to manage, works with ECS and EKS"],
                ["AWS Lambda", "Run code in response to events, pay per request and duration, up to 15 minutes per run"],
                ["AWS Elastic Beanstalk", "Upload application code; AWS handles provisioning, scaling and health (PaaS)"],
                ["Amazon Lightsail", "Simple, predictable-price virtual servers for small projects"],
            ],
        )
        + "<p>A minimal Lambda function in Python:</p>"
        + code(
            """
def lambda_handler(event, context):
    name = event.get("name", "world")
    return {"statusCode": 200, "body": f"Hello, {name}!"}
"""
        )
        + tip("\"Run code without provisioning or managing servers\" is Lambda. \"Run containers without managing servers\" is Fargate. \"Kubernetes\" is EKS.")
        + trap("Lambda is not for long-running jobs (the limit is 15 minutes) or workloads that need a specific OS configuration; EC2 is the fit there.")
    ),
    (
        "Storage and Databases",
        "<h3>Storage</h3>"
        + table(
            ["Type", "Service", "Key idea"],
            [
                ["Object", "Amazon S3", "Unlimited objects in buckets, 11 nines of durability, accessed over HTTP"],
                ["Block", "Amazon EBS", "Virtual disk for one EC2 instance, lives in one AZ, snapshots for backup"],
                ["Block (temporary)", "EC2 instance store", "Physically attached, very fast, data lost when the instance stops or terminates"],
                ["File (Linux)", "Amazon EFS", "Shared NFS file system across many instances and AZs"],
                ["File (other)", "Amazon FSx", "Managed Windows File Server, Lustre, NetApp ONTAP, OpenZFS"],
                ["Hybrid", "AWS Storage Gateway", "On-premises access to cloud storage with local caching"],
                ["Backup", "AWS Backup", "Central, policy-based backups across services"],
            ],
        )
        + "<h3>S3 storage classes</h3>"
        + table(
            ["Class", "Use when"],
            [
                ["S3 Standard", "Frequently accessed data"],
                ["S3 Intelligent-Tiering", "Unknown or changing access patterns; moves objects automatically"],
                ["S3 Standard-IA", "Infrequent access but needs rapid retrieval; multi-AZ"],
                ["S3 One Zone-IA", "Infrequent access, re-creatable data; one AZ only, cheaper"],
                ["S3 Glacier Instant Retrieval", "Archive accessed rarely but needs milliseconds"],
                ["S3 Glacier Flexible Retrieval", "Archive, retrieval in minutes to hours"],
                ["S3 Glacier Deep Archive", "Cheapest, long-term retention, retrieval within hours"],
            ],
        )
        + "<p><strong>Lifecycle policies</strong> automate moves between classes and expiry. For example, move log files to S3 Glacier Flexible Retrieval (API name <code>GLACIER</code>) after 90 days and delete them after seven years:</p>"
        + code(
            """
{
  "Rules": [{
    "ID": "archive-then-expire",
    "Status": "Enabled",
    "Filter": {"Prefix": "logs/"},
    "Transitions": [{"Days": 90, "StorageClass": "GLACIER"}],
    "Expiration": {"Days": 2555}
  }]
}
"""
        )
        + "<h3>Databases</h3>"
        + table(
            ["Need", "Service"],
            [
                ["Relational, managed (MySQL, PostgreSQL, MariaDB, Oracle, SQL Server)", "Amazon RDS"],
                ["Cloud-built relational, MySQL and PostgreSQL compatible, high performance", "Amazon Aurora"],
                ["NoSQL key-value and document, single-digit millisecond at any scale", "Amazon DynamoDB"],
                ["In-memory cache to speed up applications", "Amazon ElastiCache"],
                ["Data warehouse for analytics SQL", "Amazon Redshift"],
                ["Document database compatible with MongoDB APIs", "Amazon DocumentDB"],
                ["Graph database", "Amazon Neptune"],
                ["Migrate databases / convert schemas", "AWS DMS / AWS SCT"],
            ],
        )
        + tip("Running a database on EC2 means you handle patching, backups and high availability. Choose a <strong>managed</strong> database unless the question demands OS-level control.")
        + trap("EBS volumes are tied to one AZ; EFS is shared across AZs. Instance store data does not survive stopping the instance.")
    ),
    (
        "Networking: VPC, Route 53 and Connectivity",
        "<p>A <strong>Virtual Private Cloud (VPC)</strong> is your logically isolated network in a Region. It spans AZs; <strong>subnets</strong> live in a single AZ.</p>"
        + table(
            ["Component", "Role"],
            [
                ["Subnet", "A range of IP addresses in one AZ. Public subnets have a route to the internet; private subnets do not"],
                ["Internet gateway", "Lets a VPC communicate with the internet"],
                ["NAT gateway", "Lets resources in a private subnet start outbound connections without being reachable from outside"],
                ["Route table", "Rules that say where network traffic goes"],
                ["Security group", "Stateful firewall at the instance level"],
                ["Network ACL", "Stateless firewall at the subnet level"],
                ["VPC peering", "Private connection between two VPCs"],
                ["VPC endpoint", "Reach AWS services such as S3 privately without crossing the internet"],
            ],
        )
        + "<pre><code>Internet\n   |\n[Internet gateway]\n   |\n[Public subnet]   web servers, NAT gateway\n   |\n[Private subnet]  application servers, databases\n</code></pre>"
        + "<h3>Amazon Route 53</h3>"
        "<p>A highly available, scalable <strong>DNS</strong> service. It registers domains, answers DNS queries and checks the health of endpoints. "
        "Routing policies include simple, weighted, latency-based, failover and geolocation.</p>"
        + code("aws route53 list-hosted-zones")
        + "<h3>Putting edge and connectivity together</h3>"
        "<ul><li>Cache web content near users: <strong>CloudFront</strong>.</li>"
        "<li>Improve performance for global TCP/UDP apps: <strong>Global Accelerator</strong>.</li>"
        "<li>Encrypted tunnel from the office: <strong>Site-to-Site VPN</strong>. Dedicated line: <strong>Direct Connect</strong>.</li></ul>"
        + tip("Database should not be reachable from the internet? Put it in a <strong>private subnet</strong> and allow only the application tier's security group.")
        + trap("A NAT gateway is for <em>outbound</em> traffic from private subnets. An internet gateway is what makes a subnet public.")
    ),
    (
        "AI/ML, Analytics, Integration and Developer Tools",
        "<p>The last part of Domain 3 is a broad tour. You do not need depth; you need to match a requirement to a service.</p>"
        "<h3>AI and machine learning</h3>"
        + table(
            ["Service", "What it does"],
            [
                ["Amazon SageMaker AI", "Build, train and deploy your own machine learning models"],
                ["Amazon Bedrock", "Build generative AI applications with foundation models through an API"],
                ["Amazon Lex", "Chatbots and voice bots"],
                ["Amazon Kendra", "Intelligent enterprise search"],
                ["Amazon Rekognition", "Image and video analysis"],
                ["Amazon Textract", "Extract text and data from scanned documents"],
                ["Amazon Comprehend", "Natural language processing: sentiment, entities"],
                ["Amazon Polly / Transcribe / Translate", "Text to speech / speech to text / language translation"],
            ],
        )
        + "<h3>Analytics</h3>"
        + table(
            ["Service", "What it does"],
            [
                ["Amazon Athena", "Run SQL directly on data in S3, pay per query"],
                ["Amazon Kinesis", "Collect and process streaming data in real time"],
                ["AWS Glue", "Serverless data integration and ETL, with a data catalog"],
                ["Amazon QuickSight", "Business intelligence dashboards (now part of Amazon Quick Suite as Amazon Quick Sight)"],
                ["Amazon Redshift", "Data warehouse"],
            ],
        )
        + "<h3>Application integration</h3>"
        + table(
            ["Service", "Pattern", "Think"],
            [
                ["Amazon SQS", "Queue; consumers pull messages", "Decouple and buffer work"],
                ["Amazon SNS", "Publish/subscribe; pushes to many subscribers", "Notifications and fan-out"],
                ["Amazon EventBridge", "Event bus that routes events by rules", "React to events from AWS and SaaS apps"],
            ],
        )
        + "<h3>Developer tools, end-user computing and others</h3>"
        "<ul>"
        "<li>CI/CD: <strong>CodeBuild</strong> (build and test), <strong>CodeDeploy</strong> (deploy), <strong>CodePipeline</strong> (orchestrate), <strong>CodeArtifact</strong> (package repository).</li>"
        "<li><strong>AWS X-Ray</strong> traces requests through distributed applications to find bottlenecks; <strong>AWS AppConfig</strong> deploys configuration safely.</li>"
        "<li>The guide also names Cloud9 and CodeStar. Cloud9 is closed to new customers and CodeStar is discontinued, so know them by name only.</li>"
        "<li><strong>Amazon WorkSpaces</strong>: virtual desktops. <strong>Amazon AppStream 2.0</strong> (renamed Amazon WorkSpaces Applications in November 2025; the exam guide uses the old name): stream desktop applications to a browser.</li>"
        "<li><strong>AWS Amplify</strong> and <strong>AWS AppSync</strong>: front-end, mobile and GraphQL back ends.</li>"
        "<li><strong>AWS IoT Core</strong> and <strong>IoT Greengrass</strong>: connect and manage IoT devices.</li>"
        "<li><strong>Amazon Connect</strong>: cloud contact center. <strong>Amazon SES</strong>: email sending.</li>"
        "</ul>"
        + tip("Decoupling words give it away: \"buffer between components\" is SQS, \"notify many subscribers\" is SNS, \"route events by rules\" is EventBridge.")
        + trap("Athena queries data <em>in place</em> in S3; you do not load it first. Redshift is a warehouse you load data into.")
    ),
]

D3_QUIZ = [
    Q(
        "A company wants its development, test and production environments to be identical and re-creatable on demand. Which approach fits BEST?",
        ["Click through the console for each environment", "Define the environment in a CloudFormation template", "Write down the steps in a wiki", "Copy the root user's settings between accounts"],
        1,
        "Infrastructure as code (CloudFormation) makes environments repeatable and reviewable. Manual console work and wiki instructions drift, and root settings are not a deployment mechanism.",
    ),
    Q(
        "An application must keep running if a single data center fails, within one Region. What should the architect do?",
        ["Run all instances in one Availability Zone", "Deploy across multiple Availability Zones behind a load balancer", "Use one very large instance", "Place the instances in an edge location"],
        1,
        "Spreading across multiple AZs behind a load balancer removes the single data center as a point of failure. A single AZ or single instance does not, and you cannot run instances in edge locations.",
    ),
    Q(
        "Which storage choice is a shared file system that many Linux EC2 instances in different Availability Zones can mount at the same time?",
        ["Amazon EBS", "EC2 instance store", "Amazon EFS", "Amazon S3 Glacier Deep Archive"],
        2,
        "Amazon EFS is a managed NFS file system usable from many instances across AZs. EBS attaches to one instance in one AZ, instance store is temporary, and Glacier Deep Archive is an archive tier.",
    ),
    Q(
        "An order service must hand work to a slower invoicing service without losing orders when invoicing is busy or briefly offline. Which service should sit between them?",
        ["Amazon SQS", "Amazon Route 53", "AWS Glue", "Amazon Lightsail"],
        0,
        "Amazon SQS is a message queue that buffers work and decouples producers from consumers, so messages wait until the invoicing service can process them. Route 53 is DNS, Glue is data integration (ETL), and Lightsail provides simple virtual servers.",
    ),
    Q(
        "EC2 instances in a private subnet must read objects from Amazon S3, and the security team does not want this traffic to cross the public internet. What should be added to the VPC?",
        ["A VPC endpoint for Amazon S3", "An internet gateway", "Amazon CloudFront", "AWS Global Accelerator"],
        0,
        "A VPC endpoint (for S3, a gateway endpoint) lets instances reach the service privately over the AWS network. An internet gateway sends traffic over the internet, and CloudFront and Global Accelerator speed up delivery to end users rather than providing private access from a VPC.",
    ),
]

# ---------------------------------------------------------------- Domain 4
D4_LESSONS = [
    (
        "AWS Pricing Models and Data Transfer",
        "<h3>Three fundamental drivers of cost</h3>"
        "<p>For most services you pay for <strong>compute</strong> (time or requests), <strong>storage</strong> (GB per month) and <strong>data transfer out</strong>. Data transfer in from the internet is generally free.</p>"
        "<h3>EC2 purchasing options</h3>"
        + table(
            ["Option", "How it works", "Best for", "Savings"],
            [
                ["On-Demand", "Pay per second or hour, no commitment", "Unpredictable or short-term workloads", "Baseline price"],
                ["Savings Plans", "Commit to a consistent amount of spend (dollars per hour) for 1 or 3 years; Compute Savings Plans also apply across instance families, Regions, Fargate and Lambda", "Steady usage that may change shape", "Up to 72%"],
                ["Reserved Instances", "Commit to a specific instance configuration for 1 or 3 years", "Steady, predictable usage", "Up to 72%"],
                ["Spot Instances", "Use spare capacity; AWS can reclaim with two minutes' notice", "Fault-tolerant, flexible work such as batch jobs", "Up to 90%"],
                ["Dedicated Hosts", "A physical server fully for you, with visibility of sockets and cores", "Bring-your-own server-bound licences, compliance", "Costlier"],
                ["Dedicated Instances", "Instances on hardware dedicated to your account", "Compliance needs for single-tenant hardware", "Costlier"],
                ["Capacity Reservations", "Reserve capacity in an AZ for any duration", "Make sure capacity exists when needed (no discount alone)", "None by itself"],
            ],
        )
        + "<p>Reserved Instances and Savings Plans can be shared across accounts in an <strong>AWS Organization</strong> with consolidated billing, so unused discounts in one account can apply to usage in another.</p>"
        "<h3>Data transfer rules of thumb</h3>"
        + table(
            ["Direction", "Cost"],
            [
                ["Into AWS from the internet", "Free"],
                ["Out to the internet", "Charged per GB (with a monthly free allowance)"],
                ["Between Regions", "Charged"],
                ["Between AZs in a Region", "Charged (small)"],
                ["Within one AZ using private IP addresses", "Free"],
            ],
        )
        + "<h3>Storage pricing</h3>"
        "<p>Cost depends on the tier (S3 Standard is dearer per GB than Glacier classes, but archive tiers charge for retrieval and have minimum storage durations), the amount stored, requests and data transfer.</p>"
        "<h3>Free options</h3>"
        "<p>Some services are always free within limits, some are free trials, and new accounts can receive credits through the <strong>AWS Free Tier</strong>. Check the current terms on the AWS Free Tier page before relying on them.</p>"
        + tip("Match the workload to the option: steady 24/7 for three years is Reserved or Savings Plans; interruptible and flexible is Spot; unknown is On-Demand.")
        + trap("A Capacity Reservation guarantees capacity, not a lower price.")
    ),
    (
        "Billing, Budgets and Cost Management Tools",
        "<p>Know each cost tool by what question it answers.</p>"
        + table(
            ["Tool", "Question it answers"],
            [
                ["AWS Pricing Calculator", "How much will this architecture cost? (an estimate before you build)"],
                ["AWS Cost Explorer", "What have I spent and why? View and forecast usage and costs over time, filter by service or tag"],
                ["AWS Budgets", "Tell me when cost or usage goes over a threshold (alerts and optional actions)"],
                ["AWS Cost and Usage Report (CUR)", "The most detailed billing data, delivered to S3 for analysis (now exported as CUR 2.0 through AWS Data Exports)"],
                ["AWS Billing Conductor", "Customised billing and showback for resellers and internal charges"],
                ["Billing and Cost Management console / bills", "Invoices and payment details"],
                ["AWS Compute Optimizer", "Which instances are over-provisioned?"],
            ],
        )
        + "<h3>AWS Organizations and consolidated billing</h3>"
        "<ul><li>Link many accounts into an organisation with one <strong>management account</strong> that pays the bill.</li>"
        "<li><strong>Consolidated billing</strong> adds up usage across accounts, so volume discounts (for example tiered S3 pricing) apply to the total.</li>"
        "<li>Use separate accounts to isolate workloads or teams, and SCPs to set guardrails.</li></ul>"
        "<h3>Cost allocation tags</h3>"
        "<p>Tags are key-value labels such as <code>Project=checkout</code>. <strong>AWS-generated tags</strong> and <strong>user-defined tags</strong> become "
        "<strong>cost allocation tags</strong> once you activate them in the Billing console; they then show up in Cost Explorer and the Cost and Usage Report so you can split costs by team or project.</p>"
        + code(
            """
aws ec2 create-tags --resources i-0123456789abcdef0 --tags Key=Project,Value=checkout
aws ce get-cost-and-usage --time-period Start=2026-10-01,End=2026-11-01 \\
  --granularity MONTHLY --metrics UnblendedCost --group-by Type=TAG,Key=Project
"""
        )
        + tip("\"Estimate\" a future architecture means the Pricing Calculator. \"Analyse\" past spend means Cost Explorer. \"Alert\" means Budgets.")
        + trap("Cost allocation tags must be <em>activated</em> before they appear in billing reports, and they are not retroactive.")
    ),
    (
        "AWS Support Plans and Technical Resources",
        "<h3>Support plans</h3>"
        "<p>The CLF-C02 exam guide names these plans. Learn what separates them.</p>"
        + table(
            ["Plan", "Access", "Notable features"],
            [
                ["Basic (free for all)", "Customer service, documentation, forums, AWS re:Post", "Core Trusted Advisor checks, AWS Health Dashboard"],
                ["Developer", "Business-hours email to Cloud Support Associates", "For testing and early development; general guidance within 24 hours"],
                ["Business", "24/7 phone, chat and email to Cloud Support Engineers", "Full set of Trusted Advisor checks; production system down within 1 hour"],
                ["Enterprise On-Ramp", "Adds a pool of Technical Account Managers", "Business-critical system down within 30 minutes; consultative review"],
                ["Enterprise", "Adds a designated Technical Account Manager", "Business-critical system down within 15 minutes; concierge-style support"],
            ],
        )
        + "<p><strong>What changed in the real world.</strong> In December 2025 AWS introduced new plans: <strong>Business Support+</strong>, <strong>Enterprise Support</strong> and "
        "<strong>Unified Operations</strong>. Developer and Business Support closed to new subscriptions then and end on 1 January 2027; Enterprise On-Ramp is being replaced too. "
        "The exam questions still use the plan names in the exam guide, so answer with the guide's wording. The principle is the same: more money buys faster response and more hands-on help. Check the current AWS Support plans page before buying a plan.</p>"
        "<h3>Tools that watch your environment</h3>"
        "<ul>"
        "<li><strong>AWS Trusted Advisor</strong>: checks across cost optimization, performance, security, fault tolerance, service limits and operational excellence. Which checks you can see depends on your plan.</li>"
        "<li><strong>AWS Health Dashboard</strong>: service health and events that affect your account; the <strong>AWS Health API</strong> lets you read them programmatically.</li>"
        "</ul>"
        "<h3>Finding answers and help</h3>"
        "<ul>"
        "<li>Documentation, whitepapers and blogs on aws.amazon.com; <strong>AWS Prescriptive Guidance</strong>, <strong>AWS Knowledge Center</strong>, <strong>AWS re:Post</strong>.</li>"
        "<li><strong>AWS Professional Services</strong> and <strong>AWS Solutions Architects</strong> offer technical assistance; <strong>AWS Managed Services</strong> operates your AWS environment for you. The exam guide also names <strong>AWS IQ</strong>, a marketplace of certified freelancers; AWS discontinued it in May 2026 and now points customers to professional services listed in AWS Marketplace.</li>"
        "<li><strong>AWS Partner Network</strong>: independent software vendors and system integrators who build and deliver solutions. Partners benefit from training, events and co-selling.</li>"
        "<li><strong>AWS Marketplace</strong>: a catalogue of third-party software and services with consolidated AWS billing and governance controls.</li>"
        "<li>Report abuse of AWS resources to <strong>AWS Trust and Safety</strong>.</li>"
        "</ul>"
        + tip("A named Technical Account Manager is the signature of the top Enterprise plan; 24/7 phone access begins at Business.")
        + trap("Developer Support is business-hours email only. Do not choose it for a production workload that needs 24/7 phone help.")
    ),
]

D4_QUIZ = [
    Q(
        "A company will run a database on the same EC2 instance type in one Region, 24 hours a day, for the next three years. Which purchasing option gives a large discount for this steady usage?",
        ["On-Demand Instances", "Spot Instances", "Reserved Instances with a 3-year term", "Capacity Reservations"],
        2,
        "Reserved Instances (like Savings Plans) give up to 72 percent off in exchange for a 1- or 3-year commitment, ideal for steady, predictable usage. On-Demand has no discount, Spot can be interrupted (not suitable for a database that must stay up), and a Capacity Reservation guarantees capacity but no discount by itself.",
    ),
    Q(
        "Which statement about AWS data transfer pricing is correct?",
        [
            "Data transferred into AWS from the internet is generally free",
            "All data transfer within AWS is always free",
            "Data transferred between Regions is free",
            "Data transferred out to the internet is free without limit",
        ],
        0,
        "Inbound transfer from the internet is generally free. Transfer to the internet and between Regions is charged, and not all transfer inside AWS is free.",
    ),
    Q(
        "A finance team wants to see which AWS services caused last quarter's increase in spending, month by month. Which tool should they use?",
        ["AWS Pricing Calculator", "AWS Cost Explorer", "AWS Artifact", "Amazon Inspector"],
        1,
        "AWS Cost Explorer shows historical costs and usage, filtered or grouped by service, account or tag, and can forecast. The Pricing Calculator estimates a planned architecture, Artifact provides compliance reports, and Inspector scans for vulnerabilities.",
    ),
    Q(
        "What must a company do before a user-defined tag such as Project can be used to split costs in billing reports?",
        ["Nothing, tags work automatically", "Activate it as a cost allocation tag in the Billing console", "Move all resources to a single account", "Buy a Business Support plan"],
        1,
        "Tags must be activated as cost allocation tags to appear in Cost Explorer and the Cost and Usage Report. They do not apply to past data, and they have nothing to do with support plans or account structure.",
    ),
    Q(
        "A company needs 24/7 phone and chat access to cloud support engineers and the full set of Trusted Advisor checks. What is the LEAST expensive plan from the exam guide that meets this?",
        ["Basic", "Developer", "Business", "Enterprise"],
        2,
        "Business Support is the lowest plan with 24/7 phone, chat and email access and the full Trusted Advisor checks. Basic and Developer do not include them, and Enterprise costs more than needed.",
    ),
]

# ---------------------------------------------------------------- Readiness
READINESS = (
    "Check your readiness",
    "<p>You have covered all four domains. Now find out where you really stand before booking the exam.</p>"
    "<h3>Step 1: take the free readiness check</h3>"
    "<p>The <strong>free 15-question CLF-C02 readiness check</strong> draws from every domain, takes about 20 minutes and shows your score by domain. "
    "It is on the practice exam page: <a href=\"/mock-tests/aws-certified-cloud-practitioner\">/mock-tests/aws-certified-cloud-practitioner</a>.</p>"
    "<h3>Step 2: use the results to plan your revision</h3>"
    + table(
        ["Domain", "Exam weight", "If you scored below 70%"],
        [
            ["Cloud Concepts", "24%", "Re-read the six advantages, the six pillars and the 7 Rs"],
            ["Security and Compliance", "30%", "Redo the shared responsibility table and the service decoder"],
            ["Cloud Technology and Services", "34%", "Build your own one-page map: compute, storage, database, network, AI, integration"],
            ["Billing, Pricing, and Support", "12%", "Memorise the purchase options and the support plan differences"],
        ],
    )
    + "<p>Work on the heaviest weak domain first. Security (30%) and Technology and Services (34%) together are almost two thirds of the exam.</p>"
    "<h3>Step 3: practise under exam conditions</h3>"
    "<p>Take the full-length timed practice exams at <a href=\"/mock-tests/aws-certified-cloud-practitioner\">/mock-tests/aws-certified-cloud-practitioner</a>. "
    "The exam has 65 questions (50 scored, 15 unscored) in 90 minutes, and you need a scaled score of 700 out of 1,000 to pass. Review every explanation, including the questions you got right by guessing.</p>"
    "<h3>Step 4: book when you are consistently ready</h3>"
    "<p>When your practice scores stay above about 80 percent across several attempts, book the exam with Pearson VUE (test centre or online proctored). Always read the current exam guide on the official AWS certification page for the latest details.</p>"
    "<h3>Exam day checklist</h3>"
    "<ul><li>Read each question twice; underline the requirement words: <em>most cost-effective</em>, <em>least operational overhead</em>, <em>most secure</em>.</li>"
    "<li>Eliminate two options first; flag and return to long questions.</li>"
    "<li>Never leave a question unanswered: there is no penalty for guessing.</li>"
    "<li>Keep time: roughly 80 seconds per question.</li></ul>"
    + tip("\"Least operational overhead\" almost always points to a managed or serverless service.")
    + "<p>Good luck from the WebMagic Informatica team.</p>",
)

SECTIONS = [
    PrepSection("Cloud Concepts", D1_LESSONS, D1_QUIZ),
    PrepSection("Security and Compliance", D2_LESSONS, D2_QUIZ),
    PrepSection("Cloud Technology and Services", D3_LESSONS, D3_QUIZ),
    PrepSection("Billing, Pricing, and Support", D4_LESSONS, D4_QUIZ),
    PrepSection("Final readiness check", [READINESS]),
]


async def main() -> None:
    await sync_prep_course(
        slug=SLUG,
        copy=COPY,
        category_slugs=["cloud-computing", "cloud", "devops"],
        tools=TOOLS,
        sections=SECTIONS,
        cert_slug=CERT_SLUG,
    )


if __name__ == "__main__":
    asyncio.run(main())
