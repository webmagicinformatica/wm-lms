# The CIA triad and thinking like an attacker

A customer of a small online shop writes in. Their order history shows orders they never placed, and the checkout page was slow all morning. Was their data stolen? Was it changed? Or was the shop simply unavailable? To answer questions like these, and to stop them from happening, you need two things. The first is a clear way to describe what you protect. The second is the habit of looking at your system the way an attacker does.

## What you are protecting

An **asset** is anything that has value to you, and so also to an attacker. Most assets fall into a few groups:

- **Data**: customer records, orders, financial records and your source code.
- **Credentials**: passwords, keys and tokens. They matter as much as the data, because they are the way in to everything else.
- **Systems and services**: servers, the website, backups and the build system that produces your software.
- **Trust**: your customers' confidence in you, which sits behind everything above.

Write your assets down before you think about controls. You can't protect something you haven't named.

## The CIA triad

The **CIA triad** is a set of three properties. You use them to describe what an attack would break.

| Property | What it means | An attack that breaks it | Typical controls |
|---|---|---|---|
| Confidentiality | Only the right people can read something | A database backup left open to the public | Access control, encryption |
| Integrity | Data and code are changed only by the right people, in the right way | An invoice with a swapped bank account number | Reviews, signatures, checksums, logs |
| Availability | The system works when people need it | Ransomware that encrypts your files, or a flood of traffic | Backups, redundancy, rate limiting |

A few points make the triad more useful in practice:

- **One incident can hit several properties.** Ransomware often copies data before it encrypts it. It then hurts confidentiality and availability together.
- **Controls trade off.** If you lock everything down too tightly, people can't do their work. That is an availability problem you caused yourself.
- **Integrity covers code too.** If someone changes a script, a dependency or a build step, every system built from it is affected.

## Thinking like an attacker

Defenders tend to look at the architecture diagram. Attackers don't follow your diagram. They work like this:

1. **Start with a goal.** They want to steal data, change something, or take you offline. Each goal matches one of the three CIA properties.
2. **Map the attack surface.** The attack surface is every point where someone can send input or connect, from the login page to a public storage bucket.
3. **Pick the easiest entry point.** An entry point is one place on the attack surface where they can get in. They choose the cheapest one. That is usually the weakest link, not the strongest wall.
4. **Chain steps into a path.** A phished password leads to an admin panel, and the admin panel leads to the data. Each step can look small on its own.

## Common ways systems are attacked

Most attacks use a short list of familiar routes:

- **Stolen or guessed credentials**, often through phishing or reused passwords. Phishing is a fake message that tricks someone into giving away a password.
- **Leaked secrets**: keys and tokens left in code, in logs or in chat.
- **Unpatched software** with known vulnerabilities. A vulnerability is a weakness that can be used to break one of the CIA properties.
- **Misconfiguration**: public storage, open ports, default passwords.
- **Injection**: untrusted input that is treated as code or as a command.
- **Supply chain attacks**: malicious code hidden inside a dependency or a tool you trust.
- **Insiders and honest mistakes**: someone with legitimate access who misuses it, or simply gets something wrong.

## Worked example: three paths into an online shop

Take a small online shop with a website, an admin panel, a customer database, a backup storage bucket and a checkout page. Start with one asset, the customer database, and ask three questions:

- Who would want it?
- How could they reach it?
- Which property would they break?

The attacker's view gives you paths, not just a list of parts:

| Path | Steps | Property broken | A control that helps |
|---|---|---|---|
| Phished admin | Phish the admin's password, log in to the admin panel, export the customer list | Confidentiality | Multi-factor sign-in, alerts on large exports |
| Public backup | Find a backup bucket that was left public and download the whole database. No password needed | Confidentiality | Private storage by default, encrypted backups |
| Checkout flood | Send a flood of traffic to the checkout page until the shop goes offline | Availability | Rate limiting, redundancy |

Once you can see the paths, you know where a control would help most. Start with the cheapest path that leads to the most damage.

## Try it

1. Pick a system you know well, such as a personal blog, a team app or a small shop.
2. List five assets, using the groups above.
3. For each asset, note which CIA property matters most.
4. For each asset, write the easiest way an attacker could break that property. Start from an entry point on the attack surface.
5. Write one control that would prevent it or detect it.
6. Mark the path that is cheapest for an attacker and most damaging for you. That is where to start.

## Common mistakes

- Treating security as confidentiality only, and forgetting tampering and outages.
- Guarding the front door (the website) while ignoring backups, laptops and the build system.
- Assuming attackers only use advanced techniques. Most take the easiest path available.
- Listing parts instead of following paths. Attacks are chains of small steps.
- Locking things down so tightly that people start working around the controls.

## Key terms

- **Asset**: anything of value to you, and so also to an attacker.
- **CIA triad**: confidentiality, integrity and availability.
- **Vulnerability**: a weakness that can be used to break a CIA property.
- **Attack surface**: every point where someone can send input or connect.
- **Entry point**: one place on the attack surface where an attacker gets in.
- **Attack path**: a chain of steps from an entry point to a goal.
