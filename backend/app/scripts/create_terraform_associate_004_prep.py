"""Creates (or updates in place) the "Terraform Associate (004) Prep" course.

A free, self-paced, written prep course: one section per official exam domain
(the same names as data/mock_tests/hashicorp-terraform-associate.json, so the
study plan can match them), written lessons with HCL and CLI examples, a
five-question quiz per section and a closing "Check your readiness" lesson.
Linked to the certification "hashicorp-terraform-associate".

Safe to re-run: the course, sections, lessons and quizzes are matched by slug
or title and updated in place; nothing is duplicated.

Usage: docker compose exec backend python -m app.scripts.create_terraform_associate_004_prep
"""

import asyncio

from app.scripts._prep_course import L, Q, build_course, readiness_lesson

SLUG = "terraform-associate-004-prep"
CERT_SLUGS = ["hashicorp-terraform-associate"]

COPY = {
    "description": (
        "<p>A free, self-paced prep course for the <strong>HashiCorp Certified: Terraform Associate (004)</strong> exam. "
        "It follows the official exam domains one by one, so you always know which objective you are studying: infrastructure "
        "as code, Terraform fundamentals, the core workflow, configuration, modules, state, maintaining infrastructure and "
        "HCP Terraform.</p>"
        "<p>Every lesson is short and written for the exam: a clear explanation, real HCL and CLI examples, an exam tip and "
        "the common traps. Each domain ends with a five-question quiz with explained answers, and the course closes with a "
        "free readiness check so you can see how ready you are before you book.</p>"
    ),
    "highlights": [
        "Organised by the official Terraform Associate (004) exam domains",
        "Real HCL and CLI examples in every lesson, for Terraform 1.12",
        "A five-question quiz with explained answers after every domain",
        "Exam tips and common traps called out in each lesson",
        "Finishes with a free readiness check and full practice exams",
    ],
    "who_this_is_for": [
        "Engineers preparing for the Terraform Associate (004) exam",
        "DevOps, cloud and platform beginners who have used Terraform a little and want it to stick",
        "Anyone who learned Terraform by copy and paste and wants the concepts behind it",
    ],
    "prerequisites": [
        "Basic command-line use",
        "A rough idea of what a cloud server, network and storage bucket are",
        "No prior Terraform experience needed, though hands-on practice helps",
    ],
    "learning_outcomes": [
        "Explain infrastructure as code and where Terraform fits among other tools",
        "Use providers, version constraints and the dependency lock file correctly",
        "Run the core workflow: init, validate, plan, apply and destroy",
        "Write configuration with variables, locals, outputs, expressions, functions and meta-arguments",
        "Build, call and version modules",
        "Manage state safely: remote backends, locking, workspaces and the terraform state commands",
        "Import, move and remove resources, and detect and fix drift",
        "Describe what HCP Terraform adds: workspaces, runs, policies, variable sets and the private registry",
    ],
    "seo_title": "Terraform Associate (004) Prep | Free Study Course",
    "seo_description": (
        "Free Terraform Associate (004) prep course: every exam domain explained with HCL examples, exam tips, quizzes "
        "and a free readiness check."
    ),
    "tools": ["Terraform", "HCP Terraform", "HCL"],
}

D1 = "Infrastructure as Code (IaC) with Terraform"
D2 = "Terraform fundamentals"
D3 = "Core Terraform workflow"
D4 = "Terraform configuration"
D5 = "Terraform modules"
D6 = "Terraform state management"
D7 = "Maintain infrastructure with Terraform"
D8 = "HCP Terraform"

