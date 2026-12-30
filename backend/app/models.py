"""Relational SQL models for the AI Mock Interview platform."""

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    target_role: Mapped[str] = mapped_column(String(120), default="Full-Stack Engineer")
    experience_level: Mapped[str] = mapped_column(String(40), default="Mid-Level")
    voice_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    sessions: Mapped[list["InterviewSession"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    bookmarks: Mapped[list["BookmarkedQuestion"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class QuestionBank(Base):
    __tablename__ = "question_bank"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    role: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(60), index=True, nullable=False)  # Technical, Behavioral, System Design
    difficulty: Mapped[str] = mapped_column(String(40), index=True, nullable=False)  # Junior, Mid-Level, Senior
    topic: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    hints: Mapped[list] = mapped_column(JSON, default=list)
    expected_keywords: Mapped[list] = mapped_column(JSON, default=list)
    sample_answer: Mapped[str] = mapped_column(Text, nullable=False)
    follow_up_question: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    bookmarks: Mapped[list["BookmarkedQuestion"]] = relationship(
        back_populates="question", cascade="all, delete-orphan"
    )


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    role: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    difficulty: Mapped[str] = mapped_column(String(40), nullable=False)
    interview_type: Mapped[str] = mapped_column(String(50), nullable=False)  # Technical, Behavioral, System Design, Mixed
    question_count: Mapped[int] = mapped_column(Integer, default=5)
    time_per_question_sec: Mapped[int] = mapped_column(Integer, default=180)
    job_description: Mapped[str] = mapped_column(Text, default="")
    resume_text: Mapped[str] = mapped_column(Text, default="")
    extracted_skills: Mapped[list] = mapped_column(JSON, default=list)
    ai_provider_used: Mapped[str] = mapped_column(String(50), default="local-rubric-ai")

    status: Mapped[str] = mapped_column(String(30), default="in_progress", index=True)  # in_progress, completed
    overall_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    technical_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    clarity_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    depth_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    relevance_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    readiness_verdict: Mapped[str | None] = mapped_column(String(50), nullable=True)
    summary_feedback: Mapped[str | None] = mapped_column(Text, nullable=True)
    top_strengths: Mapped[list] = mapped_column(JSON, default=list)
    improvement_areas: Mapped[list] = mapped_column(JSON, default=list)

    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped["User"] = relationship(back_populates="sessions")
    answers: Mapped[list["InterviewAnswer"]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="InterviewAnswer.question_order",
    )


class InterviewAnswer(Base):
    __tablename__ = "interview_answers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(
        ForeignKey("interview_sessions.id", ondelete="CASCADE"), index=True
    )
    question_bank_id: Mapped[int | None] = mapped_column(
        ForeignKey("question_bank.id", ondelete="SET NULL"), nullable=True
    )
    question_order: Mapped[int] = mapped_column(Integer, nullable=False)
    category: Mapped[str] = mapped_column(String(60), nullable=False)
    topic: Mapped[str] = mapped_column(String(100), default="General")
    difficulty: Mapped[str] = mapped_column(String(40), default="Mid-Level")
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    hints: Mapped[list] = mapped_column(JSON, default=list)
    expected_keywords: Mapped[list] = mapped_column(JSON, default=list)
    sample_answer: Mapped[str] = mapped_column(Text, default="")
    follow_up_question: Mapped[str] = mapped_column(Text, default="")

    user_answer: Mapped[str] = mapped_column(Text, default="")
    code_snippet: Mapped[str] = mapped_column(Text, default="")
    time_spent_sec: Mapped[int] = mapped_column(Integer, default=0)
    is_skipped: Mapped[bool] = mapped_column(Boolean, default=False)
    answered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    score: Mapped[float | None] = mapped_column(Float, nullable=True)
    technical_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    clarity_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    depth_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    relevance_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    ai_feedback: Mapped[str] = mapped_column(Text, default="")
    strengths: Mapped[list] = mapped_column(JSON, default=list)
    missing_points: Mapped[list] = mapped_column(JSON, default=list)
    matched_keywords: Mapped[list] = mapped_column(JSON, default=list)
    star_analysis: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    filler_word_count: Mapped[int] = mapped_column(Integer, default=0)

    session: Mapped["InterviewSession"] = relationship(back_populates="answers")


class BookmarkedQuestion(Base):
    __tablename__ = "bookmarked_questions"
    __table_args__ = (UniqueConstraint("user_id", "question_id", name="uq_user_question_bookmark"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("question_bank.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped["User"] = relationship(back_populates="bookmarks")
    question: Mapped["QuestionBank"] = relationship(back_populates="bookmarks")
