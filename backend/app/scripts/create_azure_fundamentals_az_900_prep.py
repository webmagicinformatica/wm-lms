"""Creates or updates the "Azure Fundamentals (AZ-900) Prep" course.

A free, self-paced, written exam-prep course: one section per official AZ-900 exam
domain (the same domain names as data/mock_tests/azure-fundamentals-az-900.json, so the
mock-test study plan can match them), written lessons, a 5-question quiz per section and
a closing "Check your readiness" lesson. Content follows the AZ-900 study guide (skills
measured as of 20 July 2026) and was checked against it in November 2026.

The course is linked to the "azure-fundamentals-az-900" certification (as the "Exam
prep" step) when that certification exists; otherwise a warning is printed.

Safe to re-run: everything is updated in place and nothing is duplicated or deleted
(see prep_course_common.py).

Usage: docker compose exec backend python -m app.scripts.create_azure_fundamentals_az_900_prep
"""

import asyncio

from app.scripts.prep_course_common import PrepSection, Q, code, sync_prep_course, table, tip, trap

SLUG = "azure-fundamentals-az-900-prep"
CERT_SLUG = "azure-fundamentals-az-900"

COPY = {
    "title": "Azure Fundamentals (AZ-900) Prep",
    "description": (
        "<p>A free, self-paced study course for the <strong>Microsoft Azure Fundamentals (AZ-900)</strong> exam. It follows "
        "the official skills outline domain by domain: cloud concepts, Azure architecture and services, and Azure management "
        "and governance.</p>"
        "<p>Each lesson explains what the exam expects you to recognise, with comparison tables, real Azure CLI, PowerShell, "
        "Bicep and policy examples, exam tips and the traps that catch candidates. Every section ends with a five-question "
        "quiz with explained answers, and the course finishes with a readiness plan that links to our full-length practice "
        "exams and the free 15-question readiness check.</p>"
    ),
    "highlights": [
        "Follows the official AZ-900 skills outline (updated July 2026), one section per exam domain",
        "16 written lessons with tables, CLI, PowerShell and Bicep examples, exam tips and common traps",
        "A 5-question quiz with explanations at the end of every domain",
        "Ends with a readiness plan, full practice exams and a free 15-question readiness check",
        "Free, self-paced and no Azure experience needed",
    ],
    "who_this_is_for": [
        "Anyone starting an Azure or Microsoft cloud career",
        "Sales, project, finance and support professionals who work with Azure teams",
        "IT staff and developers who want a solid base before AZ-104, AZ-204 or other role-based exams",
    ],
    "prerequisites": [
        "No Azure or cloud experience needed",
        "Familiarity with basic IT ideas (servers, networks, storage) helps but is not required",
        "A free Azure account is optional, for trying the examples",
    ],
    "learning_outcomes": [
        "Explain cloud models, the consumption-based model, shared responsibility and IaaS, PaaS and SaaS",
        "Describe Azure regions, availability zones, subscriptions, management groups and resource groups",
        "Choose between virtual machines, containers, App Service and Azure Functions",
        "Describe virtual networks, VPN Gateway, ExpressRoute and private endpoints",
        "Compare Azure Storage services, tiers and redundancy options",
        "Explain Microsoft Entra ID, Conditional Access, RBAC, Zero Trust and Microsoft Defender for Cloud",
        "Use cost tools, tags, Azure Policy, resource locks, Azure Arc, ARM templates and Azure Monitor correctly",
    ],
    "seo_title": "Azure Fundamentals AZ-900 Prep Course | Free Study Guide and Quizzes",
    "seo_description": (
        "Free Microsoft Azure Fundamentals (AZ-900) prep course: lessons for every exam domain, section quizzes with "
        "explanations, and a link to full practice exams and a free readiness check."
    ),
}

TOOLS = ["Microsoft Azure", "Microsoft Entra ID", "Azure Policy", "Azure Monitor", "Azure CLI", "Bicep"]

