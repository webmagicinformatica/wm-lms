# Azure email limit request (Y-16)

Azure only accepts this from the portal on a free support plan. About 2 minutes:

1. Open https://portal.azure.com → **Help + support** → **Create a support request**.
2. Issue type: **Service and subscription limits (quotas)**. Subscription: **Visual Studio 1**.
   Quota type: **Azure Communication Services Email: Sending Limits** (if asked, the problem is "Email quota increase").
3. Severity: lowest. Contact: email. Paste the text below into the description and submit.

---

Please raise the Azure Communication Services Email sending limits for this subscription.

- Company: WebMagic Informatica (https://webmagicinformatica.com), an online learning platform for cloud, DevOps and AI courses, mainly for learners in India.
- Subscription ID: e524d7e2-3368-4528-9009-c4117159fac9
- Communication Services resource: webmagic-acs (resource group WEBMAGIC-PROD); Email service: webmagic-email
- Sending domain: webmagicinformatica.com, a custom customer-managed domain with domain, SPF and DKIM verified, already used for sending.
- Email types: transactional (sign-up, password reset, purchase receipts, course and test results, security alerts) and notifications to registered learners (course reminders, job-match alerts).
- Requested limits: 100 emails per minute and 1,000 per hour (about 10,000 per day at peak). Current: 30 per minute, 100 per hour.
- Reason: we hit PerSubscriptionPerHourLimitExceeded sending daily course reminders to about 500 enrolled learners, which also blocked password-reset emails for that hour. Reminders are now spread over the day, but we need headroom for normal growth.
- Recipients: only people who registered on our website and enrolled in a course; no purchased or scraped lists.
- Unsubscribe: every reminder and notification links to the learner's notification settings, where each type can be switched off; reminders stop after a set number or when the learner returns.
- Bounces: every send is logged with its result; failing addresses are reviewed and their notifications switched off, and we are adding automatic suppression of repeated hard bounces.
