"""Helpers for admin CSV downloads."""

import re

_PHONE_LIKE = re.compile(r"\+?[0-9 ()-]+")


def csv_cell(value: object) -> str:
    """Neutralises spreadsheet formula injection: names and emails are
    user-supplied, and a cell starting with =, +, - or @ would run as a
    formula when the export is opened in Excel/Sheets."""
    text = "" if value is None else str(value)
    if _PHONE_LIKE.fullmatch(text):  # "+91 90000 00001" can't carry a formula
        return text
    return "'" + text if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text
