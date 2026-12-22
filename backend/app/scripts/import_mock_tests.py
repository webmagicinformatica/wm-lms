"""Loads mock-test packs from app/scripts/data/mock_tests/*.json (format:
docs/mock-tests.md) into the Certification each file names.

- Every file is validated first; if any question is invalid, nothing is
  written and the problems are listed.
- A pack is created on first import, published (mock tests are part of
  Premium; the stored price only applies while Premium is switched off).
  A missing certification is created from the file's optional
  "certification" object; an existing one is never changed, except that
  "certification_fill_empty": true fills its empty fields. Re-imports
  update the exam settings and replace the questions of each exam with the
  same title. Price and the published switch are never overwritten.

Usage: docker compose exec backend python -m app.scripts.import_mock_tests
"""

import asyncio
import json
import pathlib
import sys

from app.database import AsyncSessionLocal
from app.services.mock_import import import_pack, validate

DATA = pathlib.Path(__file__).parent / "data" / "mock_tests"


async def main() -> None:
    folder = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DATA
    files = sorted(folder.glob("*.json"))
    if not files:
        print("No mock-test files in", folder)
        return
    packs = [(f.name, json.loads(f.read_text())) for f in files]
    problems = [err for name, pack in packs for err in validate(name, pack)]
    if problems:
        print(f"{len(problems)} problem(s); nothing imported:")
        for p in problems:
            print(" -", p)
        sys.exit(1)

    async with AsyncSessionLocal() as db:
        for name, data in packs:
            for line in await import_pack(db, name, data):
                print(line)
            await db.commit()
        print("Done")


if __name__ == "__main__":
    asyncio.run(main())