# ---------------------------------------------------------------- Domain 1
D1_LESSONS = [
    (
        "Cloud Computing, Cloud Models and the Consumption Model",
        "<p><strong>Cloud computing</strong> is delivering computing services (servers, storage, databases, networking, software, analytics) over the internet, "
        "on demand, from a provider's data centers. You rent what you need instead of buying and running hardware.</p>"
        "<h3>Public, private and hybrid cloud</h3>"
        + table(
            ["Model", "Who owns the hardware", "Good for", "Watch out for"],
            [
                ["Public cloud", "The provider (for example Microsoft); resources are shared by many customers, logically isolated", "Fast start, no capital cost, scale and elasticity", "Less control over physical infrastructure"],
                ["Private cloud", "You (or a dedicated host); used by one organisation", "Strict control, special compliance needs", "You pay for and maintain capacity"],
                ["Hybrid cloud", "A mix, connected to each other", "Keep sensitive data on-premises, burst to the cloud; gradual migration", "More complexity in networking and management"],
            ],
        )
        + "<p>Hybrid is common because few organisations move everything at once. Azure Arc and ExpressRoute, which you meet later, support hybrid setups.</p>"
        "<h3>The consumption-based model</h3>"
        "<p>You pay only for what you use, billed per second, minute or hour depending on the service. There is no up-front purchase of hardware.</p>"
        + table(
            ["", "Capital expenditure (CapEx)", "Operational expenditure (OpEx)"],
            [
                ["What", "Spend up front on physical infrastructure", "Spend as you consume services"],
                ["Example", "Buying servers for a data center", "Paying monthly for virtual machines"],
                ["Cost shape", "Big up-front, depreciated over years", "Pay as you go, usually deductible in the period"],
                ["Risk", "Over-buying (unused) or under-buying (shortage)", "Costs rise with use, so monitor"],
            ],
        )
        + "<h3>Cloud pricing models compared</h3>"
        "<ul>"
        "<li><strong>Pay-as-you-go</strong>: no commitment, highest unit price, the most flexible.</li>"
        "<li><strong>Reservations and savings plans</strong>: commit to 1 or 3 years of usage for a discount.</li>"
        "<li><strong>Spot pricing</strong>: unused capacity at deep discounts, can be evicted.</li>"
        "</ul>"
        + tip("\"Pay only for what you use\" and \"no up-front hardware cost\" both signal the consumption-based model, which is OpEx.")
        + trap("Moving to the cloud does not <em>guarantee</em> lower cost. It shifts cost from CapEx to OpEx and gives you the tools to manage it; unmanaged resources still cost money.")
    ),
    (
        "Benefits of Cloud Services",
        "<p>The skills outline groups cloud benefits into four pairs: high availability and scalability, reliability and predictability, security and governance, and manageability. Learn what each word means in practice.</p>"
        + table(
            ["Benefit", "Meaning", "Azure example"],
            [
                ["High availability", "The service stays up for a very high percentage of time, often measured by an SLA (such as 99.99%)", "VMs spread over availability zones"],
                ["Scalability", "Adjust resources to the load", "Scale up (bigger VM) or scale out (more instances); autoscale rules"],
                ["Elasticity", "Scale automatically in and out with demand", "Virtual Machine Scale Sets, App Service autoscale"],
                ["Reliability", "Recover from failure and keep working", "Geo-redundant storage, redundancy across regions"],
                ["Predictability", "Predictable performance and predictable cost", "Autoscale keeps response times steady; Pricing calculator and budgets forecast costs"],
                ["Security", "Built-in protections and shared responsibility", "Microsoft Defender for Cloud, encryption by default"],
                ["Governance", "Rules and standards enforced consistently", "Azure Policy, resource locks, tags"],
                ["Manageability", "Easy to manage and monitor, from the cloud and of the cloud", "Portal, CLI, templates, Azure Monitor, autoscaling"],
            ],
        )
        + "<h3>Scale up versus scale out</h3>"
        + table(
            ["", "Vertical (scale up/down)", "Horizontal (scale out/in)"],
            [
                ["How", "Change the size of one resource", "Add or remove instances"],
                ["Example", "Resize a VM from 2 to 8 vCPUs", "Go from 2 to 10 web server VMs"],
                ["Downtime", "Often needs a restart", "Usually none, with a load balancer"],
            ],
        )
        + "<h3>Two kinds of predictability</h3>"
        "<ul><li><strong>Performance</strong>: autoscale and load balancing keep the application responsive under load.</li>"
        "<li><strong>Cost</strong>: tools such as the pricing calculator, budgets and cost analysis show where money goes before and after you spend it.</li></ul>"
        + code("az vm resize --resource-group rg-demo --name vm-web01 --size Standard_D4s_v5")
        + tip("A question about handling a sudden surge <em>automatically</em> points to scalability/elasticity; one about surviving a data center failure points to high availability or reliability.")
        + trap("High availability (stay up) and disaster recovery (recover after a major loss) are related but not the same thing.")
    ),
    (
        "The Shared Responsibility Model and IaaS, PaaS, SaaS",
        "<p>In the cloud you and Microsoft share duties. <strong>Microsoft always owns</strong> the physical datacenter, hosts, and network. "
        "<strong>The customer always owns</strong> their data, their accounts and identities, and their devices. Everything in between depends on the service type.</p>"
        + table(
            ["Layer", "On-premises", "IaaS", "PaaS", "SaaS"],
            [
                ["Information and data", "You", "You", "You", "You"],
                ["Devices (mobile and PCs)", "You", "You", "You", "You"],
                ["Accounts and identities", "You", "You", "You", "You"],
                ["Identity and directory infrastructure", "You", "You", "Shared", "Shared"],
                ["Applications", "You", "You", "Shared", "Microsoft"],
                ["Network controls", "You", "You", "Shared", "Microsoft"],
                ["Operating system", "You", "You", "Microsoft", "Microsoft"],
                ["Physical hosts", "You", "Microsoft", "Microsoft", "Microsoft"],
                ["Physical network", "You", "Microsoft", "Microsoft", "Microsoft"],
                ["Physical datacenter", "You", "Microsoft", "Microsoft", "Microsoft"],
            ],
        )
        + "<h3>The three service types</h3>"
        + table(
            ["Type", "You get", "Azure examples", "Use when"],
            [
                ["IaaS", "Virtual machines, networks and storage you configure", "Azure Virtual Machines, Virtual Network, Disk Storage", "Lift and shift, full OS control, custom software"],
                ["PaaS", "A managed platform to run your code or database", "Azure App Service, Azure SQL Database, Azure Functions", "Develop and deploy without managing servers or patching OS"],
                ["SaaS", "Finished software you use over the internet", "Microsoft 365, Dynamics 365", "You just need the application"],
            ],
        )
        + "<p><em>Shared</em> means both sides have duties: for example, in PaaS Microsoft runs the application platform while you configure and secure your own application and its network settings. Moving from IaaS to PaaS to SaaS, you manage less and Microsoft manages more, but you gain less control.</p>"
        "<h3>Worked examples</h3>"
        "<ul>"
        "<li>A team installs SQL Server on an Azure VM: IaaS. They patch the OS and the database. If the same team uses <strong>Azure SQL Database</strong> instead, Microsoft patches both: PaaS.</li>"
        "<li>A company's staff use Exchange Online: SaaS. Microsoft runs everything; the company still manages <em>user accounts and the data</em>.</li>"
        "</ul>"
        + tip("The IaaS keyword is \"you manage the operating system\". The PaaS keyword is \"focus on the application\". The SaaS keyword is \"subscribe and use\".")
        + trap("Even in SaaS the customer is responsible for information and data, identities, and devices. Nothing removes those.")
    ),
    (
        "Serverless and Picking the Right Cloud Approach",
        "<p><strong>Serverless</strong> does not mean there are no servers. It means <em>you do not provision or manage them</em>: the platform allocates resources, "
        "scales automatically (including to zero), and you pay only when your code runs.</p>"
        "<h3>Azure serverless services</h3>"
        + table(
            ["Service", "What it does"],
            [
                ["Azure Functions", "Run small pieces of code in response to events (HTTP, timers, queue messages)"],
                ["Azure Logic Apps", "Build workflows that connect services with a visual designer"],
                ["Azure Container Apps", "Run containers with built-in scale and no orchestration to manage"],
                ["Azure Event Grid", "Route events between services"],
            ],
        )
        + "<p>A minimal HTTP-triggered function in Python (v2 programming model):</p>"
        + code(
            """
import azure.functions as func

app = func.FunctionApp()

@app.route(route="hello", auth_level=func.AuthLevel.ANONYMOUS)
def hello(req: func.HttpRequest) -> func.HttpResponse:
    name = req.params.get("name", "world")
    return func.HttpResponse(f"Hello, {name}!")
"""
        )
        + "<h3>Choosing between service types</h3>"
        + table(
            ["Situation", "Best fit"],
            [
                ["Move an existing app unchanged and keep OS control", "IaaS (virtual machines)"],
                ["New web app, no wish to manage servers", "PaaS (App Service)"],
                ["Code that runs a few times a day on events, cost sensitive", "Serverless (Functions)"],
                ["Email and office tools for employees", "SaaS (Microsoft 365)"],
                ["Keep regulated data in your own building but use cloud for analytics", "Hybrid cloud"],
            ],
        )
        + tip("\"Pay only when the code runs\" and \"automatic scaling, no server management\" describe serverless.")
        + trap("Serverless suits event-driven, short-running work. Long-running, steady, heavily customised workloads often fit VMs or containers better.")
    ),
]

