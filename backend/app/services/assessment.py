import random

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Question, Quiz, QuizAttempt, QuizResponse, User, utcnow
from app.services.progress import maybe_complete_course, touch_enrolment


def learner_view(quiz: Quiz) -> dict:
    """Quiz as shown before submission: never contains is_correct or explanations."""
    questions = list(quiz.questions)
    if quiz.shuffle_questions:
        random.shuffle(questions)
    return {
        "id": quiz.id,
        "title": quiz.title,
        "description": quiz.description,
        "is_final": quiz.is_final,
        "pass_percent": quiz.pass_percent,
        "allow_retries": quiz.allow_retries,
        "max_attempts": quiz.max_attempts,
        "total_points": sum(q.points for q in quiz.questions),
        "questions": [
            {
                "id": q.id, "text": q.text, "scenario": q.scenario, "qtype": q.qtype, "points": q.points,
                "options": [{"id": o.id, "text": o.text} for o in q.options],
            }
            for q in questions
        ],
    }


def grade(questions: list[Question], answers: dict[str, list[str]]) -> list[dict]:
    """Pure grading. Raises ValueError for malformed answers (unknown ids, too many selections)."""
    by_id = {q.id: q for q in questions}
    unknown = set(answers) - set(by_id)
    if unknown:
        raise ValueError("The submission refers to questions that are not in this quiz.")
    results = []
    for q in questions:
        selected = list(dict.fromkeys(answers.get(q.id, [])))
        valid = {o.id for o in q.options}
        if not set(selected) <= valid:
            raise ValueError("The submission contains an answer option that does not belong to its question.")
        if q.qtype != "multiple" and len(selected) > 1:
            raise ValueError("Only one answer can be selected for this question.")
        correct = {o.id for o in q.options if o.is_correct}
        ok = set(selected) == correct  # multiple-answer questions are all-or-nothing
        results.append({"question": q, "selected": selected, "correct_ids": sorted(correct), "is_correct": ok, "points": q.points if ok else 0})
    return results


def attempt_count(db: Session, quiz_id: str, user_id: str) -> int:
    return db.scalar(select(func.count()).select_from(QuizAttempt).where(QuizAttempt.quiz_id == quiz_id, QuizAttempt.user_id == user_id)) or 0


def submit_attempt(db: Session, user: User, quiz: Quiz, answers: dict[str, list[str]]) -> QuizAttempt:
    used = attempt_count(db, quiz.id, user.id)
    if used and not quiz.allow_retries:
        raise HTTPException(409, "Retries are not allowed for this assessment.")
    if quiz.max_attempts and used >= quiz.max_attempts:
        raise HTTPException(409, f"You have used all {quiz.max_attempts} attempts.")
    try:
        graded = grade(list(quiz.questions), answers)
    except ValueError as e:
        raise HTTPException(422, str(e))
    score, max_score = sum(g["points"] for g in graded), sum(q.points for q in quiz.questions)
    attempt = QuizAttempt(
        quiz_id=quiz.id, user_id=user.id, attempt_no=used + 1, score=score, max_score=max_score,
        percent=round(100 * score / max_score, 1) if max_score else 0.0,
        passed=bool(max_score) and score * 100 >= quiz.pass_percent * max_score,
        quiz_version=quiz.version, submitted_at=utcnow(),
    )
    attempt.responses = [
        QuizResponse(question_id=g["question"].id, selected_option_ids=g["selected"], is_correct=g["is_correct"], awarded_points=g["points"])
        for g in graded
    ]
    db.add(attempt)
    course = quiz.course
    touch_enrolment(db, user, course)
    try:
        db.flush()
        if attempt.passed and quiz.is_final:
            maybe_complete_course(db, user, course)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Another submission was recorded at the same time. Please try again.")
    return attempt


def review(attempt: QuizAttempt) -> dict:
    """Post-submission view with correct answers and explanations."""
    quiz = attempt.quiz
    resp = {r.question_id: r for r in attempt.responses}
    return {
        "id": attempt.id, "quiz_id": quiz.id, "quiz_title": quiz.title, "is_final": quiz.is_final, "attempt_no": attempt.attempt_no,
        "score": attempt.score, "max_score": attempt.max_score, "percent": attempt.percent, "passed": attempt.passed,
        "pass_percent": quiz.pass_percent, "submitted_at": attempt.submitted_at, "quiz_version": attempt.quiz_version,
        "questions": [
            {
                "id": q.id, "text": q.text, "scenario": q.scenario, "qtype": q.qtype, "points": q.points, "explanation": q.explanation,
                "is_correct": resp[q.id].is_correct if q.id in resp else False,
                "awarded_points": resp[q.id].awarded_points if q.id in resp else 0,
                "selected_option_ids": resp[q.id].selected_option_ids if q.id in resp else [],
                "options": [{"id": o.id, "text": o.text, "is_correct": o.is_correct} for o in q.options],
            }
            for q in quiz.questions
        ],
    }


def attempt_summary(a: QuizAttempt) -> dict:
    return {
        "id": a.id, "attempt_no": a.attempt_no, "score": a.score, "max_score": a.max_score,
        "percent": a.percent, "passed": a.passed, "submitted_at": a.submitted_at,
    }
