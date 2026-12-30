# PrepPulse AI — Full-Stack AI Mock Interview Platform

A production-style full-stack AI Mock Interview platform built with **React (Vite + Tailwind CSS)**, **FastAPI**, and **SQL (SQLAlchemy ORM — SQLite default, PostgreSQL ready)**.

---

## Key Features

- **JWT Authentication & Security**: Sign up, sign in, protected routes, bcrypt password hashing, and one-click Demo Account (`demo@preppulse.ai` / `DemoPass123!`).
- **Interactive Dashboard & Analytics**: Average score, best score, practice streak, readiness verdict badge, score-trend area chart, and 4-dimension rubric bar chart (Recharts).
- **Custom Interview Builder**: Choose role (Full-Stack, Frontend React, Backend FastAPI, System Design, Data Engineer, Behavioral/HR, Product Manager), difficulty, format, question count, and timer.
- **Resume & JD Parsing**: Upload `.pdf`, `.txt`, or `.md` resumes (`pypdf`) or paste a job description to extract skills and prioritize matching questions.
- **Live Voice-Enabled Interview Room**:
  - **Voice-to-Text** dictation (Web Speech API)
  - **Text-to-Speech** AI interviewer read-aloud
  - Countdown timer, hints drawer, and built-in code/notes scratchpad
  - Instant per-question AI evaluation with STAR method checks, filler-word tracking, keyword matching, sample answers, and likely follow-ups
- **Dual-Mode AI Engine**:
  - Works **offline out-of-the-box** with a deterministic multi-dimensional rubric evaluator (`local-rubric-ai`).
  - Plug in `GEMINI_API_KEY` or `OPENAI_API_KEY` in `backend/.env` to upgrade seamlessly to live LLM grading.
- **Comprehensive Feedback Report**: Score ring, radar chart, strengths & focus areas, question-by-question accordions, print/save PDF, and Markdown export.
- **Curated SQL Question Bank**: Search, filter by role/category/difficulty, bookmark favorites, and practice any single question instantly.

---

## Quick Start

### Option 1: One-click launcher (Windows)
Double-click `start.bat` (or run `.\start.ps1` in PowerShell).

### Option 2: Manual terminals

**Backend (FastAPI + SQL):**
```bash
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
- API Docs (Swagger): http://127.0.0.1:8000/docs
- Health Check: http://127.0.0.1:8000/api/health

**Frontend (React + Vite):**
```bash
# If node is not in global PATH, portable Node.js was installed at:
$env:PATH = "$env:LOCALAPPDATA\Programs\nodejs;$env:PATH"
cd frontend
npm run dev
```
- Web App: http://localhost:5173

---

## Relational SQL Schema (SQLAlchemy)

| Table | Purpose | Key Columns & Relationships |
|---|---|---|
| `users` | Registered accounts | `id`, `full_name`, `email` (unique, indexed), `hashed_password`, `target_role`, `experience_level` |
| `question_bank` | Seeded curated questions | `id`, `role`, `category`, `difficulty`, `topic`, `question_text`, `expected_keywords` (JSON), `hints` (JSON), `sample_answer` |
| `interview_sessions` | Mock interview metadata & aggregate scores | `id`, `user_id` (FK -> `users.id`), `role`, `difficulty`, `interview_type`, `status`, `overall_score`, `readiness_verdict` |
| `interview_answers` | Per-question responses & AI evaluations | `id`, `session_id` (FK -> `interview_sessions.id`), `question_bank_id` (FK), `user_answer`, `code_snippet`, `score`, `ai_feedback`, `star_analysis` (JSON) |
| `bookmarked_questions` | User bookmarks (many-to-many) | `id`, `user_id` (FK), `question_id` (FK), unique constraint `(user_id, question_id)` |

**Switching to PostgreSQL:** Update `DATABASE_URL` in `backend/.env`:
```env
DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/mock_interview
```

---

## Architecture Overview

```text
React SPA (Vite + Tailwind + Recharts + Web Speech API)
        │  REST / JSON + Bearer JWT
        ▼
FastAPI Backend (Pydantic v2 + Depends Auth + CORS)
        ├── /api/auth        (Register, Login, Demo, Profile)
        ├── /api/interviews  (Create, Submit Answer, Complete, Delete)
        ├── /api/questions   (Filter, Search, Bookmark)
        ├── /api/analytics   (Dashboard aggregations)
        ├── /api/resume      (PDF/TXT text & skill extraction)
        ▼
SQLAlchemy 2.0 ORM ──► SQLite (dev) / PostgreSQL (prod)
        ▼
Dual-Mode AI Engine ──► Local Rubric NLP Evaluator | Gemini API | OpenAI API
```

---

## Resume Bullet Points (Copy-Paste Ready)

- Built **PrepPulse AI**, a full-stack AI mock interview platform using **React, FastAPI, and SQLAlchemy (SQL)** with JWT authentication, bcrypt hashing, and role-based REST APIs.
- Designed a **normalized 5-table relational SQL schema** supporting interview sessions, per-question AI evaluations, curated question banks, and user bookmarks with foreign-key cascading.
- Engineered a **dual-mode AI evaluation service** combining deterministic rubric grading (keyword match, STAR framework detection, filler-word analysis) with optional **Gemini/OpenAI LLM integration**.
- Integrated **PDF resume skill parsing (`pypdf`)**, **Web Speech API voice-to-text/TTS**, interactive **Recharts analytics dashboards**, and one-click Markdown/PDF report exports.

---

## Interview Talking Points for Tomorrow

1. **Why FastAPI over Flask/Django?**
   Built-in Pydantic v2 runtime validation, automatic Swagger/OpenAPI docs at `/docs`, clean `Depends()` dependency injection for DB sessions and JWT guards, and ASGI async support for non-blocking LLM API calls.
2. **How did you handle SQL performance & safety?**
   Parameterized queries via SQLAlchemy ORM prevent SQL injection; `selectinload()` avoids N+1 queries when fetching sessions with answers; foreign keys + indexes on `user_id`, `role`, `status`, and `email` keep queries fast; pre-aggregated `overall_score` avoids recalculating every answer on dashboard loads.
3. **Why a dual-mode AI engine?**
   Resilience and zero-friction demos: if an external LLM hits rate limits, network errors, or missing API keys, the platform gracefully degrades to a deterministic multi-dimensional rubric evaluator so users never see a broken screen.
4. **How would you scale this to 50,000 concurrent users?**
   Switch SQLite to PostgreSQL with PgBouncer pooling and read replicas, cache question banks & analytics in Redis, deploy stateless FastAPI containers behind a load balancer, and offload LLM grading jobs to async worker queues (Celery/SQS) streaming results back via WebSockets/SSE.
