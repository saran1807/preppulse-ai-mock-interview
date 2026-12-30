"""Interview session lifecycle: create, answer, evaluate, complete, list, delete."""

import random
from collections import defaultdict
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, selectinload

from app.auth import get_current_user
from app.config import get_settings
from app.database import get_db
from app.models import InterviewAnswer, InterviewSession, QuestionBank, User
from app.schemas import (
    AnswerOut,
    AnswerSubmit,
    SessionCreate,
    SessionDetailOut,
    SessionSummaryOut,
)
from app.services.ai_engine import (
    build_session_summary,
    compute_readiness_verdict,
    evaluate_answer,
)
from app.services.resume_parser import extract_skills

router = APIRouter(prefix="/api/interviews", tags=["Interviews"])
settings = get_settings()


def _select_questions(
    db: Session,
    role: str,
    difficulty: str,
    interview_type: str,
    count: int,
    extracted_skills: list[str],
    specific_question_id: int | None = None,
) -> list[QuestionBank]:
    if specific_question_id:
        single = db.get(QuestionBank, specific_question_id)
        if not single:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")
        return [single]

    all_questions = db.query(QuestionBank).all()
    if not all_questions:
        return []

    skills_lower = {s.lower() for s in extracted_skills}

    def score_candidate(q: QuestionBank) -> tuple[float, float]:
        pts = 0.0
        # Role match
        if q.role.lower() == role.lower():
            pts += 5.0
        elif role.lower() in q.role.lower() or any(w in q.role.lower() for w in role.lower().split() if len(w) > 3):
            pts += 2.5
        elif role == "Full-Stack Engineer" and q.role in {"Frontend React Developer", "Backend FastAPI Developer"}:
            pts += 3.0

        # Interview type match
        if interview_type == "Mixed":
            pts += 1.5
        elif q.category.lower() == interview_type.lower():
            pts += 4.0

        # Difficulty match
        if q.difficulty.lower() == difficulty.lower():
            pts += 2.5
        else:
            pts += 0.5

        # Resume / JD skill relevance
        haystack = f"{q.topic} {q.question_text} {' '.join(q.expected_keywords)}".lower()
        skill_hits = sum(1 for s in skills_lower if s in haystack)
        pts += min(4.0, skill_hits * 1.2)

        return (pts, random.random())

    ranked = sorted(all_questions, key=score_candidate, reverse=True)

    # Ensure variety for Mixed interviews
    if interview_type == "Mixed" and count >= 3:
        picked: list[QuestionBank] = []
        used_ids: set[int] = set()
        for desired_cat in ("Technical", "Behavioral", "System Design"):
            for q in ranked:
                if q.id not in used_ids and q.category == desired_cat:
                    picked.append(q)
                    used_ids.add(q.id)
                    break
        for q in ranked:
            if len(picked) >= count:
                break
            if q.id not in used_ids:
                picked.append(q)
                used_ids.add(q.id)
        return picked[:count]

    return ranked[:count]


def _serialize_summary(sess: InterviewSession) -> SessionSummaryOut:
    answered_count = sum(1 for a in sess.answers if a.answered_at is not None)
    return SessionSummaryOut(
        id=sess.id,
        title=sess.title,
        role=sess.role,
        difficulty=sess.difficulty,
        interview_type=sess.interview_type,
        question_count=sess.question_count,
        answered_count=answered_count,
        status=sess.status,
        overall_score=sess.overall_score,
        readiness_verdict=sess.readiness_verdict,
        ai_provider_used=sess.ai_provider_used,
        started_at=sess.started_at,
        completed_at=sess.completed_at,
    )


def _finalize_session(sess: InterviewSession) -> None:
    scored = [a for a in sess.answers if a.score is not None]
    if not scored:
        sess.overall_score = 0.0
        sess.technical_score = 0.0
        sess.clarity_score = 0.0
        sess.depth_score = 0.0
        sess.relevance_score = 0.0
    else:
        n = len(scored)
        sess.overall_score = round(sum(a.score or 0 for a in scored) / n, 1)
        sess.technical_score = round(sum(a.technical_score or 0 for a in scored) / n, 1)
        sess.clarity_score = round(sum(a.clarity_score or 0 for a in scored) / n, 1)
        sess.depth_score = round(sum(a.depth_score or 0 for a in scored) / n, 1)
        sess.relevance_score = round(sum(a.relevance_score or 0 for a in scored) / n, 1)

    verdict = compute_readiness_verdict(sess.overall_score or 0.0)
    cat_scores: dict[str, list[float]] = defaultdict(list)
    all_strengths: list[str] = []
    all_missing: list[str] = []
    for a in scored:
        cat_scores[a.category].append(a.score or 0.0)
        all_strengths.extend(a.strengths or [])
        all_missing.extend(a.missing_points or [])

    summary, top_strengths, improvement_areas = build_session_summary(
        sess.role, sess.overall_score or 0.0, verdict, dict(cat_scores), all_strengths, all_missing
    )
    sess.readiness_verdict = verdict
    sess.summary_feedback = summary
    sess.top_strengths = top_strengths
    sess.improvement_areas = improvement_areas
    sess.status = "completed"
    sess.completed_at = datetime.now(timezone.utc)