SECTIONS = [
    # ------------------------------------------------------------------ 1
    {"title": D1, "lessons": [
        L("What infrastructure as code is and why it matters", 6, """
<p><strong>Infrastructure as code (IaC)</strong> means you describe servers, networks, databases and permissions in text files, keep
those files in version control and let a tool create the real resources from them. Compared with clicking in a console or running
one-off scripts, IaC gives you:</p>
<table>
<thead><tr><th>Benefit</th><th>What it means in practice</th></tr></thead>
<tbody>
<tr><td>Repeatability</td><td>The same files produce the same environment every time (dev, test, prod)</td></tr>
<tr><td>Versioning</td><td>Every change is a commit: reviewable, attributable and revertable</td></tr>
<tr><td>Speed</td><td>A whole environment is created or destroyed with one command</td></tr>
<tr><td>Consistency</td><td>Less manual drift between environments and less "snowflake" infrastructure</td></tr>
<tr><td>Documentation</td><td>The code is an always-accurate description of what exists</td></tr>
<tr><td>Collaboration</td><td>Pull requests, code review and automated checks apply to infrastructure too</td></tr>
</tbody></table>
<p>Two ideas come up constantly in exam questions:</p>
<ul>
<li><strong>Declarative</strong> code states the end result you want ("three subnets exist"). The tool works out the steps. Terraform is declarative.</li>
<li><strong>Imperative</strong> code lists the steps to run ("create a subnet, then another..."). Shell scripts are imperative.</li>
</ul>
<p>Declarative tools are <strong>idempotent</strong>: applying the same configuration twice changes nothing the second time.</p>
<p><strong>Exam tip:</strong> if an option says Terraform "executes the steps you list in order", it is wrong. Terraform builds a dependency graph from your references and decides the order itself.</p>
"""),
        L("Terraform compared with other tools", 6, """
<p>Terraform is a <strong>provisioning</strong> tool: it creates and changes infrastructure by calling APIs. Other tool types overlap but differ:</p>
<table>
<thead><tr><th>Tool type</th><th>Examples</th><th>Main job</th></tr></thead>
<tbody>
<tr><td>Provisioning (IaC)</td><td>Terraform, OpenTofu, AWS CloudFormation, Azure Bicep</td><td>Create networks, VMs, databases, DNS, IAM</td></tr>
<tr><td>Configuration management</td><td>Ansible, Chef, Puppet</td><td>Configure software inside machines that already exist</td></tr>
<tr><td>Image building</td><td>Packer</td><td>Bake machine or container images</td></tr>
</tbody></table>
<p>What sets Terraform apart is that it is <strong>cloud-agnostic</strong>. CloudFormation only manages AWS and Bicep only manages Azure, while Terraform uses
<em>providers</em> (plugins) to talk to AWS, Azure, Google Cloud, Kubernetes, GitHub, Datadog and thousands of other APIs, all with the same
language (HCL) and workflow. That does <em>not</em> mean one configuration runs unchanged on every cloud: resources are provider-specific, so moving
clouds still means rewriting resource blocks.</p>
<p>Terraform also supports <strong>immutable infrastructure</strong> patterns: when a change cannot be made in place (for example, changing a VM image),
Terraform replaces the resource instead of patching it.</p>
<p><strong>Common trap:</strong> Terraform is not a configuration management tool. Installing packages on a server is Ansible-style work, though
Terraform can start that process with a user-data script.</p>
<p><strong>Exam tip:</strong> Terraform's core is open for plugins. HashiCorp, the cloud vendors and the community write providers, and anyone can publish one to the public registry.</p>
"""),
        L("How Terraform works: core, providers and the dependency graph", 7, """
<p>Terraform is made of two parts:</p>
<ol>
<li><strong>Terraform Core</strong>, the <code>terraform</code> binary. It reads your configuration and state, builds a dependency graph, and works out a plan.</li>
<li><strong>Providers</strong>, separate plugin binaries that know how to call one service's API. Core talks to providers over RPC.</li>
</ol>
<pre><code>Configuration (.tf) ─┐
                     ├─► Terraform Core ──► plan ──► Provider ──► Cloud API
State (terraform.tfstate) ┘</code></pre>
<p>On every run Core compares three things: the <strong>desired state</strong> (your configuration), the <strong>last known state</strong> (the state file)
and the <strong>real world</strong> (read through the provider). The difference is the plan.</p>
<p>The dependency graph comes from references. In this example the subnet depends on the VPC because it references <code>aws_vpc.main.id</code>,
so Terraform creates the VPC first and, where it can, creates independent resources in parallel:</p>
<pre><code>resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
}

resource "aws_subnet" "app" {
  vpc_id     = aws_vpc.main.id   # implicit dependency
  cidr_block = "10.0.1.0/24"
}</code></pre>
<p>When there is no reference but order still matters, you add an explicit <code>depends_on</code> (covered in the configuration domain).</p>
<p><strong>Common trap:</strong> the state file is not a backup of your configuration. It maps each resource in your code to a real object's ID and attributes.</p>
"""),
        L("Terraform's ecosystem: registry, editions and licence", 5, """
<p>You will see these names in exam questions:</p>
<ul>
<li><strong>Terraform CLI</strong>: the free command-line tool you run yourself.</li>
<li><strong>Terraform Registry</strong> (<code>registry.terraform.io</code>): the public source of providers and modules.</li>
<li><strong>HCP Terraform</strong> (formerly Terraform Cloud): HashiCorp's hosted service for remote runs, state storage, team access and policy. See the last domain.</li>
<li><strong>Terraform Enterprise</strong>: the self-hosted edition of the same platform for organisations that must run it themselves.</li>
</ul>
<p>Providers are tiered in the registry: <strong>Official</strong> (HashiCorp), <strong>Partner</strong> (vendor-maintained and verified)
and <strong>Community</strong>. Terraform downloads providers automatically on <code>terraform init</code>.</p>
<p>A typical project is just a directory of <code>.tf</code> files. Terraform loads every <code>*.tf</code> (and <code>*.tf.json</code>) file in the directory as
one configuration, so file names such as <code>main.tf</code>, <code>variables.tf</code> and <code>outputs.tf</code> are convention, not requirement.</p>
<p><strong>Licence:</strong> since version 1.6 (2023) Terraform is released under the Business Source License (BSL 1.1), a source-available licence that
lets you use it freely for your own infrastructure but restricts offering competing hosted products. <strong>OpenTofu</strong> is a community fork of the last open-source
version, run by the Linux Foundation. The exam covers Terraform, not OpenTofu.</p>
<p><strong>Exam tip:</strong> know that the Terraform CLI alone does not give you a UI, team permissions or policy enforcement; those come from HCP Terraform or Terraform Enterprise.</p>
"""),
    ], "quiz": [
        Q("A team describes the exact network they want in code and lets a tool decide the creation order. Which approach is this?",
          ["Imperative", "Declarative", "Procedural", "Interactive"], 1,
          "Declarative code states the desired end result; the tool works out the steps. Terraform is declarative."),
        Q("Which task is Terraform, not a configuration management tool, designed for?",
          ["Installing and patching packages on a running server", "Provisioning a network, virtual machines and a database through cloud APIs",
           "Building a golden machine image", "Restarting a service when its config file changes"], 1,
          "Terraform provisions infrastructure through provider APIs. Package and service configuration is the job of tools such as Ansible, and image building is Packer's."),
        Q("How does Terraform decide to create a VPC before a subnet that references it?",
          ["Files are processed alphabetically", "It follows the line order in main.tf", "It builds a dependency graph from references between resources",
           "You must always list the order with depends_on"], 2,
          "References such as aws_vpc.main.id create implicit dependencies in the graph. Line and file order do not matter."),
        Q("What does running terraform apply twice in a row with no changes demonstrate?",
          ["Idempotency: the second run makes no changes", "Terraform always recreates resources", "State locking", "Configuration drift"], 0,
          "Declarative tools are idempotent. If the real world already matches the configuration, the plan is empty."),
        Q("A configuration manages a GitHub repository and a Datadog monitor alongside AWS resources. What makes this possible?",
          ["Terraform has built-in support for every service compiled into the binary", "Separate provider plugins, each translating resource changes into API calls for one service",
           "Terraform only supports the three big clouds, so this is not possible", "The state file calls each service's API"], 1,
          "Providers are separate plugins, downloaded on init, that call a service's API. There are thousands, for many services beyond clouds."),
    ]},
    # ------------------------------------------------------------------ 2
    {"title": D2, "lessons": [
        L("Providers: requirements, configuration and aliases", 8, """
<p>Terraform needs to know <em>which</em> providers a configuration uses (<strong>requirements</strong>) and <em>how</em> to configure them
(<strong>provider blocks</strong>). Both live in your code:</p>
<pre><code>terraform {
  required_version = "~&gt; 1.12"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~&gt; 6.0"
    }
  }
}

provider "aws" {
  region = "ap-south-1"
}</code></pre>
<p>The <code>source</code> address is <code>[hostname/]namespace/type</code>; with no hostname it means the public registry. A provider's
<em>local name</em> (the key, <code>aws</code>) is what resource types are prefixed with, such as <code>aws_instance</code>.</p>
<p>To use the same provider with different settings (two regions, two accounts) add an <strong>alias</strong> and select it on the resource:</p>
<pre><code>provider "aws" {
  alias  = "mumbai"
  region = "ap-south-1"
}

resource "aws_s3_bucket" "logs" {
  provider = aws.mumbai
  bucket   = "wm-demo-logs"
}</code></pre>
<p>The provider block with no alias is the <strong>default</strong> configuration. Resources without a <code>provider</code> argument use it.</p>
<p><strong>Exam tip:</strong> never hard-code credentials in a provider block. Use environment variables, shared credential files or an identity the platform supplies.</p>
<p><strong>Common trap:</strong> a resource's provider is chosen from the first word of its type (<code>aws_</code>, <code>google_</code>), not from the order of provider blocks.</p>
"""),
        L("Version constraints and the dependency lock file", 7, """
<p>Providers and Terraform itself are versioned, so you pin them. Constraint operators:</p>
<table>
<thead><tr><th>Constraint</th><th>Meaning</th></tr></thead>
<tbody>
<tr><td><code>= 6.1.0</code> or <code>6.1.0</code></td><td>Exactly this version</td></tr>
<tr><td><code>!= 6.1.0</code></td><td>Anything except this version</td></tr>
<tr><td><code>&gt;= 6.0</code>, <code>&lt; 7.0</code></td><td>Comparison; combine with commas: <code>&gt;= 6.0, &lt; 7.0</code></td></tr>
<tr><td><code>~&gt; 6.1</code></td><td>The <em>rightmost</em> digit may rise: any 6.x at or above 6.1 (not 7.0)</td></tr>
<tr><td><code>~&gt; 6.1.2</code></td><td>Only patch versions: &gt;= 6.1.2 and &lt; 6.2.0</td></tr>
</tbody></table>
<p>Constraints say what is <em>allowed</em>. What was actually <em>selected</em> is recorded in <code>.terraform.lock.hcl</code>, the
<strong>dependency lock file</strong>, created by <code>terraform init</code>. It stores the chosen provider version and checksums so every teammate and CI run
uses the identical build.</p>
<pre><code># .terraform.lock.hcl (generated, do not hand-edit)
provider "registry.terraform.io/hashicorp/aws" {
  version     = "6.2.0"
  constraints = "~&gt; 6.0"
  hashes = ["h1:...", "zh:..."]
}</code></pre>
<ul>
<li><strong>Commit</strong> the lock file to version control.</li>
<li>Upgrade deliberately with <code>terraform init -upgrade</code>, which picks the newest version your constraints allow and rewrites the lock file.</li>
<li>Add checksums for other platforms with <code>terraform providers lock -platform=linux_amd64 -platform=darwin_arm64</code>.</li>
</ul>
<p><strong>Common trap:</strong> the lock file locks <em>providers</em>. Module versions and the Terraform version itself are not recorded in it.</p>
"""),
        L("terraform init, plugin installation and where things are stored", 6, """
<p><code>terraform init</code> prepares a working directory. It:</p>
<ol>
<li>Initialises the <strong>backend</strong> (where state lives).</li>
<li>Downloads <strong>modules</strong> referenced in the configuration.</li>
<li>Downloads <strong>providers</strong> and writes or checks <code>.terraform.lock.hcl</code>.</li>
</ol>
<p>Downloads go into the hidden <code>.terraform/</code> directory, which you do not commit. It is safe to run <code>init</code> repeatedly.
You must run it again after adding a provider, changing a module source or changing the backend.</p>
<pre><code>$ terraform init
Initializing the backend...
Initializing provider plugins...
- Finding hashicorp/aws versions matching "~&gt; 6.0"...
- Installing hashicorp/aws v6.2.0...
Terraform has been successfully initialized!</code></pre>
<p>Useful flags: <code>-upgrade</code> (newest allowed provider and module versions), <code>-reconfigure</code> (ignore the saved backend config),
<code>-migrate-state</code> (move state to a new backend), <code>-backend-config=...</code> (supply partial backend settings, for example secrets, at init time).</p>
<p><strong>Exam tip:</strong> in a locked-down network you can point Terraform at a local filesystem or network mirror for providers instead of the public registry.</p>
<p><strong>Common trap:</strong> <code>terraform plan</code> in a fresh checkout fails until you run <code>init</code>. If you see "provider requirements cannot be satisfied" or "module not installed", the answer is <code>terraform init</code>.</p>
"""),
    ], "quiz": [
        Q("A configuration uses version = \"~> 6.1\" for a provider. Which version can be selected?",
          ["7.0.0", "6.9.3", "6.0.5", "5.99.0"], 1,
          "~> 6.1 allows the rightmost component to increase, so any 6.x that is 6.1 or higher. 7.0.0 and lower versions are excluded."),
        Q("What is the purpose of .terraform.lock.hcl?",
          ["Prevent two people applying at once", "Record the exact provider versions and checksums chosen, so runs are reproducible",
           "Store the state file", "Pin the Terraform CLI version"], 1,
          "The dependency lock file pins selected provider versions and checksums. State locking is a backend feature, and the CLI version is set by required_version."),
        Q("You add a second provider block for AWS in another region, with alias = \"east\". How does a resource use it?",
          ["provider = aws.east inside the resource", "region = east inside the resource", "It is applied automatically to every resource", "depends_on = [provider.aws.east]"], 0,
          "Non-default provider configurations are selected with the provider meta-argument, using the provider.alias form."),
        Q("After cloning a repo and running terraform plan you get a message that provider plugins are not installed. What fixes it?",
          ["terraform refresh", "terraform validate", "terraform init", "terraform fmt"], 2,
          "init downloads providers and modules and initialises the backend. It is the first command in any fresh working directory."),
        Q("Which command upgrades providers to the newest versions that still satisfy your constraints?",
          ["terraform apply -upgrade", "terraform init -upgrade", "terraform providers upgrade", "terraform plan -refresh"], 1,
          "terraform init -upgrade ignores the versions in the lock file, picks the newest allowed ones and rewrites the lock file."),
    ]},
    # ------------------------------------------------------------------ 3
    {"title": D3, "lessons": [
        L("The core workflow: write, plan, apply", 7, """
<p>The core workflow has three steps that repeat, plus one at the start and one at the end:</p>
<table>
<thead><tr><th>Step</th><th>Command</th><th>What happens</th></tr></thead>
<tbody>
<tr><td>Write</td><td>edit <code>.tf</code> files</td><td>Describe the desired infrastructure</td></tr>
<tr><td>Prepare</td><td><code>terraform init</code></td><td>Install providers and modules, set up the backend</td></tr>
<tr><td>Plan</td><td><code>terraform plan</code></td><td>Preview the changes (nothing is changed)</td></tr>
<tr><td>Apply</td><td><code>terraform apply</code></td><td>Make the changes and update state</td></tr>
<tr><td>Destroy</td><td><code>terraform destroy</code></td><td>Remove everything the configuration manages</td></tr>
</tbody></table>
<p>The plan shows an action symbol for each resource:</p>
<table>
<thead><tr><th>Symbol</th><th>Meaning</th></tr></thead>
<tbody>
<tr><td><code>+</code></td><td>create</td></tr>
<tr><td><code>-</code></td><td>destroy</td></tr>
<tr><td><code>~</code></td><td>update in place</td></tr>
<tr><td><code>-/+</code> (or <code>+/-</code>)</td><td>destroy and re-create (replace)</td></tr>
</tbody></table>
<pre><code>$ terraform plan

  # aws_instance.web will be updated in-place
  ~ resource "aws_instance" "web" {
      ~ instance_type = "t3.micro" -&gt; "t3.small"
    }

Plan: 0 to add, 1 to change, 0 to destroy.</code></pre>
<p><code>terraform apply</code> runs a fresh plan and asks you to type <code>yes</code>. <code>-auto-approve</code> skips the prompt, which is for automation only.</p>
<p><strong>Common trap:</strong> a plan is a <em>preview</em>. Nothing is created until apply. Also, <code>terraform destroy</code> is the same as <code>terraform apply -destroy</code>.</p>
"""),
        L("Saved plans, targeted runs and replacing resources", 7, """
<p>In teams and pipelines you often want apply to do <em>exactly</em> what was reviewed. Save the plan to a file and apply that file:</p>
<pre><code>terraform plan -out=tfplan
terraform apply tfplan          # no prompt; applies exactly this plan</code></pre>
<p>If state changed since the plan was made, Terraform refuses to apply the stale plan. Treat a saved plan file as sensitive: it can contain secret values.</p>
<p>Other options to know:</p>
<ul>
<li><code>-var 'name=value'</code> and <code>-var-file=prod.tfvars</code>: provide variable values.</li>
<li><code>-target=aws_instance.web</code>: limit the run to one resource and its dependencies. This is an <em>exception</em> tool for recovery, not routine use.</li>
<li><code>-refresh-only</code>: only update state to match reality, with no infrastructure changes.</li>
<li><code>-destroy</code>: plan the destruction of everything.</li>
<li><code>-replace=aws_instance.web</code>: force that one resource to be destroyed and re-created.</li>
<li><code>-detailed-exitcode</code> (plan): exit code 0 = no changes, 2 = changes present, 1 = error. Handy in CI.</li>
</ul>
<p><code>-replace</code> supersedes the older <code>terraform taint</code> command, which is deprecated. Replace is better because you see the effect in the plan before anything happens.</p>
<pre><code>terraform apply -replace="aws_instance.web"</code></pre>
<p><strong>Exam tip:</strong> "force a resource to be rebuilt" points to <code>-replace</code>; "see what will change without changing anything" points to <code>plan</code>.</p>
"""),
        L("validate, fmt and the other everyday commands", 6, """
<p>These commands keep configurations correct and tidy. Most do not touch real infrastructure.</p>
<table>
<thead><tr><th>Command</th><th>Purpose</th><th>Needs provider access or state?</th></tr></thead>
<tbody>
<tr><td><code>terraform fmt</code></td><td>Rewrite files into canonical style (<code>-recursive</code>, <code>-check</code> for CI)</td><td>No</td></tr>
<tr><td><code>terraform validate</code></td><td>Check syntax and internal consistency (types, references)</td><td>No cloud calls, but run <code>init</code> first</td></tr>
<tr><td><code>terraform show</code></td><td>Human-readable state or a saved plan</td><td>Reads state</td></tr>
<tr><td><code>terraform output</code></td><td>Print output values from state</td><td>Reads state</td></tr>
<tr><td><code>terraform console</code></td><td>Try expressions and functions interactively</td><td>Reads state</td></tr>
<tr><td><code>terraform graph</code></td><td>Output the dependency graph in DOT format</td><td>No</td></tr>
<tr><td><code>terraform login</code> / <code>logout</code></td><td>Store or remove an HCP Terraform API token</td><td>No</td></tr>
<tr><td><code>terraform version</code></td><td>Show CLI and provider versions</td><td>No</td></tr>
</tbody></table>
<pre><code>$ terraform fmt -check -recursive
modules/network/main.tf

$ terraform validate
Success! The configuration is valid.</code></pre>
<p><strong>Common trap:</strong> <code>validate</code> does not check that values are accepted by the cloud (for example, that an instance type exists in a region). That only fails at plan or apply.</p>
<p><strong>Exam tip:</strong> a CI pipeline for pull requests usually runs <code>fmt -check</code>, <code>init</code>, <code>validate</code> and <code>plan</code>, and only <code>apply</code> after merge.</p>
"""),
        L("How apply and destroy behave when things go wrong", 6, """
<p>Terraform records progress in state as it goes, so a failure part-way leaves a <em>partially applied</em> configuration, not a rolled-back one.</p>
<ul>
<li><strong>No automatic rollback.</strong> If resource 4 of 6 fails, resources 1 to 3 stay created and recorded in state. Fix the cause and run apply again; Terraform continues from where it stopped.</li>
<li><strong>Tainted resources.</strong> A resource that failed during creation may be marked tainted in state, so the next plan proposes to replace it.</li>
<li><strong>Parallelism.</strong> Independent resources are changed in parallel (default 10 at a time, <code>-parallelism=n</code>).</li>
<li><strong>Destroy order.</strong> Destroy runs in reverse dependency order, so a subnet is removed before its VPC.</li>
<li><strong>Locks.</strong> With a backend that supports locking, a crashed run may leave a lock; <code>terraform force-unlock LOCK_ID</code> removes it, once you are sure nobody is applying.</li>
</ul>
<p>Protect critical resources with <code>lifecycle { prevent_destroy = true }</code>: any plan that would destroy them errors out instead.</p>
<pre><code>Error: Instance cannot be destroyed
  on main.tf line 12:
  Resource aws_db_instance.prod has lifecycle.prevent_destroy set,
  but the plan calls for this resource to be destroyed.</code></pre>
<p><strong>Common trap:</strong> a resource that Terraform manages but you delete by hand in the console shows up in the next plan as <em>to be created</em>, because the refresh step notices it is gone.</p>
"""),
    ], "quiz": [
        Q("A plan shows -/+ next to a resource. What will apply do?",
          ["Update it in place", "Destroy it and create a new one", "Leave it unchanged", "Import it into state"], 1,
          "-/+ means replace: the resource must be destroyed and re-created, for example when an immutable argument changes."),
        Q("You want apply to run exactly the changes that were reviewed in a pull request. What do you do?",
          ["terraform apply -auto-approve", "terraform plan -out=tfplan, then terraform apply tfplan", "terraform apply -target=all", "terraform refresh, then apply"], 1,
          "A saved plan file is applied exactly as reviewed, and is rejected if the state has changed since."),
        Q("Which command forces a single healthy resource to be rebuilt, with the effect visible in the plan first?",
          ["terraform taint then apply", "terraform apply -replace=aws_instance.web", "terraform destroy -target=aws_instance.web only", "terraform init -reconfigure"], 1,
          "-replace is the recommended way. terraform taint still exists but is deprecated, and it changes state before you see a plan."),
        Q("A configuration has a typo in a reference to a variable that does not exist. Which command finds it without calling any cloud API?",
          ["terraform validate", "terraform apply", "terraform show", "terraform graph"], 0,
          "validate checks syntax and internal consistency, including references, after init, without contacting providers' APIs."),
        Q("During apply, creating the fourth of six resources fails. What is the state of the first three?",
          ["They are automatically destroyed", "They remain created and are recorded in state", "They are marked for deletion on the next run", "Terraform locks them until the error is fixed"], 1,
          "Terraform has no rollback. Successfully created resources stay and are saved in state; run apply again after fixing the problem."),
    ]},
    # ------------------------------------------------------------------ 4
    {"title": D4, "lessons": [
        L("Resources and data sources", 7, """
<p>A <strong>resource</strong> block declares an infrastructure object Terraform manages. Its address is <code>TYPE.NAME</code>:</p>
<pre><code>resource "aws_s3_bucket" "logs" {
  bucket = "wm-demo-logs"
  tags   = { Team = "platform" }
}

# Refer to its attributes elsewhere:
#   aws_s3_bucket.logs.arn</code></pre>
<p>A <strong>data source</strong> reads information about something that already exists, or computed data, and never creates it:</p>
<pre><code>data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"]
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }
}

resource "aws_instance" "web" {
  ami           = data.aws_ami.ubuntu.id
  instance_type = "t3.micro"
}</code></pre>
<table>
<thead><tr><th></th><th>resource</th><th>data</th></tr></thead>
<tbody>
<tr><td>Reference</td><td><code>aws_instance.web.id</code></td><td><code>data.aws_ami.ubuntu.id</code></td></tr>
<tr><td>Creates or changes things?</td><td>Yes</td><td>No, read-only</td></tr>
<tr><td>In state?</td><td>Yes</td><td>Yes (as a read result)</td></tr>
</tbody></table>
<p>Resource arguments can be <em>required</em> or <em>optional</em>; nested <strong>blocks</strong> such as <code>filter</code> are repeated structures.
Some attributes are <em>computed</em>: you cannot set them, you only read them after creation (an instance <code>id</code>, a bucket <code>arn</code>).</p>
<p><strong>Common trap:</strong> a data source finds things that exist <em>outside</em> this configuration. For something your own configuration creates, reference the resource directly.</p>
"""),
        L("Variables, locals and outputs", 8, """
<p><strong>Input variables</strong> parameterise a configuration, <strong>locals</strong> name an expression you reuse, and <strong>outputs</strong> publish values.</p>
<pre><code>variable "environment" {
  type        = string
  description = "Deployment environment"
  default     = "dev"
}

variable "db_password" {
  type      = string
  sensitive = true          # redacted in plan and apply output
}

locals {
  name_prefix = "wm-${var.environment}"
}

output "bucket_arn" {
  value       = aws_s3_bucket.logs.arn
  description = "ARN of the log bucket"
}</code></pre>
<p>Types: primitives <code>string</code>, <code>number</code>, <code>bool</code>; collections <code>list(T)</code>, <code>set(T)</code>, <code>map(T)</code>; structural
<code>object({...})</code> and <code>tuple([...])</code>; and <code>any</code>. With no <code>default</code>, a variable is required and Terraform prompts for it.</p>
<p><strong>Where variable values come from, lowest to highest precedence</strong> (later wins):</p>
<ol>
<li>Defaults in the variable block</li>
<li>Environment variables named <code>TF_VAR_name</code></li>
<li><code>terraform.tfvars</code>, then <code>terraform.tfvars.json</code></li>
<li><code>*.auto.tfvars</code> and <code>*.auto.tfvars.json</code> files, in alphabetical order</li>
<li><code>-var</code> and <code>-var-file</code> on the command line, in the order given</li>
</ol>
<p>Reference a variable as <code>var.environment</code>, a local as <code>local.name_prefix</code> (singular <code>local</code>), and a module output as <code>module.net.vpc_id</code>.
Outputs marked <code>sensitive = true</code> are hidden in the CLI summary, but they are <strong>still stored in state</strong>.</p>
<p><strong>Common trap:</strong> the block is <code>locals</code> (plural) but you refer to <code>local.x</code> (singular).</p>
"""),
        L("Expressions, functions and dynamic blocks", 8, """
<p>HCL expressions can reference values, do arithmetic, use conditionals and loop over collections.</p>
<pre><code># Conditional
instance_type = var.environment == "prod" ? "m6i.large" : "t3.micro"

# for expressions build lists or maps
upper_names = [for n in var.names : upper(n)]
by_name     = { for u in var.users : u.name =&gt; u.email }

# Splat shorthand: all ids from a counted resource
ids = aws_instance.web[*].id</code></pre>
<p>Terraform has built-in functions (you cannot define your own). Test them in <code>terraform console</code>. Ones worth recognising:</p>
<table>
<thead><tr><th>Function</th><th>Example result</th></tr></thead>
<tbody>
<tr><td><code>merge(map1, map2)</code></td><td>Combine maps; later keys win</td></tr>
<tr><td><code>lookup(map, key, default)</code></td><td>Read a map key with a fallback</td></tr>
<tr><td><code>concat(list1, list2)</code></td><td>Join lists</td></tr>
<tr><td><code>toset(list)</code>, <code>tolist</code>, <code>tomap</code></td><td>Convert collection types</td></tr>
<tr><td><code>length</code>, <code>join</code>, <code>split</code>, <code>format</code>, <code>replace</code></td><td>Strings and collections</td></tr>
<tr><td><code>file("x.sh")</code>, <code>templatefile("x.tpl", {...})</code></td><td>Read or render files</td></tr>
<tr><td><code>cidrsubnet("10.0.0.0/16", 8, 1)</code></td><td><code>10.0.1.0/24</code></td></tr>
<tr><td><code>try(a, b)</code>, <code>coalesce(a, b)</code></td><td>First value that works or is non-null</td></tr>
</tbody></table>
<p>A <strong>dynamic block</strong> generates repeated nested blocks from a collection:</p>
<pre><code>resource "aws_security_group" "web" {
  name = "web"
  dynamic "ingress" {
    for_each = var.ports            # e.g. [80, 443]
    content {
      from_port   = ingress.value
      to_port     = ingress.value
      protocol    = "tcp"
      cidr_blocks = ["0.0.0.0/0"]
    }
  }
}</code></pre>
<p><strong>Exam tip:</strong> inside a dynamic block the iterator is named after the block label (<code>ingress.value</code>), not <code>each.value</code>.</p>
"""),
        L("count, for_each, depends_on and lifecycle", 8, """
<p><strong>Meta-arguments</strong> work on any resource (and most on modules).</p>
<table>
<thead><tr><th>Meta-argument</th><th>Use</th></tr></thead>
<tbody>
<tr><td><code>count</code></td><td>Make N copies; address with <code>aws_instance.web[0]</code></td></tr>
<tr><td><code>for_each</code></td><td>One instance per element of a map or set; address with <code>aws_instance.web["api"]</code></td></tr>
<tr><td><code>depends_on</code></td><td>Explicit ordering when there is no reference between resources</td></tr>
<tr><td><code>provider</code></td><td>Pick a non-default provider configuration</td></tr>
<tr><td><code>lifecycle</code></td><td>Customise create, update and destroy behaviour</td></tr>
</tbody></table>
<pre><code>resource "aws_iam_user" "team" {
  for_each = toset(["ci-deployer", "auditor", "backup-operator"])
  name     = each.key
}</code></pre>
<p><strong>Prefer <code>for_each</code> over <code>count</code></strong> for things with identity. With <code>count</code>, removing the middle item of a list shifts the
indexes and Terraform wants to destroy and re-create everything after it. With <code>for_each</code>, each instance is keyed by a stable name.
You cannot use <code>count</code> and <code>for_each</code> on the same block, and <code>for_each</code> needs a map or a set of strings (use <code>toset</code> on a list).</p>
<p><strong>lifecycle</strong> arguments:</p>
<ul>
<li><code>create_before_destroy</code>: build the replacement first, then remove the old one (avoids downtime).</li>
<li><code>prevent_destroy</code>: error on any plan that would destroy it.</li>
<li><code>ignore_changes = [tags]</code>: do not react when those attributes change outside Terraform.</li>
<li><code>replace_triggered_by</code>: replace this resource when another changes.</li>
<li><code>precondition</code> / <code>postcondition</code>: custom checks (next lesson).</li>
</ul>
<p><strong>Common trap:</strong> <code>for_each</code> keys must be known at plan time. Building them from an attribute that only exists after apply gives the "value depends on resource attributes that cannot be determined until apply" error.</p>
"""),
        L("Validation, custom conditions, secrets and sensitive data", 8, """
<p>Terraform can check inputs and assumptions for you, so mistakes fail early with a clear message.</p>
<pre><code>variable "environment" {
  type = string
  validation {
    condition     = contains(["dev", "test", "prod"], var.environment)
    error_message = "environment must be dev, test or prod."
  }
}

resource "aws_instance" "web" {
  # ...
  lifecycle {
    precondition {
      condition     = data.aws_ami.ubuntu.architecture == "x86_64"
      error_message = "The AMI must be x86_64."
    }
    postcondition {
      condition     = self.public_ip != ""
      error_message = "The instance must have a public IP."
    }
  }
}

check "site_is_up" {
  data "http" "home" { url = "https://${aws_lb.web.dns_name}" }
  assert {
    condition     = data.http.home.status_code == 200
    error_message = "The site did not return 200."
  }
}</code></pre>
<ul>
<li><strong>Variable validation</strong> checks an input value.</li>
<li><strong>Preconditions and postconditions</strong> check assumptions before or after a resource, data source or output is processed. A failure stops the run.</li>
<li><strong>check blocks</strong> test things about the whole infrastructure; a failing check produces a <em>warning</em>, not an error.</li>
</ul>
<h3>Handling secrets</h3>
<p><code>sensitive = true</code> only hides a value in CLI output. <strong>The value is still written to the state file in plain text</strong>, so protect state with an encrypted
remote backend and tight access. Better still, keep secrets out of Terraform: read them at runtime from a secrets manager (Vault, AWS Secrets Manager, Azure Key Vault),
and use <strong>ephemeral</strong> values (ephemeral resources, ephemeral variables and write-only arguments, available in recent Terraform versions) which are never saved to state or plan files.
Never commit <code>.tfvars</code> files that hold secrets.</p>
<p><strong>Common trap:</strong> marking a variable sensitive does not encrypt it anywhere. It only suppresses display.</p>
"""),
    ], "quiz": [
        Q("Which block reads an existing AMI without creating or changing anything?",
          ["resource \"aws_ami\"", "data \"aws_ami\"", "locals { aws_ami = ... }", "output \"aws_ami\""], 1,
          "Data sources are read-only lookups. Resources create and manage objects."),
        Q("The same variable is set in terraform.tfvars, in an auto.tfvars file and with -var on the command line. Which value wins?",
          ["terraform.tfvars", "the auto.tfvars file", "The -var value", "The default in the variable block"], 2,
          "Command-line -var and -var-file have the highest precedence, followed by *.auto.tfvars, then terraform.tfvars, then TF_VAR_ environment variables, then defaults."),
        Q("You create three IAM users from a list with count and later remove the first name. What is the main risk?",
          ["Terraform refuses to plan", "Remaining items shift index, so Terraform wants to destroy and re-create them", "All users are deleted from the cloud account", "The state file is encrypted"], 1,
          "count identifies instances by position, so removing an early element re-indexes the rest. for_each keyed by name avoids this."),
        Q("A colleague marked the db_password variable sensitive and says the password is now safe to keep in a local state file on a shared laptop. What is the problem?",
          ["Nothing; sensitive values are encrypted in state", "Sensitive only hides the value in CLI output; it is still written to state in plain text",
           "Sensitive variables cannot be passed to resources", "Terraform refuses to store sensitive values, so the apply will fail"], 1,
          "Sensitive values are hidden in plan and apply output only. They remain in state in plain text, so use a protected remote backend, or ephemeral values and write-only arguments to keep them out of state altogether."),
        Q("Which feature produces a warning, not an error, when its assertion fails?",
          ["A variable validation block", "A lifecycle precondition", "A lifecycle postcondition", "A check block"], 3,
          "check blocks report problems as warnings. Variable validation, preconditions and postconditions stop the run with an error."),
    ]},
    # ------------------------------------------------------------------ 5
    {"title": D5, "lessons": [
        L("What a module is and how to call one", 7, """
<p>A <strong>module</strong> is a directory of Terraform files that you reuse like a function. Every configuration is a module: the directory you run Terraform in is the
<strong>root module</strong>, and the modules it calls are <strong>child modules</strong>.</p>
<pre><code>module "network" {
  source = "./modules/network"      # local path

  cidr_block  = "10.0.0.0/16"       # module input = a variable in the child
  environment = var.environment
}

resource "aws_instance" "web" {
  subnet_id = module.network.public_subnet_id   # module output
}</code></pre>
<p>Inside the child module, inputs are normal <code>variable</code> blocks and results are <code>output</code> blocks:</p>
<pre><code># modules/network/variables.tf
variable "cidr_block" { type = string }

# modules/network/outputs.tf
output "public_subnet_id" { value = aws_subnet.public.id }</code></pre>
<p>Key rules:</p>
<ul>
<li>A parent can only see a child's <strong>outputs</strong>, not its internal resources or variables.</li>
<li>After adding or changing a module <code>source</code>, run <code>terraform init</code> to install it.</li>
<li>Calling a module twice (or with <code>count</code> / <code>for_each</code>) creates independent copies with separate state addresses such as <code>module.network["a"].aws_vpc.this</code>.</li>
</ul>
<p><strong>Exam tip:</strong> if a value a child needs is not passed as an input, the child cannot read it from the parent. Modules are encapsulated.</p>
"""),
        L("Module sources and versions", 7, """
<p>The <code>source</code> argument says where Terraform fetches a module from:</p>
<table>
<thead><tr><th>Source</th><th>Example</th><th>Supports <code>version</code>?</th></tr></thead>
<tbody>
<tr><td>Local path</td><td><code>./modules/network</code></td><td>No</td></tr>
<tr><td>Public registry</td><td><code>terraform-aws-modules/vpc/aws</code></td><td>Yes</td></tr>
<tr><td>Private registry (HCP Terraform)</td><td><code>app.terraform.io/acme/vpc/aws</code></td><td>Yes</td></tr>
<tr><td>Git</td><td><code>git::https://example.com/net.git?ref=v1.2.0</code></td><td>No, use <code>?ref=</code></td></tr>
<tr><td>HTTP URL, S3, GCS</td><td><code>https://example.com/net.zip</code></td><td>No</td></tr>
</tbody></table>
<pre><code>module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~&gt; 6.0"

  name = "demo"
  cidr = "10.0.0.0/16"
}</code></pre>
<p>The <code>version</code> argument works <strong>only with registry modules</strong>, using the same constraint syntax as providers. For Git sources pin with a tag or commit in
<code>?ref=</code>. Without any pin you get whatever is current, which can break a working configuration.</p>
<p>Module versions are <em>not</em> tracked in the dependency lock file; pinning is your job. Use <code>terraform init -upgrade</code> to pick up newer module versions within constraints.</p>
<p><strong>Common trap:</strong> a public registry module address has exactly three parts, <code>NAMESPACE/NAME/PROVIDER</code>. A private registry address adds the hostname in front: <code>HOSTNAME/ORGANIZATION/NAME/PROVIDER</code>.</p>
"""),
        L("Designing good modules: providers, scope and the registry", 7, """
<p>Well-designed modules are small, focused and easy to read. Habits worth knowing for the exam:</p>
<ul>
<li><strong>Standard layout:</strong> <code>main.tf</code>, <code>variables.tf</code>, <code>outputs.tf</code>, a <code>README.md</code> and optionally <code>examples/</code>.</li>
<li><strong>Do not configure providers inside reusable modules.</strong> Let the root module configure them and pass them in. A module that contains its own provider block cannot easily use <code>count</code>, <code>for_each</code> or be removed.</li>
<li><strong>Declare what you need</strong> with <code>required_providers</code> inside the module, without versions that are too strict.</li>
<li><strong>Expose only what callers need</strong> as outputs; keep the rest private.</li>
</ul>
<p>To pass a non-default provider to a child module:</p>
<pre><code>provider "aws" {
  alias  = "dr"
  region = "ap-southeast-1"
}

module "backup_bucket" {
  source    = "./modules/bucket"
  providers = { aws = aws.dr }
}</code></pre>
<h3>Publishing modules</h3>
<p>To publish to the public registry, the repository must be public on GitHub, named <code>terraform-&lt;PROVIDER&gt;-&lt;NAME&gt;</code> (for example <code>terraform-aws-network</code>),
and use semantic-version tags like <code>v1.2.0</code>. HCP Terraform's <strong>private registry</strong> offers the same for an organisation's own modules, with access limited to its members.</p>
<p><strong>Exam tip:</strong> the benefits of modules are reuse, consistency, encapsulation and less code. Question wording such as "avoid copy-pasting the same resources across environments" points to modules.</p>
"""),
    ], "quiz": [
        Q("A root module needs the ID of a subnet created inside a child module. How does it get it?",
          ["Reads module.network.aws_subnet.public.id directly", "The child declares an output and the root references module.network.<output_name>", "It uses terraform_remote_state", "Using depends_on"], 1,
          "A parent can only see a child module's declared outputs. Internal resources are encapsulated."),
        Q("For which module source type can you use the version argument?",
          ["A local directory path", "A Git URL", "A registry module", "An HTTPS zip file"], 2,
          "The version argument is supported only for registry modules (public or private). For Git use ?ref= and for others pin the URL itself."),
        Q("You change a module's source to a new location. What must you run before plan?",
          ["terraform refresh", "terraform init", "terraform fmt", "terraform taint"], 1,
          "init installs modules. Changes to module sources require re-initialisation."),
        Q("What naming pattern must a GitHub repository follow to be published to the public Terraform Registry as a module?",
          ["module-<NAME>-<PROVIDER>", "<PROVIDER>-terraform-<NAME>", "terraform-<PROVIDER>-<NAME>", "tf-<NAME>"], 2,
          "The registry requires terraform-<PROVIDER>-<NAME>, a public repo and semantic version tags."),
        Q("What is the recommended way to give a reusable module a non-default provider configuration?",
          ["Define a provider block with credentials inside the module", "Pass it with the providers argument in the module block", "Copy the provider block into every resource", "Use the provider alias in the module's variables"], 1,
          "Providers should be configured in the root module and passed to children with the providers meta-argument."),
    ]},
    # ------------------------------------------------------------------ 6
    {"title": D6, "lessons": [
        L("What state is and why Terraform needs it", 7, """
<p>The <strong>state</strong> is Terraform's record of the real objects it manages: a JSON mapping from each resource address in your code (<code>aws_instance.web</code>)
to the real object's ID and attributes. It serves several purposes:</p>
<ul>
<li><strong>Mapping</strong>: which real resource belongs to which block of code.</li>
<li><strong>Metadata</strong>: dependencies, and the provider each resource uses, so Terraform can destroy things in the right order even after you delete code.</li>
<li><strong>Performance</strong>: a cache of attributes so large configurations do not need to query every object on every run.</li>
<li><strong>Collaboration</strong>: with a remote backend, a team shares one source of truth.</li>
</ul>
<p>By default state is a local file, <code>terraform.tfstate</code>, with the previous version in <code>terraform.tfstate.backup</code>.</p>
<p>Rules to remember:</p>
<ul>
<li>State can contain <strong>secrets in plain text</strong> (database passwords, keys). Store it encrypted with limited access.</li>
<li><strong>Never commit state to Git</strong> and never hand-edit it. Use <code>terraform state</code> commands.</li>
<li>Lose the state and Terraform no longer knows what it manages: the next plan wants to create everything again, causing duplicates or conflicts.</li>
</ul>
<p>Terraform refreshes state against the real world during <code>plan</code> and <code>apply</code>. The old standalone <code>terraform refresh</code> command is deprecated; use
<code>terraform plan -refresh-only</code> or <code>terraform apply -refresh-only</code>, which shows the changes first.</p>
<p><strong>Common trap:</strong> <code>.terraform/</code> (plugins) and <code>terraform.tfstate</code> (state) are different things. Only the state matters for what is managed.</p>
"""),
        L("Backends, remote state and locking", 8, """
<p>A <strong>backend</strong> decides where state is stored and where operations run. The default is the <code>local</code> backend. Teams use a remote backend:</p>
<pre><code>terraform {
  backend "s3" {
    bucket       = "wm-tfstate-prod"
    key          = "network/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true      # S3-native locking
  }
}</code></pre>
<p>Common remote options are S3, Azure Blob Storage (<code>azurerm</code>), Google Cloud Storage (<code>gcs</code>), and HCP Terraform (the <code>cloud</code> block, next domain).
Benefits: shared access, encryption at rest, versioning and <strong>state locking</strong>, which blocks two people applying at the same time and corrupting state.
For S3, locking now uses a lock file in the bucket (<code>use_lockfile = true</code>); the older DynamoDB table approach is deprecated.</p>
<ul>
<li>A backend block <strong>cannot use variables or references</strong>; its values must be literal. Supply sensitive or varying parts with <code>terraform init -backend-config=...</code>.</li>
<li>Changing the backend requires <code>terraform init -migrate-state</code> (copy existing state) or <code>-reconfigure</code> (start without migrating).</li>
</ul>
<h3>Reading another configuration's outputs</h3>
<pre><code>data "terraform_remote_state" "network" {
  backend = "s3"
  config = {
    bucket = "wm-tfstate-prod"
    key    = "network/terraform.tfstate"
    region = "ap-south-1"
  }
}

# data.terraform_remote_state.network.outputs.vpc_id</code></pre>
<p>Only <strong>root module outputs</strong> are readable this way. Granting that access exposes the whole state, so many teams publish values another way (for example a data source or parameter store).</p>
<p><strong>Exam tip:</strong> "prevent two engineers from running apply at once" means <em>state locking</em>.</p>
"""),
        L("Working with state: the terraform state commands and workspaces", 8, """
<p>Use the CLI, never a text editor, to inspect or change state.</p>
<table>
<thead><tr><th>Command</th><th>What it does</th></tr></thead>
<tbody>
<tr><td><code>terraform state list</code></td><td>List resource addresses in state</td></tr>
<tr><td><code>terraform state show aws_instance.web</code></td><td>Show one resource's attributes</td></tr>
<tr><td><code>terraform state mv SRC DEST</code></td><td>Rename or move an address (for example into a module)</td></tr>
<tr><td><code>terraform state rm ADDRESS</code></td><td>Stop managing a resource <em>without destroying it</em></td></tr>
<tr><td><code>terraform state pull</code> / <code>push</code></td><td>Download or upload the raw state</td></tr>
<tr><td><code>terraform show</code></td><td>Readable view of the whole state</td></tr>
</tbody></table>
<p><code>state mv</code> and <code>state rm</code> change only Terraform's records, not the real infrastructure. In modern Terraform you can often do the same thing in code with <code>moved</code> and <code>removed</code> blocks
(see the maintenance domain), which are reviewable.</p>
<h3>CLI workspaces</h3>
<p>A <strong>workspace</strong> is an extra, named state for the same configuration:</p>
<pre><code>terraform workspace list
terraform workspace new staging
terraform workspace select staging
# in code: terraform.workspace  gives the current name</code></pre>
<p>Every configuration starts in the workspace <code>default</code>, which you cannot delete. Workspaces let you keep several copies of one configuration (for example per feature branch), but
they share the same backend, credentials and code. Because of that, they are <em>not</em> a strong isolation boundary between dev and prod; many teams prefer separate directories or HCP Terraform workspaces for that.</p>
<p><strong>Common trap:</strong> do not confuse <strong>CLI workspaces</strong> with <strong>HCP Terraform workspaces</strong>. HCP workspaces are much more: each has its own variables, state, run history and permissions.</p>
"""),
    ], "quiz": [
        Q("What can the Terraform state file contain that makes protecting it important?",
          ["Only resource names", "Sensitive values such as passwords and keys in plain text", "The provider source code", "The cloud account's billing data"], 1,
          "State holds resource attributes, including secrets. Keep it encrypted, access-controlled and out of version control."),
        Q("What is the main purpose of state locking?",
          ["Encrypt the state file", "Prevent concurrent operations from corrupting state", "Speed up planning", "Hide sensitive outputs"], 1,
          "Locking ensures only one operation can write to the state at a time."),
        Q("An engineer wants Terraform to stop managing a bucket but leave the bucket in the cloud. Which command does that?",
          ["terraform destroy -target=aws_s3_bucket.logs", "terraform state rm aws_s3_bucket.logs", "terraform state mv aws_s3_bucket.logs null", "terraform taint aws_s3_bucket.logs"], 1,
          "state rm removes the record from state only, so the real bucket stays. (The same can be done declaratively with a removed block.)"),
        Q("Why can't a backend block reference input variables?",
          ["Variables are not supported in Terraform 1.x", "The backend is initialised before variables and other configuration are evaluated", "Backend settings must be encrypted", "Only locals are allowed there"], 1,
          "Terraform needs the backend before it evaluates configuration, so backend arguments must be literal. Use -backend-config for dynamic or secret parts."),
        Q("What is true of the 'default' CLI workspace?",
          ["It can be deleted once another workspace exists", "It exists in every configuration and cannot be deleted", "It always runs in HCP Terraform", "It uses a different backend from others"], 1,
          "The default workspace always exists. Other workspaces share the same backend configuration."),
    ]},
    # ------------------------------------------------------------------ 7
    {"title": D7, "lessons": [
        L("Importing existing infrastructure", 8, """
<p>Infrastructure created by hand can be brought under Terraform's control by <strong>importing</strong> it into state. Importing attaches a real object's ID to a resource address; you still
need the matching configuration.</p>
<p>The modern way is an <strong><code>import</code> block</strong>, which is planned and reviewed like any other change:</p>
<pre><code>import {
  to = aws_s3_bucket.legacy
  id = "wm-legacy-assets"
}

resource "aws_s3_bucket" "legacy" {
  bucket = "wm-legacy-assets"
}</code></pre>
<pre><code>$ terraform plan                                  # shows "will be imported"
$ terraform plan -generate-config-out=generated.tf   # drafts the resource block for you
$ terraform apply</code></pre>
<p>The older CLI command does the same in one imperative step and has no review stage:</p>
<pre><code>terraform import aws_s3_bucket.legacy wm-legacy-assets</code></pre>
<ul>
<li>Import <strong>only updates state</strong>; it does not create or change real resources, and the ID format depends on the resource type (see the provider docs).</li>
<li>Always run <code>plan</code> afterwards. Any difference between your code and the imported object shows up as a change to fix.</li>
<li>Generated configuration is a starting point; tidy it before committing.</li>
</ul>
<p><strong>Common trap:</strong> importing without writing a resource block (with the CLI command) fails: Terraform needs somewhere to attach the object.</p>
"""),
        L("Moving, renaming and removing without downtime", 7, """
<p>Refactoring changes resource addresses (renaming, adding <code>for_each</code>, moving into a module). Without help, Terraform sees "old address gone, new address added" and plans to <em>destroy and re-create</em>.
Tell it the object is the same with a <strong><code>moved</code> block</strong>:</p>
<pre><code>moved {
  from = aws_instance.web
  to   = aws_instance.app
}

moved {
  from = aws_s3_bucket.logs
  to   = module.storage.aws_s3_bucket.logs
}</code></pre>
<p>The plan then shows "has moved to" and no replacement. Keep <code>moved</code> blocks in module code so every consumer migrates safely.</p>
<p>To stop managing something <em>without destroying it</em>, use a <strong><code>removed</code> block</strong>:</p>
<pre><code>removed {
  from = aws_instance.old_jump_host
  lifecycle {
    destroy = false     # forget it; leave the real server running
  }
}</code></pre>
<table>
<thead><tr><th>Goal</th><th>Declarative</th><th>Imperative</th></tr></thead>
<tbody>
<tr><td>Adopt existing object</td><td><code>import</code> block</td><td><code>terraform import</code></td></tr>
<tr><td>Rename / move address</td><td><code>moved</code> block</td><td><code>terraform state mv</code></td></tr>
<tr><td>Forget without deleting</td><td><code>removed</code> block with <code>destroy = false</code></td><td><code>terraform state rm</code></td></tr>
</tbody></table>
<p><strong>Exam tip:</strong> "refactor a resource name without recreating it" means a <code>moved</code> block (or <code>state mv</code>).</p>
"""),
        L("Drift, refresh-only runs and debugging with logs", 7, """
<p><strong>Drift</strong> is when real infrastructure no longer matches your state and configuration, usually because someone changed it by hand. Every normal <code>plan</code> refreshes first, so drift shows up as a proposed change
that would put things <em>back</em> to what the code says.</p>
<p>To accept what exists now into state without changing anything, run a <strong>refresh-only</strong> plan and apply:</p>
<pre><code>$ terraform plan -refresh-only
Note: Objects have changed outside of Terraform
  ~ aws_instance.web: tags changed
$ terraform apply -refresh-only</code></pre>
<p>Decide per case: if the manual change was a mistake, run a normal apply to undo it; if it should be kept, update the configuration to match (or use <code>ignore_changes</code> for attributes managed elsewhere, such as autoscaling-managed counts).</p>
<h3>Debugging</h3>
<p>Enable detailed logs with environment variables:</p>
<pre><code>export TF_LOG=DEBUG          # TRACE, DEBUG, INFO, WARN, ERROR (TRACE is most detailed)
export TF_LOG_PATH=./tf.log  # write to a file instead of the terminal
terraform plan
unset TF_LOG TF_LOG_PATH</code></pre>
<p><code>TF_LOG_CORE</code> and <code>TF_LOG_PROVIDER</code> set levels separately. Logs can contain secrets, so handle them carefully.</p>
<p>Other maintenance tools: <code>terraform providers</code> (which providers the configuration needs), <code>terraform console</code> (test expressions), <code>terraform graph</code>, and <code>terraform test</code>
with <code>.tftest.hcl</code> files to run automated checks on modules.</p>
<p><strong>Common trap:</strong> upgrading a provider is a change like any other: read its upgrade notes, run <code>init -upgrade</code> and review the plan.</p>
"""),
    ], "quiz": [
        Q("An engineer uses an import block for an existing bucket. What does applying it change?",
          ["It creates a new bucket", "It records the existing bucket in Terraform state", "It deletes the bucket and rebuilds it", "It copies the bucket to another region"], 1,
          "Import only adds the real object to state under the given address. A matching resource block is still required."),
        Q("You rename aws_instance.web to aws_instance.app in code. How do you avoid a destroy and re-create?",
          ["Add a moved block from the old to the new address", "Run terraform refresh", "Add prevent_destroy", "Delete the state file"], 0,
          "A moved block (or terraform state mv) tells Terraform that the new address is the same real object."),
        Q("Which pair is correct for forgetting a resource without destroying it?",
          ["terraform state rm, or a removed block with destroy = false", "terraform destroy -target, or a moved block", "terraform taint, or an import block", "terraform refresh, or a check block"], 0,
          "Both state rm and a removed block with lifecycle destroy = false remove it from state and leave the real object."),
        Q("Someone edited a tag on a managed instance in the console. What does terraform plan -refresh-only do?",
          ["Reverts the tag", "Shows the drift and, if applied, only updates state to match reality", "Destroys the instance", "Imports a new instance"], 1,
          "Refresh-only compares state to the real world and proposes state updates only; infrastructure is not changed."),
        Q("How do you write verbose Terraform logs to a file?",
          ["terraform plan -verbose=file", "Set TF_LOG to a level and TF_LOG_PATH to a file", "Set TF_VERBOSE=1", "Add logging = true to the terraform block"], 1,
          "TF_LOG sets the level (for example TRACE or DEBUG) and TF_LOG_PATH sends the output to a file."),
    ]},
    # ------------------------------------------------------------------ 8
    {"title": D8, "lessons": [
        L("What HCP Terraform is and how it runs your code", 7, """
<p><strong>HCP Terraform</strong> (formerly Terraform Cloud) is HashiCorp's hosted platform for running Terraform as a team. <strong>Terraform Enterprise</strong> is the self-hosted version of the same product.
It adds, on top of the CLI:</p>
<ul>
<li><strong>Remote state</strong> storage with locking, encryption and version history.</li>
<li><strong>Remote runs</strong>: plan and apply execute on HCP Terraform's infrastructure (or your own <em>agents</em>), not on laptops.</li>
<li><strong>Access control</strong> with teams and permissions, and an audit trail.</li>
<li><strong>Policy as code</strong>, a private registry, cost estimation and more.</li>
</ul>
<p>The organising unit is the <strong>workspace</strong>. Each HCP Terraform workspace holds its own configuration, <strong>variables</strong>, <strong>state</strong>, run history and permissions.
Workspaces are grouped into <strong>projects</strong>, which share access rules, within an <strong>organization</strong>.</p>
<h3>Three ways to run</h3>
<table>
<thead><tr><th>Workflow</th><th>How runs start</th></tr></thead>
<tbody>
<tr><td>VCS-driven</td><td>A Git commit or pull request triggers a run (speculative plans on PRs)</td></tr>
<tr><td>CLI-driven</td><td>You run <code>terraform plan</code> or <code>apply</code> locally and the run executes remotely</td></tr>
<tr><td>API-driven</td><td>Your automation starts runs through the API</td></tr>
</tbody></table>
<p>Connect the CLI to a workspace with a <code>cloud</code> block, after <code>terraform login</code>:</p>
<pre><code>terraform {
  cloud {
    organization = "acme"
    workspaces {
      name = "network-prod"
    }
  }
}</code></pre>
<p><strong>Common trap:</strong> a <code>cloud</code> block replaces a <code>backend</code> block; a configuration uses one or the other.</p>
"""),
        L("Variables, credentials and sharing across workspaces", 7, """
<p>In HCP Terraform you set values in the workspace, not in files on a laptop.</p>
<ul>
<li><strong>Terraform variables</strong> map to <code>variable</code> blocks (the same as <code>.tfvars</code>).</li>
<li><strong>Environment variables</strong> are set in the run environment, for example <code>AWS_ACCESS_KEY_ID</code> or <code>TF_LOG</code>.</li>
<li>Either kind can be marked <strong>sensitive</strong>: write-only in the UI and API, never shown again.</li>
<li><strong>Variable sets</strong> define variables once and apply them to many workspaces or whole projects, which is ideal for shared cloud credentials.</li>
</ul>
<p>Prefer <strong>dynamic provider credentials</strong> (OIDC-based short-lived credentials for AWS, Azure, Google Cloud and others) over long-lived keys stored as variables.</p>
<h3>Sharing data between workspaces</h3>
<ul>
<li><strong>Remote state sharing</strong>: allow chosen workspaces to read another's outputs with <code>terraform_remote_state</code>.</li>
<li><strong>Run triggers</strong>: when workspace A applies, automatically queue a run in workspace B that depends on it.</li>
</ul>
<h3>Teams and permissions</h3>
<p>Give teams the least access they need (read, plan, write, admin) per workspace or project. Organisation owners manage membership and settings.</p>
<p><strong>Exam tip:</strong> "the same cloud credentials for many workspaces" means a <strong>variable set</strong>. "Run B automatically after A applies" means a <strong>run trigger</strong>.</p>
"""),
        L("Policy, registry and governance features", 7, """
<p>HCP Terraform and Terraform Enterprise add guardrails between <em>plan</em> and <em>apply</em>. Some features depend on your plan tier, so know what each does rather than which tier includes it.</p>
<table>
<thead><tr><th>Feature</th><th>What it does</th></tr></thead>
<tbody>
<tr><td><strong>Policy as code</strong></td><td>Enforce rules automatically on every run with <strong>Sentinel</strong> (HashiCorp's policy language) or <strong>Open Policy Agent (OPA)</strong>. Sentinel enforcement levels: advisory (warn only), soft-mandatory (can be overridden by authorised users), hard-mandatory (blocks the run). OPA policies are advisory or mandatory.</td></tr>
<tr><td><strong>Run tasks</strong></td><td>Call external services (security scanners, cost tools) at set points in a run and use their result to pass or fail it.</td></tr>
<tr><td><strong>Cost estimation</strong></td><td>Show the estimated monthly cost change of a plan.</td></tr>
<tr><td><strong>Private registry</strong></td><td>Host your organisation's own modules and providers with versioning.</td></tr>
<tr><td><strong>No-code provisioning</strong></td><td>Let users deploy approved modules from a form, without writing Terraform.</td></tr>
<tr><td><strong>Health assessments</strong></td><td>Scheduled checks that detect drift and failing checks.</td></tr>
<tr><td><strong>Agents</strong></td><td>Run plans and applies inside your own network to reach private resources.</td></tr>
<tr><td><strong>Run lifecycle</strong></td><td>Pending, plan, policy check, (confirm), apply. A workspace can auto-apply or require manual approval.</td></tr>
</tbody></table>
<p>Speculative plans on pull requests show reviewers what a change would do without any apply. State versions are kept so you can inspect and roll back to earlier states.</p>
<p><strong>Common trap:</strong> Sentinel and OPA are different engines; Sentinel is HashiCorp's own language, OPA uses Rego. Both run as policy checks <em>after the plan and before the apply</em>.</p>
"""),
    ], "quiz": [
        Q("Which HCP Terraform construct holds its own state, variables, run history and permissions?",
          ["A variable set", "A workspace", "A policy set", "A run task"], 1,
          "An HCP Terraform workspace is the unit of management for a single configuration's state, variables and runs."),
        Q("You need the same cloud credentials available to fifty workspaces. What is the best fit?",
          ["Copy the variable into each workspace by hand", "Create a variable set and apply it to the workspaces or project", "Put the credentials in a .tfvars file in Git", "Use a local backend"], 1,
          "Variable sets define values once and share them across workspaces and projects. Mark secrets sensitive, or better, use dynamic credentials."),
        Q("Where in a run do Sentinel or OPA policy checks execute?",
          ["Before init", "After the plan and before the apply", "After the apply finishes", "Only on the developer's laptop"], 1,
          "Policy checks evaluate the plan and can block the apply depending on the enforcement level."),
        Q("A configuration's terraform block contains a cloud block. What does that mean?",
          ["It stores state in an S3 bucket", "It connects the CLI to an HCP Terraform workspace", "It enables cost estimation locally", "It disables locking"], 1,
          "The cloud block configures the integration with HCP Terraform or Terraform Enterprise, replacing a backend block."),
        Q("Which workflow starts a run when a commit is merged to the connected branch?",
          ["CLI-driven", "API-driven", "VCS-driven", "Local"], 2,
          "In the VCS-driven workflow a repository webhook triggers runs, including speculative plans on pull requests."),
    ]},
]

TIPS = (
    "<h3>On exam day</h3><ul>"
    "<li>The exam is about 60 minutes, so do not stall: flag a hard question and move on.</li>"
    "<li>Read each option fully. Terraform questions often differ by one word (<code>state rm</code> vs <code>destroy</code>, <code>-replace</code> vs <code>-target</code>).</li>"
    "<li>Where the question says \"best\", prefer the declarative, reviewable and repeatable option.</li>"
    "</ul>"
)

SECTIONS.append({"title": "Check your readiness", "lessons": [
    readiness_lesson("hashicorp-terraform-associate", "the Terraform Associate (004)", [D1, D2, D3, D4, D5, D6, D7, D8], TIPS),
]})

SPEC = {
    "slug": SLUG,
    "title": "Terraform Associate (004) Prep",
    "category_slug": "devops",
    "copy": COPY,
    "sections": SECTIONS,
    "certifications": CERT_SLUGS,
    "stage": "Exam prep",
}


async def main() -> None:
    await build_course(SPEC)


if __name__ == "__main__":
    asyncio.run(main())
