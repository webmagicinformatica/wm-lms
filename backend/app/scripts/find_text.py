"""Reports where a word or phrase appears in stored site content (every text
column of every table), without changing anything. Matches are
case-insensitive. Prints table.column, the row id and a short snippet.

Usage: docker compose exec backend python -m app.scripts.find_text "some phrase"
"""

import asyncio
import sys

from sqlalchemy import Enum, String, Text, select

from app.database import AsyncSessionLocal, Base
import app.models  # noqa: F401  (registers every table)

SKIP_TABLES = {"error_logs", "email_logs", "users", "site_visits", "password_reset_tokens"}


async def main() -> None:
    needle = " ".join(sys.argv[1:]).strip()
    if len(needle) < 3:
        print("give a word or phrase of at least 3 characters")
        return
    total = 0
    async with AsyncSessionLocal() as db:
        for table in Base.metadata.sorted_tables:
            if table.name in SKIP_TABLES:
                continue
            cols = [c for c in table.columns if isinstance(c.type, (String, Text)) and not isinstance(c.type, Enum)]
            pk = list(table.primary_key.columns)
            if not cols or not pk:
                continue
            for col in cols:
                rows = (
                    await db.execute(
                        select(pk[0], col).where(col.ilike(f"%{needle}%")).limit(50)
                    )
                ).all()
                for rid, value in rows:
                    i = str(value).lower().find(needle.lower())
                    snippet = str(value)[max(0, i - 60): i + len(needle) + 60].replace("\n", " ")
                    print(f"{table.name}.{col.name}  id={rid}  …{snippet}…")
                    total += 1
    print(f"{total} match(es) for {needle!r}")


if __name__ == "__main__":
    asyncio.run(main())
