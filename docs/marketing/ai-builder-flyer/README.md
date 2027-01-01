# AI Builder · WhatsApp Status flyer (MV-05)

`ai-builder-flyer.png` (1080×1920), made 1 Jan 2027 for the owner to post as a WhatsApp Status. **Claude has not posted it.**
Second design: the owner rejected the first (a minimal ad). Course flyers need the course name in big type, a strong
main visual, what you learn, tool logos, the price and an Enroll call.

The bottom 350 px stay empty because WhatsApp puts the caption there, and the link is only in the caption.

## Caption

> Build real AI products, not just demos 👇
> https://webmagicinformatica.com/courses/ai-builder

## Claims (checked on the live course page and catalog API, 1 Jan 2027)

₹99 one-time fee, lifetime access, 60 video lessons, 22 labs, certificate, and the topics and tools shown.
Re-check the price and counts before re-posting. No "free" wording, per the 23 Dec decision.

## Re-render

Edit `flyer.html`, then `node render.js` (needs Playwright). `robot.html` is the three.js source of the robot layers
(`robot-body.png`, and `robot-fingers.png` with `#f`); it needs `npm i three` beside it. Logos: `docs/design/course-images/icons/`.
Font: Archivo (licence in `archivo-LICENSE.txt`).