D1_QUIZ = [
    Q(
        "A company replaces a purchased server room with Azure services billed monthly according to usage. Which type of spending change is this?",
        ["From operational expenditure to capital expenditure", "From capital expenditure to operational expenditure", "From variable cost to fixed cost", "From OpEx to depreciation"],
        1,
        "Buying hardware is CapEx; paying for cloud services as consumed is OpEx. The other options describe the reverse or unrelated changes.",
    ),
    Q(
        "A retailer's website needs additional web servers during holiday sales and fewer afterwards, automatically. Which cloud benefit is this?",
        ["Elasticity", "Data sovereignty", "Disaster recovery", "Governance"],
        0,
        "Elasticity is automatic scaling out and in with demand. Governance is about rules, disaster recovery is about recovering from loss, and data sovereignty is about data location.",
    ),
    Q(
        "A company hosts a custom application on Azure virtual machines. Which task is Microsoft responsible for?",
        ["Installing operating system updates on the VMs", "Managing user accounts of the application", "Maintaining the physical hosts and datacenter facilities", "Configuring the application's firewall rules"],
        2,
        "Microsoft is always responsible for the physical hosts and facilities. With IaaS the customer handles the guest OS, applications, accounts and configuration.",
    ),
    Q(
        "A company ran some workloads in its own datacenter connected to Azure. It has now moved everything to Azure and closed the datacenter. Which cloud model does it use now?",
        ["Hybrid cloud", "Private cloud", "Public cloud", "Multi-region private cloud"],
        2,
        "With every workload in Azure and no on-premises resources left, the company uses the public cloud: hardware owned by the provider and shared, with logical isolation, by many customers. Before the move, the mix of its own datacenter and Azure was hybrid; a private cloud would be used by one organisation only.",
    ),
    Q(
        "Which statement about serverless computing in Azure is correct?",
        ["No physical servers are involved at all", "You do not provision or manage servers, and you typically pay only when your code runs", "You must choose and patch the operating system", "It runs only in your own datacenter"],
        1,
        "Serverless still runs on servers, but Azure provisions, scales and maintains them, and consumption plans bill per execution. You do not patch an OS (that is IaaS), and services such as Azure Functions run in Azure.",
    ),
]

