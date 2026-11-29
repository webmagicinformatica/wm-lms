# Joint testing checklist (T-01)

Click through these on the live site, on your phone and a laptop. Note anything that looks wrong, reads
badly or feels slow, with the page address. Accounts you need:
- **Visitor:** a private/incognito window.
- **Free learner:** a test account without Premium.
- **Premium member:** dab8106, or grant a test account Premium in Admin → Revenue → Premium → Give someone Premium.
- **Admin:** your admin login. Change the admin password first (Y-01).

## 1. Visitor (not signed in)

- [ ] **Homepage** `/`
  - The browser tab title doesn't say "Live Online Training".
  - The learner count is the same in the hero and the footer (10K+).
  - The Premium Career section shows prices and one Get Premium button.
  - On a phone, nothing scrolls sideways.
- [ ] **Learn menu:**
  - The courses, career tracks, certifications & mock tests and learning paths columns all show something.
  - Premium is in the top bar.
  - On a phone, the menu opens as an accordion.
- [ ] **No cart icon** in the header.
- [ ] **A course page:**
  - The instructor shows as "WebMagic Informatica team".
  - The course's own reviews show, if it has any.
  - "Share on WhatsApp" opens WhatsApp with the course link.
  - No "Designed and reviewed by…" line.
- [ ] **Mock tests** `/mock-tests`
  - All 8 exams are listed.
  - No ₹499 anywhere; each says "Included in Premium".
- [ ] **One exam page**, e.g. `/mock-tests/aws-certified-cloud-practitioner`
  - Exam topics, 5 sample questions with answers, and an FAQ.
  - The free readiness check asks you to sign up.
- [ ] **Jobs** `/jobs`: shows the Premium teaser. Job pages say "Hiring company".
- [ ] **An old WordPress address**, e.g. `/location/aws-training-in-pune`: lands on a real page, not a 404.

## 2. Free learner

- [ ] **Header:** your name with "Free" in small red text.
  - The profile menu has Upgrade to Premium, Rewards and Refer a friend.
- [ ] **Dashboard** `/student`
  - Continue card and Today panel.
  - Career snapshot blurred with one Get Premium.
  - A Get certified card.
  - Track cards with images.
- [ ] **Readiness check:** take one.
  - 15 questions, 20 minutes.
  - The result shows a bar per topic, 3 explained answers, and the rest locked with an unlock prompt.
  - A results email arrives.
  - Starting it again within 7 days is refused, and the page shows the date you can retake it.
- [ ] **A lesson**
  - Ask AI is locked with a sample answer.
  - The Jobs tab lists jobs and skills.
  - Finishing the course asks for a rating and review, and offers the readiness check.
- [ ] **Career home** `/student/career/home`: a locked preview.

## 3. Premium member

- [ ] **Header:** "Premium" in gold. No Premium or upgrade links anywhere in the menus.
- [ ] **Onboarding** `/student/onboarding`
  - The new steps appear: salary, skill ratings and weak areas, education, WhatsApp, job alerts.
  - Skip works.
  - Leaving halfway and coming back resumes where you stopped.
- [ ] **Career home:** matched jobs, CV score, next mock interview, applications and readiness.
- [ ] **Dashboard:** the Getting started checklist. Dismiss hides it for good.
- [ ] **A full mock exam:**
  - Finish it, then use "Ask the AI tutor" on a wrong answer.
  - Check the study plan links to lessons.
- [ ] **CV Builder:** upload your CV (Y-07). Every company and role is picked up, and the templates look right.
- [ ] **Emails:** the welcome/receipt email after you get Premium, and the reminders over the next days. Check the
  "Notifications" switches in My Profile.

## 4. Admin

- [ ] **Settings → Website & SEO → Homepage:** change the learner count. Check the homepage and footer both change,
  then set it back.
- [ ] **Settings → Email & notifications → Email sending:**
  - Shows Azure Communication Services as Active.
  - "Send a test now" arrives.
  - Check Replies go to (Y-09).
- [ ] **Learning → Mock Tests:** 8 packs, "Included in Premium", past buyers listed.
- [ ] **Learning → Ratings & Reviews:** a review left in step 2 can be approved, and it then shows on the course page.
- [ ] **Careers → Job Feed & Approvals:** approve or reject the waiting jobs (Y-02).
- [ ] **Revenue → Premium:** Members, Plan & prices and Revenue tabs load. Give a test account Premium, then cancel it.
- [ ] **Settings → System → Error log:** nothing new and unexpected.

## Report back

For each problem: the page address, what you did, what you expected, and a screenshot. I'll turn each one into a
tracker item and fix it.
