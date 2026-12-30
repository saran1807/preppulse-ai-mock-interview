"""Question bank browsing, filtering, and bookmark endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import BookmarkedQuestion, QuestionBank, User
from app.schemas import QuestionOut

router = APIRouter(prefix="/api/questions", tags=["Question Bank"])


@router.get("", response_model=list[QuestionOut])
def list_questions(
    role: str | None = Query(default=None),
    category: str | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    search: str | None = Query(default=None),
    bookmarked_only: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(QuestionBank)
    if role and role != "All":
        query = query.filter(QuestionBank.role == role)
    if category and category != "All":
        query = query.filter(QuestionBank.category == category)
    if difficulty and difficulty != "All":
        query = query.filter(QuestionBank.difficulty == difficulty)
    if search and search.strip():
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                QuestionBank.question_text.ilike(like),
                QuestionBank.topic.ilike(like),
                QuestionBank.role.ilike(like),
            )
        )

    bookmarked_ids = {
        b.question_id
        for b in db.query(BookmarkedQuestion)
        .filter(BookmarkedQuestion.user_id == current_user.id)
        .all()
    }

    if bookmarked_only:
        if not bookmarked_ids:
            return []
        query = query.filter(QuestionBank.id.in_(bookmarked_ids))

    rows = query.order_by(QuestionBank.role, QuestionBank.difficulty, QuestionBank.id).all()
    results = []
    for row in rows:
        item = QuestionOut.model_validate(row)
        item.is_bookmarked = row.id in bookmarked_ids
        results.append(item)
    return results


@router.get("/meta/filters")
def get_filter_options(db: Session = Depends(get_db)):
    roles = sorted({r[0] for r in db.query(QuestionBank.role).distinct().all()})
    categories = sorted({c[0] for c in db.query(QuestionBank.category).distinct().all()})
    difficulties = ["Junior", "Mid-Level", "Senior"]
    return {"roles": roles, "categories": categories, "difficulties": difficulties}


@router.post("/{question_id}/bookmark")
def toggle_bookmark(
    question_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    question = db.get(QuestionBank, question_id)
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")

    existing = (
        db.query(BookmarkedQuestion)
        .filter(
            BookmarkedQuestion.user_id == current_user.id,
            BookmarkedQuestion.question_id == question_id,
        )
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"question_id": question_id, "is_bookmarked": False}

    db.add(BookmarkedQuestion(user_id=current_user.id, question_id=question_id))
    db.commit()
    return {"question_id": question_id, "is_bookmarked": True}
