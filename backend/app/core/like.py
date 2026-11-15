"""Helpers for user-supplied LIKE/ILIKE search terms.

Without escaping, a search for ``100%`` or ``a_b`` treats ``%``/``_`` as
wildcards. Always pair the pattern with ``escape=LIKE_ESCAPE``::

    Model.col.ilike(contains_pattern(q), escape=LIKE_ESCAPE)
"""

LIKE_ESCAPE = "\\"


def escape_like(value: str) -> str:
    """Escape the LIKE metacharacters (backslash, ``%``, ``_``) in ``value``."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def contains_pattern(value: str) -> str:
    """``%value%`` with ``value`` escaped, for substring search."""
    return f"%{escape_like(value)}%"


def prefix_pattern(value: str) -> str:
    """``value%`` with ``value`` escaped, for prefix search."""
    return f"{escape_like(value)}%"
