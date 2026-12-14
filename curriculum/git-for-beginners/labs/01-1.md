# Lab: Create and secure your GitHub account

**Goal**

You will create a GitHub account (or use the one you have), turn on two-factor authentication (2FA), and keep your email private so your commits show a GitHub "noreply" address instead of your real one. Then you will create your own copy of the sample website, called `my-site`, which every later lab uses.

**Where and cost**

- **Where:** the GitHub website, in your web browser. You don't need to install anything on your own computer.
- **Time:** about 12 minutes.
- **Cost:** free. A free GitHub account is enough for everything in these labs.

**Before you start**

- An email address where you can receive mail. GitHub sends a code to it when you sign up.
- A phone with an authenticator app. This is an app that shows a new 6-digit code every 30 seconds, for example Microsoft Authenticator, Google Authenticator or the app built into your password manager.
- A safe place to keep recovery codes, such as a password manager or a printed sheet. You need these codes if you lose your phone.
- The link to the course template repository. You'll find it on the lab page.
- A current version of Chrome, Edge, Firefox or Safari.

GitHub sometimes renames buttons or moves them a little. If a label differs slightly from the one shown here, look for the closest match on the same page.

## Create your GitHub account

1. Go to `https://github.com/signup`. If you already have an account, sign in at `https://github.com/login` and go to the next section.
2. Fill in the form:
   - **Email:** an address you can read now.
   - **Password:** a long, unique password. A password manager can create one for you.
   - **Username:** the name people will see, for example `your-username`. Use letters, digits and single hyphens. Pick it carefully, because it becomes part of your profile URL and your noreply address.
   - **Country/Region:** where you live.
3. Select **Create account** (or **Continue**) and complete the verification puzzle if one appears.
4. Open the email from GitHub, copy the launch code, paste it into the page and continue. This step also verifies your email address.
5. If GitHub shows personalisation questions, answer them or skip them. You can use a free plan for everything in these labs.

## Turn on two-factor authentication

2FA means that signing in needs your password and also a code from your phone. GitHub requires it for accounts that contribute code, so it's best to set it up now.

1. Select your profile picture in the top-right corner, then select **Settings**.
2. In the left sidebar, under **Access**, select **Password and authentication**.
3. Under **Two-factor authentication**, select **Enable two-factor authentication**.
4. Choose the authenticator app method. Open your authenticator app, add a new account and scan the QR code shown on the page. If you can't scan it, select the option to enter the setup key by hand.
5. Type the 6-digit code from the app into the verification field and continue.
6. GitHub shows your **recovery codes**. Select **Download** (or copy them) and store them somewhere safe. Then confirm that you have saved them, for example with **I have saved my recovery codes**.
7. Finish the wizard. If GitHub offers to add a passkey or a security key as well, you can do that now or later.
8. Back on **Password and authentication**, check that **Two-factor authentication** now shows as enabled.

## Keep your email private

1. In the left sidebar of **Settings**, under **Access**, select **Emails**.
2. Make sure your address shows as verified. If it shows **Unverified**, select **Resend verification email** and follow the link in the email.
3. Tick **Keep my email addresses private**.
4. Read the text under that checkbox. It now shows your noreply address, which looks like this:

   ```text
   12345678+your-username@users.noreply.github.com
   ```

   The number at the start is your account ID. Copy your own address into a note, because the next lab needs it.
5. Also tick **Block command line pushes that expose my email**. With this setting on, GitHub rejects a push that contains a commit with your private email in it. This protects you if Git is ever set up with the wrong address.

From now on, commits you make on the GitHub website also use your noreply address.

## Create `my-site` from the template

A template repository is a starter project that you copy into a new repository of your own. The new repository starts with a fresh history.

1. Open the course template repository using the link on the lab page.
2. Select the green **Use this template** button, then **Create a new repository**.
3. On the **Create a new repository** page, set:
   - **Owner:** your username.
   - **Repository name:** `my-site`
   - **Description:** optional, for example `My practice website`.
   - **Visibility:** **Public**. Later labs publish this site with GitHub Pages, and publishing from a private repository needs a paid plan.
   - **Include all branches:** leave it unticked.
4. Select **Create repository**. After a few seconds you'll see `your-username/my-site` with the site files from the template, such as `index.html`.

**Check your work**

You're done when all of these are true:

1. On GitHub, **Settings > Password and authentication** shows **Two-factor authentication** as enabled.
2. **Settings > Emails** shows **Keep my email addresses private** ticked, and you have your noreply address, ending in `@users.noreply.github.com`, saved in a note.
3. `https://github.com/your-username/my-site` opens and lists the site files, such as `index.html`.

**Clean up**

Nothing to remove, and nothing here costs money. Keep the account, 2FA, the email settings, the `my-site` repository and the note with your noreply address: the next lab uses them.