# ---------------------------------------------------------------- Domain 2
D2_LESSONS = [
    (
        "Core Architecture: Regions, Zones, Subscriptions and Resource Groups",
        "<h3>The physical side</h3>"
        + table(
            ["Piece", "What it is", "Key facts"],
            [
                ["Datacenter", "A physical building with servers, power, cooling and networking", "You never choose one directly"],
                ["Region", "A set of datacenters deployed in a latency-defined perimeter and connected by a dedicated network", "You choose a region when you create most resources"],
                ["Availability zone", "A physically separate location within a region, with independent power, cooling and networking", "Regions that support zones have at least three; protects against datacenter failure"],
                ["Region pair", "Two regions in the same geography, usually at least 300 miles apart", "Updates are rolled out to one region of a pair at a time; recovery of one region is prioritised in a widespread outage. Some newer regions have no pair and rely on availability zones"],
                ["Sovereign region", "Isolated instances for specific compliance or government needs", "Azure Government (US) and Azure operated by 21Vianet (China)"],
            ],
        )
        + "<p>Services are <strong>zonal</strong> (pinned to a zone, for example a VM), <strong>zone-redundant</strong> (replicated across zones automatically) or not zone-aware. "
        "Putting VMs in two or more zones gives a higher SLA (99.99%) than a single VM.</p>"
        "<h3>The logical side: resources and containers</h3>"
        "<ul>"
        "<li>A <strong>resource</strong> is a manageable item such as a VM, a storage account or a virtual network.</li>"
        "<li>A <strong>resource group</strong> is a logical container for related resources. Each resource lives in exactly one resource group; deleting the group deletes everything in it. Resource groups cannot be nested.</li>"
        "<li>A <strong>subscription</strong> is a billing and access boundary and the unit for quotas. An account can have many subscriptions.</li>"
        "<li>A <strong>management group</strong> organises subscriptions so that policies and access apply to many at once.</li>"
        "</ul>"
        "<pre><code>Tenant root management group\n  +-- Management group: Production\n  |     +-- Subscription: Prod-Web\n  |           +-- Resource group: rg-web-prod\n  |                 +-- VM, storage account, virtual network\n  +-- Management group: Development\n        +-- Subscription: Dev-Test</code></pre>"
        "<p>Policies and role assignments <strong>inherit downward</strong> through this hierarchy.</p>"
        + code(
            """
az group create --name rg-demo --location centralindia
az group list --output table
az group delete --name rg-demo --yes
"""
        )
        + tip("To apply a rule to many subscriptions at once, use a <strong>management group</strong>. To clean up a whole project in one action, delete the <strong>resource group</strong>.")
        + trap("A region pair is for resilience and update sequencing; it does not mean your data is replicated automatically. That depends on the redundancy option you choose.")
    ),
    (
        "Compute Services: VMs, Containers and App Hosting",
        "<h3>Virtual machines and related options</h3>"
        + table(
            ["Service", "Purpose"],
            [
                ["Azure Virtual Machines", "IaaS: full control of OS and software; you patch and secure the guest OS"],
                ["Virtual Machine Scale Sets", "A group of identical, load-balanced VMs that scale automatically"],
                ["Availability sets", "Spread VMs over fault domains and update domains inside a datacenter to limit planned and unplanned outages (99.95% SLA)"],
                ["Availability zones", "Place VMs in separate datacenters of a region (99.99% SLA when two or more zones are used)"],
                ["Azure Virtual Desktop", "Cloud-hosted Windows desktops and apps, including multi-session Windows 11"],
            ],
        )
        + "<p>To run a VM you need more than compute: a <strong>disk</strong> (storage), a <strong>network interface</strong> in a <strong>virtual network</strong>, and an OS <strong>image</strong>. "
        "Optionally a public IP and a network security group.</p>"
        + code(
            """
az vm create \\
  --resource-group rg-demo --name vm-web01 \\
  --image Ubuntu2204 --size Standard_B2s \\
  --admin-username azureuser --generate-ssh-keys
"""
        )
        + "<h3>Containers</h3>"
        + table(
            ["Service", "Use when"],
            [
                ["Azure Container Instances (ACI)", "Run a container quickly with no orchestration, billed per second"],
                ["Azure Kubernetes Service (AKS)", "Run and orchestrate many containers with Kubernetes"],
                ["Azure Container Apps", "Serverless containers with autoscale, built on Kubernetes you do not manage"],
            ],
        )
        + "<p>Containers share the host OS kernel, so they start faster and use fewer resources than VMs.</p>"
        "<h3>Hosting applications</h3>"
        + table(
            ["Option", "Level", "Best for"],
            [
                ["Azure App Service", "PaaS", "Web apps, REST APIs and mobile back ends with autoscale and deployment slots; no OS management"],
                ["Azure Functions", "Serverless", "Event-driven code"],
                ["Containers (ACI, AKS, Container Apps)", "Container platform", "Portable packaged apps and microservices"],
                ["Virtual machines", "IaaS", "Full control, legacy apps, custom software"],
            ],
        )
        + tip("Need to scale identical VMs automatically? <strong>Scale Sets</strong>. Need many containers managed together? <strong>AKS</strong>. Just a web app? <strong>App Service</strong>.")
        + trap("Availability sets protect against failures <em>inside</em> a datacenter; availability zones protect against the loss of a whole datacenter.")
    ),
    (
        "Networking: Virtual Networks, VPN Gateway, ExpressRoute and Endpoints",
        "<p>An <strong>Azure Virtual Network (VNet)</strong> is your private network in Azure. Resources in a VNet can talk to each other by default and are isolated from other VNets.</p>"
        + table(
            ["Concept", "What it does"],
            [
                ["Subnet", "A range of addresses inside a VNet used to segment resources"],
                ["Network security group (NSG)", "Allow/deny rules for traffic to subnets or NICs"],
                ["VNet peering", "Connects two VNets (same or different regions) over the Microsoft backbone; not transitive"],
                ["Azure DNS", "Hosts DNS zones and answers queries using Microsoft's global network"],
                ["Load Balancer / Application Gateway", "Distribute traffic (layer 4 / layer 7 with web firewall)"],
            ],
        )
        + code(
            """
az network vnet create -g rg-demo -n vnet-main --address-prefix 10.0.0.0/16 \\
  --subnet-name web --subnet-prefix 10.0.1.0/24
"""
        )
        + "<h3>Connecting on-premises to Azure</h3>"
        + table(
            ["", "VPN Gateway", "ExpressRoute"],
            [
                ["Path", "Encrypted tunnel over the public internet", "Private connection through a connectivity provider, not over the public internet"],
                ["Speed / reliability", "Depends on the internet", "Higher bandwidth, predictable latency, SLA-backed"],
                ["Types", "Site-to-site, point-to-site, VNet-to-VNet", "Via provider, exchange or direct port"],
                ["Setup", "Quick, lower cost", "Longer lead time, higher cost"],
            ],
        )
        + "<h3>Public and private endpoints</h3>"
        "<p>Many Azure PaaS services (Storage, SQL) have a <strong>public endpoint</strong> reachable over the internet. A <strong>private endpoint</strong> "
        "(through <strong>Azure Private Link</strong>) gives the service a <em>private IP address inside your VNet</em>, so traffic stays on the private network and you can disable public access.</p>"
        + tip("\"Private, dedicated connection that does not use the public internet\" is ExpressRoute. \"Encrypted over the internet\" is VPN Gateway.")
        + trap("VNet peering is not transitive: if A peers with B and B peers with C, A cannot reach C unless you peer A with C or use a hub design.")
    ),
    (
        "Storage Services, Tiers and Redundancy",
        "<h3>Azure Storage services</h3>"
        + table(
            ["Service", "Stores", "Use for"],
            [
                ["Blob Storage", "Unstructured objects (files, images, backups)", "Websites, streaming, data lakes, archives"],
                ["Azure Files", "Managed file shares (SMB and NFS)", "Replace file servers, lift and shift apps"],
                ["Queue Storage", "Messages", "Decouple application components"],
                ["Table Storage", "NoSQL key-attribute data", "Flexible, low-cost structured data"],
                ["Azure managed disks", "Block storage for VMs (managed by Azure, not created inside your storage account)", "VM operating system and data disks"],
            ],
        )
        + "<p>Blobs, files, queues and tables live in a <strong>storage account</strong>, which has a globally unique name and its own endpoint, such as <code>https://stdemo2026web.blob.core.windows.net</code>.</p>"
        + table(
            ["Storage account type", "Supports", "Use for"],
            [
                ["Standard general-purpose v2", "Blob (including Data Lake Storage), Files, Queue, Table", "Most scenarios; the default choice"],
                ["Premium block blobs", "Block blobs", "High transaction rates or low latency"],
                ["Premium file shares", "Azure Files", "Enterprise or high-performance file shares"],
                ["Premium page blobs", "Page blobs", "Page blob workloads only"],
            ],
        )
        + "<h3>Access tiers for blobs</h3>"
        + table(
            ["Tier", "Access", "Storage cost / access cost", "Minimum retention"],
            [
                ["Hot", "Frequent", "Highest / lowest", "None"],
                ["Cool", "Infrequent", "Lower / higher", "30 days"],
                ["Cold", "Rare", "Lower still / higher", "90 days"],
                ["Archive", "Almost never; offline, must be rehydrated (hours)", "Lowest / highest", "180 days"],
            ],
        )
        + "<h3>Redundancy options</h3>"
        + table(
            ["Option", "Copies", "Protects against"],
            [
                ["LRS (locally redundant)", "3 in one datacenter", "Disk or rack failure"],
                ["ZRS (zone-redundant)", "3 across availability zones in the primary region", "Datacenter (zone) failure"],
                ["GRS (geo-redundant)", "LRS in primary plus LRS copy in the paired region", "Regional outage"],
                ["GZRS (geo-zone-redundant)", "ZRS in primary plus LRS copy in the paired region", "Zone and regional failures"],
            ],
        )
        + "<p>Add <strong>read access</strong> (RA-GRS, RA-GZRS) to read from the secondary region at any time.</p>"
        + code(
            """
az storage account create -g rg-demo -n stdemo2026web --sku Standard_GZRS --kind StorageV2 \\
  --access-tier Hot --location centralindia
"""
        )
        + "<h3>Moving data and servers</h3>"
        + table(
            ["Tool", "Purpose"],
            [
                ["AzCopy", "Command-line tool to copy blobs and files"],
                ["Azure Storage Explorer", "Graphical app to manage storage accounts"],
                ["Azure File Sync", "Cache Azure Files shares on Windows Servers on-premises"],
                ["Azure Migrate", "Central hub to discover, assess and migrate servers, databases and web apps"],
                ["Azure Data Box", "Physical device to ship very large data sets offline"],
            ],
        )
        + tip("Cheapest long-term storage for data you almost never read: <strong>Archive</strong> tier. Survives losing a whole region: <strong>GRS or GZRS</strong>.")
        + trap("Archive blobs cannot be read directly; you must rehydrate them to Hot or Cool first, which takes hours.")
    ),
    (
        "Identity and Access: Microsoft Entra ID, Conditional Access and RBAC",
        "<h3>Directory services</h3>"
        "<ul>"
        "<li><strong>Microsoft Entra ID</strong> (formerly Azure Active Directory) is Microsoft's cloud identity and access management service for sign-in to Microsoft 365, Azure and thousands of SaaS apps.</li>"
        "<li><strong>Microsoft Entra Domain Services</strong> provides managed domain controllers in Azure: domain join, group policy, LDAP and Kerberos/NTLM, without running your own domain controllers.</li>"
        "</ul>"
        "<h3>Authentication methods</h3>"
        + table(
            ["Method", "Idea"],
            [
                ["Single sign-on (SSO)", "Sign in once, access many applications"],
                ["Multifactor authentication (MFA)", "Two or more factors: something you know, have or are"],
                ["Passwordless", "Replace the password with Windows Hello for Business, the Microsoft Authenticator app or FIDO2 security keys"],
            ],
        )
        + "<p><strong>External identities</strong> let people outside your organisation use your apps or collaborate: business guests (B2B) and customers, with their own accounts, through Microsoft Entra External ID.</p>"
        "<h3>Conditional Access</h3>"
        "<p>Conditional Access is the policy engine of Zero Trust: <strong>if</strong> signals (user, location, device state, application, risk) <strong>then</strong> a decision "
        "(block, allow, or require MFA or a compliant device). Example: require MFA when an administrator signs in from outside the corporate network.</p>"
        "<h3>Azure role-based access control (RBAC)</h3>"
        "<p>RBAC controls <em>what authenticated people can do with Azure resources</em>. A role assignment combines a <strong>security principal</strong>, a <strong>role definition</strong> and a <strong>scope</strong> "
        "(management group, subscription, resource group or resource). Permissions are inherited down the scope.</p>"
        + table(
            ["Built-in role", "Can"],
            [
                ["Owner", "Everything, including granting access to others"],
                ["Contributor", "Create and manage resources, but not grant access"],
                ["Reader", "View only"],
                ["User Access Administrator", "Manage access only"],
            ],
        )
        + code("az role assignment create --assignee user@example.com --role Reader --scope /subscriptions/<subscription-id>/resourceGroups/rg-demo")
        + tip("<strong>Authentication</strong> (who are you?) is Entra ID. <strong>Authorisation</strong> (what may you do in Azure?) is RBAC. Conditional Access decides <em>how</em> you may sign in.")
        + trap("RBAC is about Azure resources; Microsoft Entra roles manage the directory itself (such as resetting passwords). Do not mix them up.")
    ),
    (
        "Zero Trust, Defense in Depth and Microsoft Defender for Cloud",
        "<h3>Zero Trust</h3>"
        "<p>Zero Trust assumes the network is not automatically safe. Its three principles:</p>"
        "<ol><li><strong>Verify explicitly</strong>: authenticate and authorise on all available data points.</li>"
        "<li><strong>Use least privilege access</strong>: limit access with just-in-time and just-enough permissions.</li>"
        "<li><strong>Assume breach</strong>: segment access, encrypt, and monitor to limit damage.</li></ol>"
        "<h3>Defense in depth</h3>"
        "<p>Use several layers so that if one fails, the next still protects you.</p>"
        + table(
            ["Layer", "Examples"],
            [
                ["Physical security", "Datacenter access controls"],
                ["Identity and access", "Entra ID, MFA, Conditional Access"],
                ["Perimeter", "DDoS protection"],
                ["Network", "NSGs, segmentation, private endpoints"],
                ["Compute", "Patching, endpoint protection, secure VM access"],
                ["Application", "Secure code, secrets in Key Vault"],
                ["Data", "Encryption at rest and in transit"],
            ],
        )
        + "<h3>Microsoft Defender for Cloud</h3>"
        "<p>A cloud security posture management (CSPM) and workload protection platform for Azure, hybrid and other clouds.</p>"
        "<ul><li><strong>Assess</strong>: continuously checks your configuration, shows a <strong>secure score</strong> and recommends fixes.</li>"
        "<li><strong>Protect</strong>: Defender plans give threat detection for servers, databases, storage, containers and more.</li>"
        "<li><strong>Cover other places</strong>: works for on-premises servers through Azure Arc and for other clouds.</li></ul>"
        + tip("Words like \"secure score\", \"security recommendations\" and \"threat protection for workloads\" mean Microsoft Defender for Cloud.")
        + trap("Defense in depth is about <em>layers</em>; Zero Trust is about <em>never trusting by location</em>. A question that mentions the physical-to-data layers is defense in depth.")
    ),
]

