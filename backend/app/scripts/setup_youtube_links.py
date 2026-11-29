"""Points the site at the YouTube channel (@dabeerai):

- Footer: the YouTube social icon links to the channel; social icons that
  still point at the '#' placeholder are removed (dead links). Add real ones
  back any time in Admin > Site Footer.
- Emails: adds a one-line 'subscribe on YouTube' invitation to the welcome
  and purchase/enrollment confirmation emails (only if not already there).
  The link goes through {{site_url}}/yt?from=email so clicks are counted.

Prints every change, so the log doubles as a backup. Safe to re-run.

Usage: docker compose exec backend python -m app.scripts.setup_youtube_links
"""

import asyncio

from sqlalchemy import select

from app.config import get_settings
from app.database import AsyncSessionLocal
from app.models.email import EmailTrigger
from app.models.site_content import FooterSettings

# Through the site's /yt redirect, so footer clicks are counted too.
CHANNEL = get_settings().frontend_base_url.rstrip("/") + "/yt?from=footer"
LINE = (
    '<p>Free weekly videos on Cloud, DevOps and AI: '
    '<a href="{{site_url}}/yt?from=email">subscribe on YouTube</a> so you never miss a new lesson.</p>'
)


async def main() -> None:
    async with AsyncSessionLocal() as db:
        footer = await db.scalar(select(FooterSettings).limit(1))
        if footer is not None:
            before = list(footer.social_links or [])
            print("BACKUP footer social_links:", before)
            links = [l for l in before if l.get("url") not in ("#", "", None) or l.get("platform") == "youtube"]
            links = [{**l, "url": CHANNEL} if l.get("platform") == "youtube" else l for l in links]
            if not any(l.get("platform") == "youtube" for l in links):
                links.append({"platform": "youtube", "url": CHANNEL})
            footer.social_links = links
            print("NOW    footer social_links:", links)

        for key in ("user_welcome", "purchase_confirmation"):
            trigger = await db.scalar(select(EmailTrigger).where(EmailTrigger.key == key))
            if trigger is None:
                print(f"SKIP   {key}: no such email")
                continue
            if "youtube" in trigger.body_html.lower():
                print(f"SAME   {key}: already mentions YouTube")
                continue
            body = trigger.body_html
            marker = "<p>See you inside,"
            trigger.body_html = body.replace(marker, LINE + marker, 1) if marker in body else body + LINE
            print(f"ADDED  {key}: YouTube line")
        await db.commit()
        print("Done")


if __name__ == "__main__":
    asyncio.run(main())
