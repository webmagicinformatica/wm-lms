# What next: GitHub Advanced Security, CKS and cloud security

Your pipeline now blocks secrets, scans every pull request, signs and attests its image, and lets only verified workloads run on a cluster. That leaves one practical question: where should your next hours of study go?

There are three good directions. Each one goes deeper into one part of what you have built. This page explains what each path covers, who it suits, and how to choose between them.

## Why pick one direction

Think back to the trust boundaries in your threat model: the developer laptop, the repository, the runner, the registry, the cloud and the cluster. Each next step goes deeper into one of these places.

- **GitHub Advanced Security** goes deeper into the repository and its alerts.
- **CKS**, the Certified Kubernetes Security Specialist, goes deeper into the cluster.
- **Cloud security for AWS and Azure** goes deeper into identities, logs and posture in your cloud accounts.

The best choice is usually the one closest to the work you do every week. You practise what you study, so the knowledge stays.

## Path 1: GitHub Advanced Security

You have already used most of the building blocks: secret scanning, push protection, custom patterns, validity checks, CodeQL, SARIF upload, Dependabot, dependency review and security overview.

These features are now sold as two products, **GitHub Secret Protection** and **GitHub Code Security**. Most of them are free on public repositories. For private repositories, check which features your plan includes on GitHub's current pricing and documentation pages.

Going deeper means running these features across a whole organization: enabling them at scale with security configurations, watching coverage in security overview, and fixing a class of alerts across many repositories with security campaigns. The GitHub Advanced Security course on WebMagic Informatica follows this path.

GitHub also offers a certification on Advanced Security (listed as GH-500 at the time of writing). Check GitHub's official certification pages for the current exam code, topics and price before you plan.

This path suits you if you own organization settings and rulesets, maintain shared workflows, or are the person who triages security alerts.

## Path 2: CKS for deeper Kubernetes security

CKS is a certification from the Cloud Native Computing Foundation and the Linux Foundation. It is a hands-on, performance-based exam: you solve tasks at the command line in live clusters instead of answering multiple-choice questions.

It expects you to already hold the **CKA**, the Certified Kubernetes Administrator. Check the Linux Foundation site for the current eligibility rules.

You have already met its core ideas: Pod Security Admission, Kyverno admission policies, RBAC least privilege (role-based access control) and Falco runtime detection. The CKS curriculum also covers cluster setup and hardening, system hardening, reducing microservice vulnerabilities, supply chain security, and monitoring, logging and runtime security. Check the current curriculum before you plan, because the domains and their weights can change.

This path suits you if you run or administer Kubernetes clusters as part of your daily work.

## Path 3: Cloud security for AWS and Azure

You have used OIDC trust policies, CloudTrail, IAM Access Analyzer and Entra ID sign-in logs. You also met the posture tools, AWS Security Hub and Microsoft Defender for Cloud.

Cloud security courses for AWS and Azure go further into identity, networks, data protection, logging and posture management. The matching certifications are **AWS Certified Security - Specialty** and **Microsoft Certified: Azure Security Engineer Associate**. Read each official exam guide first; exam codes and topic lists are updated from time to time.

This path suits you if your work lives in cloud accounts: you own IAM roles, landing zones, logging or posture findings.

## The three paths side by side

| Path | Goes deeper into | Builds on | Suits you if you |
|---|---|---|---|
| GitHub Advanced Security | Repository, alerts, organization rollout | Secret scanning, CodeQL, Dependabot, dependency review | Own org settings or triage alerts |
| CKS | Cluster security | Pod Security, Kyverno, RBAC, Falco | Run Kubernetes clusters |
| Cloud security (AWS, Azure) | Identity, logging, posture | OIDC trust, CloudTrail, Entra ID, Security Hub | Own cloud accounts and IAM |

## Worked example

Meera works on a platform team. Her week is reviewing workflow changes, triaging code scanning alerts and rolling out rulesets. Another team runs the clusters, and the cloud accounts belong to a central cloud team. Her best first step is GitHub Advanced Security, because she will use it every day.

Her colleague Daniel runs the Kubernetes clusters every day, so CKS fits him. Someone who owns IAM roles and cloud logging would choose cloud security.

Same pipeline, three people, three different next steps. Each choice matches the work they already do.

## Certificate or skill

A certificate shows you passed an exam on one day. A skill is what you use when an alert fires. Practise first: keep your capstone pipeline running, read its alerts and fix them. Then use the official exam guide to find the gaps in what you know, and certify after that.

## Try it

1. Open your fork of the sample app and open `THREATS.md`.
2. For each of your five ranked risks, note which boundary it sits in: repository, runner, registry, cloud or cluster.
3. Mark the boundaries you work in every week.
4. Pick one path. In the GitHub UI, choose **Add file > Create new file**, name it `NEXT-STEPS.md`, and use this template:

```markdown
# Next steps

Path: <GitHub Advanced Security | CKS | Cloud security>
Why: <the boundary I work in every week>
First two topics:
1. <topic>
2. <topic>
Official exam page checked on: <date>
Review this plan on: <date>
```

5. Open the official exam page for your path (GitHub certifications, the Linux Foundation CKS page, AWS Certification or Microsoft Learn) and copy the current topic list into the file.
6. Commit the file to `main`.
7. Clean up: nothing new needs deleting. If you left a Codespace running from the capstone, stop it.

## Common mistakes

- Chasing a certificate before practising the skill in a real pipeline.
- Starting CKS without the Kubernetes administration base that the CKA covers.
- Assuming every GitHub security feature is available on private repositories without checking your plan.
- Trying all three paths at once. That usually means finishing none.
- Relying on remembered exam details instead of checking the official exam page.

## Key terms

- **GitHub Secret Protection / GitHub Code Security**: the two products that GitHub Advanced Security features are now sold as.
- **Security campaign**: a GitHub feature for fixing one class of alerts across many repositories.
- **CKA**: Certified Kubernetes Administrator, the base Kubernetes certification.
- **CKS**: Certified Kubernetes Security Specialist, a hands-on Kubernetes security exam.
- **Posture management**: continuous checks on live cloud resources, as in Security Hub or Defender for Cloud.
- **Trust boundary**: a point where control or trust changes, such as between the repository and the cloud.
