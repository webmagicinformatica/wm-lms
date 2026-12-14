# Securing access: 2FA, SAML SSO and Enterprise Managed Users

A developer leaves a company on Friday. On Monday, their GitHub account still works. Can they still open the company's private repositories? The answer depends on how the company controls access. GitHub gives you checks at three levels: the personal account, the organization and the enterprise. This page explains each one and when to use it.

## The idea: a badge and a guard

Think of a building badge, plus a guard at the door who checks with your employer before letting you in.

- **The badge** is your GitHub account. You prove it is yours with a password and a second factor.
- **The organization** sets rules its members must meet, such as requiring two-factor authentication.
- **The guard** is the company's identity provider (IdP), the system that holds employee accounts, such as Microsoft Entra ID or Okta. With single sign-on, GitHub checks with it before you reach company resources.
- **The door itself** can be limited to certain networks with an IP allow list.

## Two-factor authentication on your account

Two-factor authentication (2FA) means you need something besides your password to sign in. You turn it on under **Settings > Password and authentication**. GitHub now requires 2FA for most accounts that contribute code, so you may already have it.

| Method | How it works | Notes |
|---|---|---|
| Authenticator app | The app shows a time-based one-time code (TOTP) | The most common method |
| Passkey or security key | Public key cryptography, on your device or a hardware key | Resists phishing, because a fake site cannot use it |
| GitHub Mobile | You approve a sign-in prompt on your phone | Convenient if you already use the app |
| SMS text message | A code is sent by text | Not available in every country; the weakest option |

Add more than one method, so losing one device does not lock you out.

## Recovery codes

When you set up 2FA, GitHub gives you a set of **recovery codes**. Each code works once. You use one to sign in when you have lost your phone or security key.

- Download them and store them somewhere safe, such as a password manager.
- You can view or regenerate them on the same settings page. Regenerating makes the old codes stop working.
- If you lose both your second factors and your recovery codes, you may lose the account. GitHub Support may not be able to restore access. There is an account recovery process, but it is not guaranteed; check the current documentation.

## Requiring 2FA in an organization

Organization owners can open **Organization settings > Authentication security** and require two-factor authentication for everyone in the organization. Members and outside collaborators who do not use 2FA then lose access to the organization until they turn it on. Check the current documentation for exactly how GitHub handles those accounts.

## SAML single sign-on and SCIM

SAML single sign-on (SSO) lets an organization or enterprise on **GitHub Enterprise Cloud** use its own identity provider.

1. The developer signs in to GitHub with their personal account as usual.
2. To open the organization's resources, GitHub sends them to the IdP for a SAML check.
3. If the IdP says yes, they get in. If the company has disabled their employee account, the check fails and the organization stays closed to them.

Personal access tokens (classic) and SSH keys also need to be authorized for the organization before they can reach its resources.

**SCIM** (System for Cross-domain Identity Management) goes one step further: the IdP adds and removes people automatically, instead of an owner doing it by hand.

## Enterprise Managed Users vs personal accounts

With standard SAML SSO, developers own their personal accounts. The company controls access, not the account. **Enterprise Managed Users (EMU)** is a different model for Enterprise Cloud.

| | Personal accounts with SAML SSO | Enterprise Managed Users |
|---|---|---|
| Who creates the account | The developer | The identity provider |
| Who owns it | The developer | The company |
| Public work | Can work on public and open source projects | Cannot create public content or contribute outside the enterprise |
| Username | Chosen by the developer | Ends with the company's short code |

Managed users authenticate through the IdP with SAML, or with OIDC for some providers. Check the documentation for the supported providers.

## IP allow lists and LDAP

- **IP allow lists** (Enterprise Cloud): owners list the IP addresses allowed to reach private organization or enterprise resources. Requests from other addresses are refused through the web, the API and Git, even with valid credentials.
- **LDAP** (Enterprise Server): GitHub Enterprise Server runs on the company's own infrastructure. It can connect to an existing LDAP directory so employees sign in with their company accounts. Server also supports built-in accounts, SAML and CAS.

## Worked example

A bank, Example Corp, adopts GitHub Enterprise Cloud. Its needs and the matching controls:

- Every account must be created and removed by the company, and no code may be published publicly. **Choose EMU.**
- Access must work only from office and VPN addresses. **Add an IP allow list.**
- A partner team with its own personal accounts joins a separate organization. **Use SAML SSO with SCIM there, and require 2FA.**

## Try it

You need only a free personal account.

1. Open **Settings > Password and authentication**. Confirm that two-factor authentication is on, or turn it on with an authenticator app.
2. Find **Recovery options** and view your recovery codes. Save them in a password manager.
3. Under **Passkeys** or **Security keys**, add a second method if your device supports it.
4. If you own a free organization, open **Organization settings > Authentication security** and read the option to require 2FA. Notice that SAML SSO settings appear only on Enterprise Cloud.
5. Clean up: if you added a passkey only for this test and do not want it, remove it from the same settings page.

## Exam tips

- SAML SSO is configured at the organization or enterprise level and needs GitHub Enterprise Cloud; it is not on a personal account.
- With SAML SSO, users keep personal accounts; with EMU, the IdP creates and controls the accounts.
- Recovery codes are your way back in after losing a second factor; each works once.
- LDAP belongs to GitHub Enterprise Server; IP allow lists restrict where requests come from.
- Requiring 2FA is an organization setting under Authentication security.

## Key terms

- **2FA**: a second proof of identity besides your password.
- **Passkey**: a phishing-resistant credential stored on a device, based on public key cryptography.
- **Recovery code**: a one-time code to sign in when your second factor is lost.
- **Identity provider (IdP)**: the system that holds a company's employee accounts.
- **SAML SSO**: sign-in that checks the IdP before granting access to organization resources.
- **SCIM**: a standard for adding and removing users automatically from the IdP.
- **Enterprise Managed Users**: accounts created, owned and controlled by the company's IdP.
- **IP allow list**: a list of addresses allowed to reach private resources.
- **LDAP**: a directory protocol GitHub Enterprise Server can use for sign-in.
