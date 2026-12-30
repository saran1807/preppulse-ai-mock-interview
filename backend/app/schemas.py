"""Pydantic v2 request and response schemas."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# ---------- Auth & User ----------
class UserRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    target_role: str = "Full-Stack Engineer"
    experience_level: str = "Mid-Level"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    target_role: str | None = None
    experience_level: str | None = None
    voice_enabled: bool | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    target_role: str
    experience_level: str
    voice_enabled: bool
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Question Bank ----------
class QuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    category: str
    difficulty: str
    topic: str
    question_text: str
    hints: list[str] = []
    expected_keywords: list[str] = []
    sample_answer: str
    follow_up_question: str = ""
    is_bookmarked: bool = False


# ---------- Interview Sessions & Answers ----------
class SessionCreate(BaseModel):
    title: str | None = None
    role: str = Field(default="Full-Stack Engineer", min_length=2, max_length=100)
    difficulty: str = Field(default="Mid-Level")
    interview_type: str = Field(default="Mixed")
    question_count: int = Field(default=5, ge=1, le=10)
    time_per_question_sec: int = Field(default=180, ge=30, le=900)
    job_description: str = ""
    resume_text: str = ""
    specific_question_id: int | None = None


class AnswerSubmit(BaseModel):
    user_answer: str = ""
    code_snippet: str = ""
    time_spent_sec: int = Field(default=0, ge=0)
    is_skipped: bool = False


class AnswerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_id: int
    question_bank_id: int | None
    question_order: int
    category: str
    topic: str
    difficulty: str
    question_text: str
    hints: list[str] = []
    expected_keywords: list[str] = []
    sample_answer: str = ""
    follow_up_question: str = ""

    user_answer: str = ""
    code_snippet: str = ""
    time_spent_sec: int = 0
    is_skipped: bool = False
    answered_at: datetime | None = None

    score: float | None = None
    technical_score: float | None = None
    clarity_score: float | None = None
    depth_score: float | None = None
    relevance_score: float | None = None
    ai_feedback: str = ""
    strengths: list[str] = []
    missing_points: list[str] = []
    matched_keywords: list[str] = []
    star_analysis: dict[str, Any] | None = None
    filler_word_count: int = 0


class SessionSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    role: str
    difficulty: str
    interview_type: str
    question_count: int
    answered_count: int = 0
    status: str
    overall_score: float | None = None
    readiness_verdict: str | None = None
    ai_provider_used: str = "local-rubric-ai"
    started_at: datetime
    completed_at: datetime | None = None


class SessionDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    role: str
    difficulty: str
    interview_type: str
    question_count: int
    time_per_question_sec: int
    job_description: str = ""
    extracted_skills: list[str] = []
    ai_provider_used: str = "local-rubric-ai"

    status: str
    overall_score: float | None = None
    technical_score: float | None = None
    clarity_score: float | None = None
    depth_score: float | None = None
    relevance_score: float | None = None
    readiness_verdict: str | None = None
    summary_feedback: str | None = None
    top_strengths: list[str] = []
    improvement_areas: list[str] = []

    started_at: datetime
    completed_at: datetime | None = None
    answers: list[AnswerOut] = []


# ---------- Analytics ----------
class TrendPoint(BaseModel):
    session_id: int
    label: str
    date: str
    score: float
    role: str


class CategoryMetric(BaseModel):
    category: str
    average_score: float
    count: int


class DashboardAnalytics(BaseModel):
    total_sessions: int
    completed_sessions: int
    in_progress_sessions: int
    total_questions_answered: int
    average_score: float
    best_score: float
    current_streak_days: int
    readiness_level: str
    score_trend: list[TrendPoint]
    skill_breakdown: list[CategoryMetric]
    dimension_averages: dict[str, float]
    recent_sessions: list[SessionSummaryOut]
    top_strengths: list[str]
    focus_areas: list[str]


class ResumeParseResponse(BaseModel):
    filename: str
    extracted_text: str
    extracted_skills: list[str]
    word_count: int


class HealthResponse(BaseModel):
    status: str
    app: str
    version: str
    database: str
    ai_provider: str
    question_bank_count: int