D2_QUIZ = [
    Q(
        "A team placed all resources for a short project in a dedicated resource group. When the project ends, what is the quickest way to remove every resource?",
        ["Delete the resource group", "Delete the management group above the subscription", "Remove all tags from the resources", "Apply a ReadOnly lock"],
        0,
        "Deleting a resource group deletes every resource inside it in one action. You cannot delete a management group that still contains subscriptions, tags only label resources, and a ReadOnly lock would stop changes rather than remove anything.",
    ),
    Q(
        "Which Azure feature places virtual machines in physically separate datacenters within one region to protect against a datacenter failure?",
        ["Availability sets", "Availability zones", "Resource locks", "Region pairs"],
        1,
        "Availability zones are separate locations (own power, cooling, networking) within a region. Availability sets spread VMs within a datacenter, and region pairs are about different regions.",
    ),
    Q(
        "Virtual machines must reach an Azure SQL database through a private IP address inside their virtual network, and public access to the database must be disabled. What should be used?",
        ["A private endpoint (Azure Private Link)", "The database's public endpoint with a firewall rule", "Azure DNS public zones", "VNet peering to a second virtual network"],
        0,
        "A private endpoint gives the service a private IP address in your virtual network, so traffic stays private and public access can be turned off. A public endpoint is still reachable from the internet, Azure DNS only resolves names, and peering connects virtual networks to each other, not to a PaaS service.",
    ),
    Q(
        "Data must stay available even if an entire Azure region is lost, and the application needs to read from the secondary region when needed. Which redundancy option fits?",
        ["LRS", "ZRS", "RA-GRS", "Cool tier"],
        2,
        "RA-GRS replicates to a paired region and allows read access to the secondary. LRS and ZRS stay within one region, and the access tier is about cost, not redundancy.",
    ),
    Q(
        "An administrator wants a user to be able to create and manage VMs in a resource group but not to grant access to others. Which built-in role should be assigned at the resource group scope?",
        ["Owner", "Reader", "Contributor", "User Access Administrator"],
        2,
        "Contributor can create and manage resources but cannot assign roles. Owner can also grant access, Reader can only view, and User Access Administrator only manages access.",
    ),
]

