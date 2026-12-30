"""FastAPI application entrypoint."""

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import Base, SessionLocal, engine, get_db
from app.models import QuestionBank
from app.routers import analytics, auth, interviews, questions, resume
from app.schemas import HealthResponse
from app.seed import seed_database

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Create SQL tables and seed initial question bank + demo account
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Full-stack AI Mock Interview Platform API built with FastAPI, SQLAlchemy (SQL), "
        "JWT authentication, resume parsing, and a dual-mode AI evaluation engine."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(interviews.router)
app.include_router(questions.router)
app.include_router(analytics.router)
app.include_router(resume.router)


@app.get("/api/health", response_model=HealthResponse, tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    db_type = "postgresql" if "postgres" in settings.DATABASE_URL else "sqlite"
    return HealthResponse(
        status="ok",
        app=settings.APP_NAME,
        version=settings.APP_VERSION,
        database=db_type,
        ai_provider=settings.active_ai_provider,
        question_bank_count=db.query(QuestionBank).count(),
    )


@app.get("/", tags=["Health"])
def root():
    return {
        "message": "PrepPulse AI Mock Interview API is running.",
        "docs": "/docs",
        "health": "/api/health",
    }
