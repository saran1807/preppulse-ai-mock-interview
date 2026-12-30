"""FastAPI application entrypoint."""

from contextlib import asynccontextmanager
import threading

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

_db_init_lock = threading.Lock()
_db_initialized = False


def ensure_db_initialized() -> None:
    """Idempotently create SQL tables and seed initial data (safe for serverless cold starts)."""
    global _db_initialized
    if _db_initialized:
        return
    with _db_init_lock:
        if _db_initialized:
            return
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            seed_database(db)
            _db_initialized = True
        finally:
            db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_db_initialized()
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


@app.middleware("http")
async def _ensure_db_middleware(request, call_next):
    ensure_db_initialized()
    return await call_next(request)

_origins = settings.cors_origin_list
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials="*" not in _origins,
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