# ---------------------------------------------------------------- Domain 3
D3_LESSONS = [
    (
        "Cost Management: What Drives Cost, Pricing Calculator and Tags",
        "<h3>Factors that affect cost</h3>"
        + table(
            ["Factor", "Why it matters"],
            [
                ["Resource type and size", "A larger VM or premium SSD costs more; each service has its own meters"],
                ["Consumption", "Pay-as-you-go grows with usage; reserved capacity reduces the rate for steady use"],
                ["Region (geography)", "Prices differ between regions"],
                ["Bandwidth", "Inbound data is free; outbound data (egress) beyond a free allowance is charged, and so is data moving between some regions or zones"],
                ["Subscription type", "Free trial, pay-as-you-go, enterprise agreement and others offer different terms"],
                ["Azure Marketplace", "Third-party software adds its own charges"],
            ],
        )
        + "<h3>Ways to lower the bill</h3>"
        "<ul>"
        "<li><strong>Azure Reservations</strong> and <strong>savings plans</strong>: commit for 1 or 3 years for a discount on steady usage.</li>"
        "<li><strong>Azure Hybrid Benefit</strong>: use existing Windows Server or SQL Server licences with Software Assurance.</li>"
        "<li><strong>Spot VMs</strong>: deep discounts for interruptible work.</li>"
        "<li>Resize or deallocate idle resources. A stopped (deallocated) VM stops compute charges, but its disks still cost money.</li>"
        "</ul>"
        "<h3>Pricing calculator and Cost Management</h3>"
        + table(
            ["Tool", "Use it to"],
            [
                ["Pricing calculator", "Estimate the cost of services <em>before</em> you deploy them, by region, tier and usage"],
                ["Microsoft Cost Management", "Analyse actual spending, set budgets and alerts, find cost-saving recommendations"],
                ["Azure Advisor (cost recommendations)", "Find underused resources"],
            ],
        )
        + "<h3>Tags</h3>"
        "<p>A <strong>tag</strong> is a name-value pair on a resource, resource group or subscription, such as <code>CostCenter: Marketing</code>. Tags organise resources and let cost reports be grouped by team, project or environment.</p>"
        "<p>Tags are <strong>not inherited by default</strong> from a resource group to its resources (Azure Policy can enforce or copy them).</p>"
        + code(
            """
az tag update --resource-id /subscriptions/<id>/resourceGroups/rg-demo --operation merge \\
  --tags CostCenter=Marketing Environment=Prod
"""
        )
        + tip("\"How much <em>will</em> it cost?\" is the pricing calculator. \"How much <em>did</em> we spend?\" is Cost Management.")
        + trap("Tags do not change how a resource behaves or restrict access; they are labels for organisation and cost reporting.")
    ),
    (
        "Governance and Compliance: Microsoft Purview, Azure Policy and Resource Locks",
        "<p>Three tools, three different jobs. Exam questions test whether you can tell them apart.</p>"
        + table(
            ["Tool", "Purpose", "Example"],
            [
                ["Azure Policy", "Enforce and audit rules for resource <em>properties</em>", "Only allow deployments in India regions; require a CostCenter tag"],
                ["Resource locks", "Prevent accidental <em>deletion or change</em> regardless of permissions", "Lock the production database resource group against deletion"],
                ["Azure RBAC", "Control <em>who</em> can perform actions", "Give a team Reader access"],
                ["Microsoft Purview", "Govern and protect <em>data</em> across your estate", "Discover and classify sensitive data and see its lineage"],
            ],
        )
        + "<h3>Azure Policy</h3>"
        "<p>A policy definition describes a condition and an effect (<em>deny</em>, <em>audit</em>, <em>modify</em>, <em>deployIfNotExists</em>). Related policies are grouped into an <strong>initiative</strong>. "
        "Assign them at a scope; they are inherited. Non-compliant existing resources are shown in a compliance dashboard.</p>"
        + code(
            """
{
  "if": {
    "not": { "field": "location", "in": ["centralindia", "southindia"] }
  },
  "then": { "effect": "deny" }
}
"""
        )
        + "<h3>Resource locks</h3>"
        "<ul><li><strong>CanNotDelete</strong>: users can read and modify, but not delete.</li>"
        "<li><strong>ReadOnly</strong>: users can only read; no changes or deletes.</li>"
        "<li>Locks are inherited by child resources and apply to <em>everyone</em>, including owners, until the lock is removed.</li></ul>"
        + code("az lock create --name no-delete --lock-type CanNotDelete --resource-group rg-prod")
        + "<h3>Microsoft Purview</h3>"
        "<p>A family of solutions for data governance, risk and compliance: map and catalogue data sources, classify sensitive data, trace lineage and help meet regulatory requirements across on-premises, multicloud and SaaS data.</p>"
        "<p>Microsoft publishes its audit reports and compliance documentation on the Service Trust Portal. Azure Blueprints, an older preview service for packaging governance artifacts, is being retired (no new blueprints since July 2026, fully retired by 31 January 2027); use Azure Policy, RBAC, template specs and deployment stacks instead. It is no longer part of the exam.</p>"
        + tip("Policy answers \"are my resources configured to the rules?\". RBAC answers \"who may act?\". Locks answer \"can this be deleted by mistake?\".")
        + trap("Azure Policy can <em>stop a deployment</em> that breaks a rule; it does not grant permissions. A user with Owner rights still cannot delete a resource that has a CanNotDelete lock.")
    ),
    (
        "Managing Azure: Portal, Cloud Shell, CLI, PowerShell and Azure Arc",
        "<h3>Tools you can use</h3>"
        + table(
            ["Tool", "What it is", "Best for"],
            [
                ["Azure portal", "Web-based graphical interface", "Exploring, learning, one-off tasks, dashboards"],
                ["Azure Cloud Shell", "Browser-based shell with Bash or PowerShell, pre-authenticated and pre-installed with tools", "Quick commands from any device with no installation"],
                ["Azure CLI", "Cross-platform command line (<code>az</code>)", "Scripts and automation; works on Windows, macOS and Linux"],
                ["Azure PowerShell", "PowerShell cmdlets (Az module)", "Automation by people who use PowerShell"],
            ],
        )
        + "<p>The same task in each tool:</p>"
        + code(
            """
# Azure CLI
az group create --name rg-demo --location centralindia

# Azure PowerShell
New-AzResourceGroup -Name rg-demo -Location centralindia
"""
        )
        + "<p>If you attach a storage account, Cloud Shell keeps your files in an Azure Files share so they persist between sessions; you can also start it without storage for a quick, temporary session.</p>"
        "<h3>Azure Arc</h3>"
        "<p><strong>Azure Arc</strong> extends Azure management to resources <em>outside</em> Azure: on-premises or other clouds' Windows and Linux servers, Kubernetes clusters, and data services. "
        "They are projected into Azure Resource Manager, so you can organise them with tags and resource groups, govern them with Azure Policy, secure them with Defender for Cloud and monitor them with Azure Monitor.</p>"
        "<pre><code>Azure Resource Manager\n   |-- Azure VM\n   |-- Azure Arc-enabled server  (on-premises)\n   |-- Azure Arc-enabled server  (another cloud)\n   '-- Azure Arc-enabled Kubernetes cluster</code></pre>"
        "<p>Arc does <em>not</em> move the workload into Azure; it brings Azure's <em>management plane</em> to where the workload lives.</p>"
        + tip("\"Manage servers in other clouds or on-premises from Azure\" means Azure Arc.")
        + trap("Azure CLI and PowerShell are not Cloud Shell. Cloud Shell is the hosted environment; CLI and PowerShell are tools that run inside it or on your machine.")
    ),
    (
        "Infrastructure as Code, Azure Resource Manager and ARM Templates",
        "<h3>Infrastructure as code (IaC)</h3>"
        "<p>IaC manages infrastructure with <em>files</em> instead of manual clicks. The files can be reviewed, versioned and reused, so deployments are consistent and repeatable.</p>"
        "<h3>Azure Resource Manager (ARM)</h3>"
        "<p>ARM is the deployment and management service for Azure. Whether you use the portal, CLI, PowerShell, an SDK or a template, the request goes to ARM, which authenticates it, applies RBAC, policy and locks, then asks the resource provider to do the work. "
        "That is why you get the same result and the same controls everywhere.</p>"
        "<h3>ARM templates and Bicep</h3>"
        "<ul><li><strong>Declarative</strong>: you describe the end state; ARM works out how to reach it.</li>"
        "<li><strong>Idempotent</strong>: deploying the same template again produces the same result without duplicates.</li>"
        "<li>ARM templates are JSON. <strong>Bicep</strong> is a simpler language that compiles to ARM JSON.</li></ul>"
        "<p>The same storage account in Bicep:</p>"
        + code(
            """
param location string = resourceGroup().location
param name string = 'stdemo${uniqueString(resourceGroup().id)}'

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: name
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: { minimumTlsVersion: 'TLS1_2' }
}
"""
        )
        + "<p>The equivalent ARM template, abbreviated:</p>"
        + code(
            """
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "resources": [{
    "type": "Microsoft.Storage/storageAccounts",
    "apiVersion": "2023-05-01",
    "name": "stdemo2026",
    "location": "[resourceGroup().location]",
    "sku": { "name": "Standard_LRS" },
    "kind": "StorageV2"
  }]
}
"""
        )
        + code("az deployment group create --resource-group rg-demo --template-file main.bicep")
        + "<p>Benefits: consistency across dev, test and prod, fewer manual errors, reuse and review through source control, and faster recovery.</p>"
        + tip("\"Define resources in a declarative JSON file and deploy it repeatedly with the same result\" is an ARM template.")
        + trap("A template deployment is not a script of steps. ARM compares desired and current state; you do not write the order of operations.")
    ),
    (
        "Monitoring: Azure Advisor, Service Health and Azure Monitor",
        "<table><thead><tr><th>Tool</th><th>Question it answers</th></tr></thead><tbody>"
        "<tr><td>Azure Advisor</td><td>How can I improve my resources? Personalised recommendations for reliability, security, performance, cost and operational excellence</td></tr>"
        "<tr><td>Azure Service Health</td><td>Is a problem on Microsoft's side affecting <em>my</em> resources? Service issues, planned maintenance and health advisories, with alerts</td></tr>"
        "<tr><td>Azure Monitor</td><td>How are my resources and apps behaving? Collect, analyse and act on metrics and logs</td></tr>"
        "</tbody></table>"
        "<p>Service Health includes <strong>Resource Health</strong> for the state of an individual resource. The public Azure status page shows only broad outages, not your subscription's personalised view.</p>"
        "<h3>Azure Monitor components</h3>"
        + table(
            ["Component", "Purpose"],
            [
                ["Metrics", "Numeric time-series data, such as CPU percentage"],
                ["Log Analytics", "Store and query logs with the Kusto Query Language (KQL) in a workspace"],
                ["Alerts", "Notify people or trigger actions (through action groups) when a condition is met"],
                ["Application Insights", "Application performance monitoring for web apps: requests, failures, dependencies, availability tests"],
            ],
        )
        + "<p>A KQL query to find the busiest computers by average CPU in the last hour:</p>"
        + code(
            """
Perf
| where TimeGenerated > ago(1h) and CounterName == "% Processor Time"
| summarize avg(CounterValue) by Computer
| top 5 by avg_CounterValue desc
"""
        )
        + code(
            """
az monitor metrics alert create -g rg-demo -n high-cpu \\
  --scopes $(az vm show -g rg-demo -n vm-web01 --query id -o tsv) \\
  --condition "avg Percentage CPU > 80" --window-size 5m --evaluation-frequency 1m
"""
        )
        + tip("\"Is Azure itself having an issue that affects my resources?\" is Service Health. \"What should I change to improve my setup?\" is Advisor.")
        + trap("Azure Monitor tells you what <em>is</em> happening; Azure Advisor tells you what you <em>should do</em>. Neither replaces Defender for Cloud for security posture.")
    ),
]