@router.post("", response_model=SessionDetailOut, status_code=status.HTTP_201_CREATED)
def create_session(
    payload: SessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    combined_context = f"{payload.resume_text}\n{payload.job_description}"
    skills = extract_skills(combined_context)

    selected = _select_questions(
        db=db,
        role=payload.role,
        difficulty=payload.difficulty,
        interview_type=payload.interview_type,
        count=payload.question_count,
        extracted_skills=skills,
        specific_question_id=payload.specific_question_id,
    )
    if not selected:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No questions available in the question bank.",
        )

    title = payload.title.strip() if payload.title and payload.title.strip() else (
        f"Practice: {selected[0].topic}"
        if payload.specific_question_id
        else f"{payload.role} · {payload.interview_type} Mock"
    )

    sess = InterviewSession(
        user_id=current_user.id,
        title=title,
        role=payload.role,
        difficulty=payload.difficulty,
        interview_type=payload.interview_type,
        question_count=len(selected),
        time_per_question_sec=payload.time_per_question_sec,
        job_description=payload.job_description.strip(),
        resume_text=payload.resume_text.strip()[:12000],
        extracted_skills=skills,
        ai_provider_used=settings.active_ai_provider,
        status="in_progress",
    )
    db.add(sess)
    db.flush()

    for idx, q in enumerate(selected, start=1):
        db.add(
            InterviewAnswer(
                session_id=sess.id,
                question_bank_id=q.id,
                question_order=idx,
                category=q.category,
                topic=q.topic,
                difficulty=q.difficulty,
                question_text=q.question_text,
                hints=q.hints or [],
                expected_keywords=q.expected_keywords or [],
                sample_answer=q.sample_answer,
                follow_up_question=q.follow_up_question or "",
            )
        )

    db.commit()
    sess = (
        db.query(InterviewSession)
        .options(selectinload(InterviewSession.answers))
        .filter(InterviewSession.id == sess.id)
        .one()
    )
    return SessionDetailOut.model_validate(sess)


@router.get("", response_model=list[SessionSummaryOut])
def list_sessions(
    status_filter: str | None = Query(default=None, alias="status"),
    role: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = (
        db.query(InterviewSession)
        .options(selectinload(InterviewSession.answers))
        .filter(InterviewSession.user_id == current_user.id)
    )
    if status_filter and status_filter != "all":
        query = query.filter(InterviewSession.status == status_filter)
    if role and role != "All":
        query = query.filter(InterviewSession.role == role)
    sessions = query.order_by(InterviewSession.started_at.desc()).all()
    return [_serialize_summary(s) for s in sessions]


@router.get("/{session_id}", response_model=SessionDetailOut)
def get_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sess = (
        db.query(InterviewSession)
        .options(selectinload(InterviewSession.answers))
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview session not found.")
    return SessionDetailOut.model_validate(sess)


@router.post("/{session_id}/answers/{answer_id}", response_model=AnswerOut)
async def submit_answer(
    session_id: int,
    answer_id: int,
    payload: AnswerSubmit,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sess = (
        db.query(InterviewSession)
        .options(selectinload(InterviewSession.answers))
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview session not found.")

    answer = next((a for a in sess.answers if a.id == answer_id), None)
    if not answer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found in session.")

    evaluation, provider_used = await evaluate_answer(
        question_text=answer.question_text,
        category=answer.category,
        difficulty=answer.difficulty,
        expected_keywords=answer.expected_keywords or [],
        user_answer=payload.user_answer,
        code_snippet=payload.code_snippet,
        is_skipped=payload.is_skipped,
    )

    answer.user_answer = payload.user_answer.strip()
    answer.code_snippet = payload.code_snippet
    answer.time_spent_sec = payload.time_spent_sec
    answer.is_skipped = payload.is_skipped
    answer.answered_at = datetime.now(timezone.utc)
    answer.score = evaluation["score"]
    answer.technical_score = evaluation["technical_score"]
    answer.clarity_score = evaluation["clarity_score"]
    answer.depth_score = evaluation["depth_score"]
    answer.relevance_score = evaluation["relevance_score"]
    answer.ai_feedback = evaluation["ai_feedback"]
    answer.strengths = evaluation["strengths"]
    answer.missing_points = evaluation["missing_points"]
    answer.matched_keywords = evaluation["matched_keywords"]
    answer.star_analysis = evaluation["star_analysis"]
    answer.filler_word_count = evaluation["filler_word_count"]
    sess.ai_provider_used = provider_used

    db.commit()
    db.refresh(answer)
    return AnswerOut.model_validate(answer)


@router.post("/{session_id}/complete", response_model=SessionDetailOut)
def complete_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sess = (
        db.query(InterviewSession)
        .options(selectinload(InterviewSession.answers))
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview session not found.")

    _finalize_session(sess)
    db.commit()
    db.refresh(sess)
    return SessionDetailOut.model_validate(sess)


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sess = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview session not found.")
    db.delete(sess)
    db.commit()
    return None
