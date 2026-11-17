"""Checks the written review that must come with every lesson rating.

A rating needs a few real words -- not a blank box, "good", "asdf asdf" or
a pasted link -- so a stray star tap can't move a course's rating and every
rating says *why*. The checks are deliberately simple and explainable (the
student sees what to fix); the frontend mirrors the length/word rules.
"""

import re

MIN_CHARS = 15
MAX_CHARS = 1000
MIN_WORDS = 3

# Letters plus Indic vowel signs (which aren't "word" characters to re).
_STRIP = re.compile(r"[^\w\u0900-\u0DFF'’]+")
_HAS_LETTER = re.compile(r"[^\W\d_]")
_URL = re.compile(r"https?://|www\.|\.(com|in|net|org|io)\b", re.IGNORECASE)
_LATIN = re.compile(r"^[a-z'’]+$")
_VOWEL = re.compile(r"[aeiouy]")
_CONSONANT_RUN = re.compile(r"[bcdfghjklmnpqrstvwxz]{6,}")
_SAME_LETTER = re.compile(r"(.)\1{3,}")
_MASH = (
    "qwert", "werty", "asdf", "sdfg", "dfgh", "fghj", "ghjk", "hjkl", "zxcv", "xcvb",
    "cvbn", "vbnm", "lorem", "ipsum",
)
_FILLER = {"test", "testing", "abc", "xyz", "na", "nil", "none", "nothing", "ok", "okay", "hmm", "blah"}


def _looks_real(word: str) -> bool:
    w = word.lower()
    if not _LATIN.match(w):
        # Hindi, Marathi, ... in their own scripts: accept as words.
        return len(w) >= 2
    if w in ("a", "i"):
        return True
    if len(w) < 2 or not _VOWEL.search(w):
        return False
    if _SAME_LETTER.search(w) or _CONSONANT_RUN.search(w):
        return False
    return not any(m in w for m in _MASH)


def review_problem(text: str | None) -> str | None:
    """Returns a short, student-facing reason the review isn't accepted, or
    None when it's fine."""
    review = " ".join((text or "").split())
    if not review:
        return "Please write a short review (a few words) with your rating."
    if len(review) > MAX_CHARS:
        return f"Please keep your review under {MAX_CHARS} characters."
    if _URL.search(review):
        return "Please don't include links in your review."

    words = [w for w in (_STRIP.sub("", t).strip("'’_") for t in review.split()) if _HAS_LETTER.search(w)]
    if len(review) < MIN_CHARS or len(words) < MIN_WORDS:
        return "Please write a little more: at least a few words about what you liked or what was unclear."

    lowered = [w.lower() for w in words]
    real = [w for w in lowered if _looks_real(w) and w not in _FILLER]
    if len(set(real)) < MIN_WORDS or len(real) < 0.6 * len(words):
        return "That doesn't look like a review. Please describe in a few words what you thought of this lesson."
    return None