D3_QUIZ = [
    Q(
        "A finance team wants Azure cost reports grouped by department, even though each department's resources are spread across several resource groups. What should be applied to the resources?",
        ["Tags such as Department=Finance", "Resource locks", "Availability zones", "Azure Arc"],
        0,
        "Tags are name-value labels that Cost Management can group and filter by, across resource groups and subscriptions. Locks prevent deletion or change, availability zones are about resilience, and Arc manages resources outside Azure.",
    ),
    Q(
        "What is the effect of a ReadOnly resource lock on a resource group?",
        ["Only owners can still modify the resources", "Authorised users can read the resources, but no one can modify or delete them until the lock is removed", "Resources in the group are backed up automatically", "Only deletion is blocked; changes are still allowed"],
        1,
        "A ReadOnly lock blocks changes and deletions for everyone, including owners, until the lock is removed; reading is still allowed. Blocking only deletion describes a CanNotDelete lock, and locks have nothing to do with backups.",
    ),
    Q(
        "A company must ensure that new resources can only be created in two approved regions. Which Azure service enforces this?",
        ["Azure Policy", "Azure Arc", "Azure Cloud Shell", "Microsoft Entra Domain Services"],
        0,
        "Azure Policy can deny deployments outside approved locations and report compliance. Arc manages external resources, Cloud Shell is a command environment, and Domain Services provides managed domain controllers.",
    ),
    Q(
        "An administrator wants an alert when an Azure service issue or planned maintenance affects the specific resources in their subscription. Which service should they use?",
        ["Azure Advisor", "Azure Service Health", "Azure Policy", "Pricing calculator"],
        1,
        "Azure Service Health gives a personalised view of service issues, planned maintenance and health advisories that affect your resources, and can raise alerts. Advisor gives improvement recommendations, Policy enforces rules, and the pricing calculator estimates costs.",
    ),
    Q(
        "Which statement about Azure Resource Manager (ARM) templates is true?",
        [
            "They are imperative scripts that run commands in a fixed order",
            "They are declarative files that can be deployed repeatedly with consistent results",
            "They can only be used from the Azure portal",
            "They are used to enforce access with RBAC",
        ],
        1,
        "ARM templates are declarative and idempotent: you describe the desired end state and ARM reconciles it. They can be deployed with the CLI, PowerShell, pipelines and more, and RBAC is a separate feature.",
    ),
]

