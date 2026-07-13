"""Validation, answer-stripping, and grading for QuizQuestion.data.

QuizQuestion.data is a JSON blob whose shape depends on `type` (see the
QuizQuestion model docstring). These three functions are the single place
that understands that shape, so the route handlers never touch the raw dict
directly -- keeps the "never leak the answer key before submission" rule
enforced in one spot rather than duplicated across routes.
"""
from fastapi import HTTPException, status

from app.models.course import QuizQuestionType

# Fixed, global quiz-taking rules (not per-quiz configurable): every question
# is worth 1 point and gets 60 seconds on the clock (enforced client-side --
# the server only needs the pass bar), and a student needs 80% correct to pass.
QUESTION_TIME_LIMIT_SECONDS = 60
POINTS_PER_QUESTION = 1
PASS_THRESHOLD = 0.8


def validate_question_data(question_type: QuizQuestionType, data: dict) -> dict:
    """Checks shape and returns a cleaned dict ready to store. Raises 400 on
    anything malformed rather than silently storing a broken question."""
    if question_type in (QuizQuestionType.MCQ, QuizQuestionType.FILL_BLANK):
        options = data.get("options")
        correct_index = data.get("correct_index")
        if not isinstance(options, list) or len(options) < 2 or not all(
            isinstance(o, str) and o.strip() for o in options
        ):
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "options must be a list of at least 2 non-empty choices"
            )
        if not isinstance(correct_index, int) or not (0 <= correct_index < len(options)):
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "correct_index must be a valid index into options"
            )
        return {"options": options, "correct_index": correct_index}

    if question_type == QuizQuestionType.TRUE_FALSE:
        correct = data.get("correct")
        if not isinstance(correct, bool):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "correct must be true or false")
        return {"correct": correct}

    if question_type == QuizQuestionType.MATCH:
        pairs = data.get("pairs")
        if not isinstance(pairs, list) or len(pairs) < 2:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "pairs must be a list of at least 2 {left, right} items"
            )
        cleaned = []
        for pair in pairs:
            if (
                not isinstance(pair, dict)
                or not str(pair.get("left", "")).strip()
                or not str(pair.get("right", "")).strip()
            ):
                raise HTTPException(status.HTTP_400_BAD_REQUEST, "each pair needs a left and a right")
            cleaned.append({"left": str(pair["left"]), "right": str(pair["right"])})
        return {"pairs": cleaned}

    raise HTTPException(status.HTTP_400_BAD_REQUEST, "Unknown question type")


def strip_answer_key(question_type: QuizQuestionType, data: dict) -> dict:
    """The version of `data` safe to send to a student before they submit --
    never includes the correct answer."""
    if question_type in (QuizQuestionType.MCQ, QuizQuestionType.FILL_BLANK):
        return {"options": data["options"]}
    if question_type == QuizQuestionType.TRUE_FALSE:
        return {}
    if question_type == QuizQuestionType.MATCH:
        return {
            "lefts": [pair["left"] for pair in data["pairs"]],
            "rights": [pair["right"] for pair in data["pairs"]],
        }
    return {}


def grade_answer(question_type: QuizQuestionType, data: dict, answer: object) -> bool:
    """Server-side grading -- the client only ever sends its chosen answer,
    never a claimed correctness, so this is the sole source of truth."""
    if question_type in (QuizQuestionType.MCQ, QuizQuestionType.FILL_BLANK):
        return isinstance(answer, int) and answer == data["correct_index"]
    if question_type == QuizQuestionType.TRUE_FALSE:
        return isinstance(answer, bool) and answer == data["correct"]
    if question_type == QuizQuestionType.MATCH:
        correct_map = {pair["left"]: pair["right"] for pair in data["pairs"]}
        return (
            isinstance(answer, dict)
            and len(answer) == len(correct_map)
            and all(answer.get(left) == right for left, right in correct_map.items())
        )
    return False


def correct_answer_summary(question_type: QuizQuestionType, data: dict) -> object:
    """Revealed to the student only after grading, for review."""
    if question_type in (QuizQuestionType.MCQ, QuizQuestionType.FILL_BLANK):
        return data["correct_index"]
    if question_type == QuizQuestionType.TRUE_FALSE:
        return data["correct"]
    if question_type == QuizQuestionType.MATCH:
        return {pair["left"]: pair["right"] for pair in data["pairs"]}
    return None
