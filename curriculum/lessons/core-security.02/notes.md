# Identity: authentication vs authorization, MFA and SSO

Imagine a website you once used has a data breach, and your password is in the leaked data. A few days later, someone tries that same password on your work account. Two ideas decide whether they get in and what they could do if they did: authentication and authorization. These two words are easy to mix up.

## Two questions every system asks

Every time you use a system, it answers two separate questions.

- **Authentication** asks: *who are you?* The system checks your proof, such as a password or a passkey. It decides whether you really are the person you claim to be.
- **Authorization** asks: *now that we know who you are, what may you do?* The system checks your roles and permissions. It decides whether to allow one specific action.

Authentication always comes first. A system can't decide what you may do until it knows who is asking. People often shorten the two words to **AuthN** (authentication) and **AuthZ** (authorization).

## Authentication factors

Proof of identity comes in three kinds, called **factors**.

| Factor | Meaning | Examples |
|---|---|---|
| Something you know | A secret in your head | Password, PIN |
| Something you have | A device you hold | Phone with an authenticator app, hardware security key |
| Something you are | A feature of your body | Fingerprint, face |

**Multi-factor authentication (MFA)** means proving who you are with two or more *different kinds* of factor. **Two-factor authentication (2FA)** is MFA with exactly two factors. A password plus a security question is still only one kind of factor, because you know both. So it is not MFA.

## Why MFA matters

Passwords on their own fail in familiar ways:

- People reuse them across sites, so one breach exposes many accounts.
- People choose weak passwords that are easy to guess.
- People type them into fake login pages. This trick is called **phishing**.

With MFA, a stolen password is not enough. The attacker would also need your phone, your security key or your fingerprint.

Second factors are not all equally strong:

- **Passkeys and hardware security keys** are tied to the real website, so a fake page can't reuse them. They are called **phishing resistant**.
- **Authenticator app codes** are much better than a password alone. But you can still be tricked into typing a code into a fake page.
- **Text message (SMS) codes** are the weakest common option. They can be phished, and they can be intercepted if someone takes over your phone number.

When you turn MFA on, the site usually gives you **recovery codes**. They let you sign in if you lose your second factor. Store them somewhere safe and separate from your phone.

## Authorization: roles and least privilege

After you sign in, authorization is checked again on every action you take. Most systems group permissions into **roles**, such as reader, editor or administrator, and give each person a role.

A good rule is **least privilege**: give each person only the access their work needs. If an account is ever taken over, less access means less damage.

## Single sign-on (SSO)

A company might use dozens of apps. If each app has its own password, people end up with dozens of passwords to reuse, forget and reset. **Single sign-on (SSO)** solves this. One trusted service, the **identity provider (IdP)**, does the authentication for all the apps.

1. You open an app.
2. The app redirects you to the identity provider.
3. You sign in there once, with your password and your second factor.
4. The identity provider sends the app a signed message (often called an assertion or a token) that says who you are.
5. The app trusts that message. Then it does its own authorization: it checks your role.

Common standards for SSO are **SAML** and **OpenID Connect (OIDC)**. OpenID Connect is built on **OAuth 2.0**. OAuth 2.0 on its own is an authorization framework: it lets one app act on your behalf with limited permissions.

SSO helps the organization too. MFA rules are set in one place. When someone leaves, an administrator disables one account at the identity provider, and that person can no longer sign in to any connected app.

Remember the split: SSO centralises *authentication*. Each app still decides *authorization*.

## Worked example

Meera is a developer at an example company that uses SSO for its code hosting platform.

- She opens the platform. It redirects her to the company identity provider.
- She enters her password and approves a passkey prompt. Authentication succeeds, and the identity provider sends a signed message back to the platform.
- She opens a project and reads its code. Her role on that project allows reading and writing, so authorization allows it.
- She opens the project's admin settings and sees "access denied". Her role doesn't include admin rights. Authentication still worked; authorization said no.

Web systems show the same split in their HTTP status codes:

| Status | Name | What it really means |
|---|---|---|
| 401 | Unauthorized | The server doesn't know who you are. Authenticate and try again. |
| 403 | Forbidden | The server knows who you are, and you are not allowed. |

The name "Unauthorized" for 401 is a historical quirk. It is really about authentication.

## Try it

1. Choose an account that matters to you, such as your email or a code hosting account. Open its security or sign-in settings.
2. Note which sign-in methods are turned on. Is there a second factor?
3. If there is no second factor, add a passkey, a security key or an authenticator app. Follow the site's own instructions.
4. Save the recovery codes the site gives you. Store them somewhere safe and separate from your phone.
5. Find the list of connected or authorized apps. This list is authorization: what other apps may do with your account. Revoke any app you no longer use.
6. Clean up: keep your new second factor. If you added a test method you don't plan to use, remove it, but only after you confirm another factor works.

## Exam tips

- "Who you are" is authentication; "what you can do" is authorization. Questions about roles and permissions are authorization questions.
- MFA needs two or more *different kinds* of factor. A password plus a security question is not MFA. Many platforms call it two-factor authentication (2FA).
- SSO centralises authentication at an identity provider. It does not replace each app's own permissions. SAML is a standard you will often see for organization SSO.
- Recovery codes are how you get back in when you lose your second factor.
- Passkeys and security keys are phishing resistant; text message codes are the weakest common option.

## Key terms

- **Authentication (AuthN)**: proving who you are.
- **Authorization (AuthZ)**: deciding what an authenticated person may do.
- **Factor**: one kind of proof: something you know, have or are.
- **MFA / 2FA**: signing in with two or more different kinds of factor.
- **Passkey**: a sign-in credential tied to one website and stored on your device; phishing resistant.
- **Recovery codes**: one-time codes for signing in when you lose your second factor.
- **Least privilege**: giving only the access a person's work needs.
- **Single sign-on (SSO)**: one sign-in at an identity provider that gives access to many apps.
- **Identity provider (IdP)**: the trusted service that authenticates users for other apps.
- **SAML and OpenID Connect**: common standards for SSO.