# ---------------------------------------------------------------- Readiness
READINESS = (
    "Check your readiness",
    "<p>You have covered all three domains. Now find out where you really stand before you book the exam.</p>"
    "<h3>Step 1: take the free readiness check</h3>"
    "<p>The <strong>free 15-question AZ-900 readiness check</strong> draws from every domain, takes about 20 minutes and shows your score by domain. "
    "Start it on the practice exam page: <a href=\"/mock-tests/azure-fundamentals-az-900\">/mock-tests/azure-fundamentals-az-900</a>.</p>"
    "<h3>Step 2: use the results to plan your revision</h3>"
    + table(
        ["Domain", "Exam weight", "If you scored below 70%"],
        [
            ["Describe cloud concepts", "25-30%", "Redo the shared responsibility table and the IaaS/PaaS/SaaS examples"],
            ["Describe Azure architecture and services", "35-40%", "Draw the hierarchy (management group to resource) and rebuild the comparison tables for compute, networking, storage and identity"],
            ["Describe Azure management and governance", "30-35%", "Practise telling Policy, locks, RBAC and Purview apart, and Advisor, Service Health and Monitor apart"],
        ],
    )
    + "<p>Start with the heaviest domain where you are weak. Architecture and services is the largest block of the exam.</p>"
    "<h3>Step 3: practise under exam conditions</h3>"
    "<p>Take the full-length timed practice exams at <a href=\"/mock-tests/azure-fundamentals-az-900\">/mock-tests/azure-fundamentals-az-900</a>. "
    "The real exam lasts about 45 minutes with 40 to 60 questions, and you need a score of 700 out of 1,000 to pass. Read every explanation, including for questions you answered correctly.</p>"
    "<h3>Step 4: book when you are consistently ready</h3>"
    "<p>When your practice scores stay above about 80 percent across several attempts, book with Pearson VUE (test centre or online proctored). Microsoft also offers a free Practice Assessment; check the current study guide on Microsoft Learn for the latest skills outline before your exam date.</p>"
    "<h3>Exam day checklist</h3>"
    "<ul><li>Read the whole question, then the options. Look for words such as <em>least</em>, <em>most cost-effective</em> and <em>must</em>.</li>"
    "<li>Watch for case-style items where you choose \"Yes\" or \"No\" for each statement; judge each one separately.</li>"
    "<li>Answer every question; there is no penalty for a wrong answer.</li>"
    "<li>If you meet a question about a preview feature, rely on what the study guide says is commonly used.</li></ul>"
    + tip("Many AZ-900 questions test <em>which tool or service fits the job</em>. When two options look right, ask which is more specific to the words in the question.")
    + "<p>Good luck from the WebMagic Informatica team.</p>",
)

SECTIONS = [
    PrepSection("Describe cloud concepts", D1_LESSONS, D1_QUIZ),
    PrepSection("Describe Azure architecture and services", D2_LESSONS, D2_QUIZ),
    PrepSection("Describe Azure management and governance", D3_LESSONS, D3_QUIZ),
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
