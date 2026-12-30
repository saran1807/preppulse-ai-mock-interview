"""Dashboard analytics aggregated directly from SQL interview tables."""

from collections import defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, selectinload

from app.auth import get_current_user
from app.database import get_db
from app.models import InterviewSession, User
from app.schemas import CategoryMetric, DashboardAnalytics, SessionSummaryOut, TrendPoint
from app.services.ai_engine import compute_readiness_verdict

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


def _compute_streak_days(sessions: list[InterviewSession]) -> int:
    active_dates = sorted(
        {
            s.started_at.date()
            for s in sessions
            if s.started_at is not None
        },
        reverse=True,
    )
    if not active_dates:
        return 0
    today = datetime.now(timezone.utc).date()
    if active_dates[0] < today - timedelta(days=1):
        return 0
    streak = 1
    for i in range(1, len(active_dates)):
        if (active_dates[i - 1] - active_dates[i]).days == 1:
            streak += 1
        else:
            break
    return streak


@router.get("/dashboard", response_model=DashboardAnalytics)
def get_dashboard_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(InterviewSession)
        .options(selectinload(InterviewSession.answers))
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.started_at.asc())
        .all()
    )

    completed = [s for s in sessions if s.status == "completed" and s.overall_score is not None]
    in_progress = [s for s in sessions if s.status != "completed"]

    total_answered = sum(
        1 for s in sessions for a in s.answers if a.answered_at is not None and not a.is_skipped
    )

    if completed:
        scores = [s.overall_score or 0.0 for s in completed]
        avg_score = round(sum(scores) / len(scores), 1)
        best_score = round(max(scores), 1)
        dim_avgs = {
            "Technical": round(sum(s.technical_score or 0.0 for s in completed) / len(completed), 1),
            "Clarity": round(sum(s.clarity_score or 0.0 for s in completed) / len(completed), 1),
            "Depth": round(sum(s.depth_score or 0.0 for s in completed) / len(completed), 1),
            "Relevance": round(sum(s.relevance_score or 0.0 for s in completed) / len(completed), 1),
        }
    else:
        avg_score = 0.0
        best_score = 0.0
        dim_avgs = {"Technical": 0.0, "Clarity": 0.0, "Depth": 0.0, "Relevance": 0.0}

    score_trend = [
        TrendPoint(
            session_id=s.id,
            label=f"#{idx}",
            date=s.started_at.strftime("%b %d"),
            score=round(s.overall_score or 0.0, 1),
            role=s.role,
        )
        for idx, s in enumerate(completed[-10:], start=1)
    ]

    cat_map: dict[str, list[float]] = defaultdict(list)
    strengths_pool: list[str] = []
    areas_pool: list[str] = []
    for s in sessions:
        strengths_pool.extend(s.top_strengths or [])
        areas_pool.extend(s.improvement_areas or [])
        for a in s.answers:
            if a.score is not None and not a.is_skipped:
                cat_map[a.category].append(a.score)

    skill_breakdown = [
        CategoryMetric(
            category=cat,
            average_score=round(sum(vals) / len(vals), 1),
            count=len(vals),
        )
        for cat, vals in sorted(cat_map.items())
    ]

    recent = [
        SessionSummaryOut(
            id=s.id,
            title=s.title,
            role=s.role,
            difficulty=s.difficulty,
            interview_type=s.interview_type,
            question_count=s.question_count,
            answered_count=sum(1 for a in s.answers if a.answered_at is not None),
            status=s.status,
            overall_score=s.overall_score,
            readiness_verdict=s.readiness_verdict,
            ai_provider_used=s.ai_provider_used,
            started_at=s.started_at,
            completed_at=s.completed_at,
        )
        for s in sorted(sessions, key=lambda x: x.started_at, reverse=True)[:5]
    ]

    return DashboardAnalytics(
        total_sessions=len(sessions),
        completed_sessions=len(completed),
        in_progress_sessions=len(in_progress),
        total_questions_answered=total_answered,
        average_score=avg_score,
        best_score=best_score,
        current_streak_days=_compute_streak_days(sessions),
        readiness_level=compute_readiness_verdict(avg_score) if completed else "Getting Started",
        score_trend=score_trend,
        skill_breakdown=skill_breakdown,
        dimension_averages=dim_avgs,
        recent_sessions=recent,
        top_strengths=list(dict.fromkeys(strengths_pool))[:3],
        focus_areas=list(dict.fromkeys(areas_pool))[:3],
    )
