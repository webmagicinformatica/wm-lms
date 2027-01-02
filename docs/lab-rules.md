# Rules for every lab and lab video

**Owner, 2 Jan 2027: these apply to every lab, in every course, from now on.** They come from the Docker lab 1 sample
the owner approved ("this is much better than what you created previously"), after rejecting 17 videos that replayed
commands in a drawn terminal and "feel like these students already know everything".

They replace the generated-video approach of 30 Dec (Y-55) for new lab videos. Still in force from it: one course at a
time, the owner names the course and when, English first. Videos already live stay until they are replaced.

## 1. Teach a complete beginner

- Assume the learner has never used the tool. Start with the problem it solves, in plain words, before any command.
- Explain each new word the first time, with an everyday comparison where it helps (image = recipe, container = meal).
- Show what they will have at the end: a simple picture of the parts and how a request travels through them.
- For each part: what it is, why it is needed, and what breaks without it. In builds with several parts, also say
  which alternative was not chosen and why.
- **Explain a command before running it**, part by part. Long commands get their own slide, one part at a time.
- **Read the output together:** what appeared, what it means, how you know it worked. Explain anything on screen that
  looks like an error, even a harmless one.
- Short sentences, spoken English, no unexplained jargon. Never "simply" or "just" for something new.

## 2. Use a real machine

- Every step is done for real, end to end, on a real machine, and the screen is recorded. No drawn terminals, no
  typed-in output, no made-up screens.
- Start from the state the learner starts from (for a first lab: nothing installed), and show the installation.
- **Say where it runs:** name the machine used (for example, a Linux machine on Azure), then say what else works: any
  other cloud provider, or your own laptop (with Docker Desktop for container labs). The guide gives the same choices
  and says what differs.
- Anything with a web page is **opened in a real browser**. Say how to open it on a cloud machine with no desktop:
  allow the port for your own IP address only, and close it afterwards.
- If a step needs an account or access we don't have, ask the owner. Never fake it or quietly replace it with a drawing.

## 3. Let them see cause and effect

- Change something and show the result change (edit the page, refresh the browser).
- **Make one common mistake on purpose:** show the error, read it, fix it.
- Show the evidence: logs, status, stored data.
- End with clean-up, a short recap, and one small exercise to try alone, with how to know it worked.

## 4. Video and guide match

- Same commands, same order, same names, same versions. If one changes, the other changes with it.
- The guide keeps its usual parts: goal, where and cost, before you start, numbered steps with expected output, check
  your work, clean-up, troubleshooting.
- The video doesn't name a course (owner, 22 Dec): say "this lab" and "the next lab".
- No names, emails, keys, subscription ids or public IP addresses on screen.

## 5. Check before it goes live

- The whole lab runs from a clean machine with no errors, in the same take that is published.
- **Voice and picture match:** compare a frame near the end of at least 20 spoken lines, spread over the video, with
  what is being said. (The first sample had the voice 5 seconds early; only this check found it.)
- Text is readable at phone size: zoom in on the lines being explained, and don't let wide tables wrap.
- Sound has no long gaps, captions are right, no pop-ups or leftover windows.
- Report what was not checked. Replace the live video only after the checks pass.
- For a new kind of lab (a new tool, a cloud console), show the owner one finished sample before making the rest.

## How it is made

`src/desktop/` in `wm-course-renderer`: a lab file holds the narration and the actions; `record.py` types, clicks and
opens the browser on the recording machine's desktop while the voice plays, then cuts long waits, adds zooms, voice
and captions. Lab 1 (`lab_01_1.py`) is the example to copy. The Docker labs' machine is `docker-lab` in the resource
group `rg-docker-labs`; it is switched off when nobody is recording and deleted after the course's last lab.
