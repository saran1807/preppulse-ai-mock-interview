"""End-to-end smoke test for PrepPulse FastAPI backend."""

from fastapi.testclient import TestClient
from app.main import app


def run_smoke_tests():
    with TestClient(app) as client:
        r = client.get("/api/health")
        assert r.status_code == 200, r.text
        print("HEALTH:", r.json())

        # Demo auth
        r = client.post("/api/auth/demo")
        assert r.status_code == 200, r.text
        token = r.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        print("DEMO USER:", r.json()["user"]["email"])

        # Dashboard analytics
        r = client.get("/api/analytics/dashboard", headers=headers)
        assert r.status_code == 200, r.text
        dash = r.json()
        print("DASHBOARD:", dash["completed_sessions"], "completed | avg:", dash["average_score"])

        # Question bank + bookmark toggle
        r = client.get("/api/questions", headers=headers)
        assert r.status_code == 200, r.text
        qs = r.json()
        assert len(qs) >= 20
        qid = qs[0]["id"]
        print("QUESTIONS:", len(qs))

        r = client.post(f"/api/questions/{qid}/bookmark", headers=headers)
        assert r.status_code == 200, r.text
        r = client.post(f"/api/questions/{qid}/bookmark", headers=headers)
        assert r.status_code == 200, r.text

        # Resume parse (txt upload)
        sample_resume = b"Senior Full-Stack Engineer skilled in React, FastAPI, PostgreSQL, SQLAlchemy, JWT, Docker."
        r = client.post(
            "/api/resume/parse",
            headers=headers,
            files={"file": ("resume.txt", sample_resume, "text/plain")},
        )
        assert r.status_code == 200, r.text
        print("RESUME SKILLS:", r.json()["extracted_skills"])

        # Create interview session
        r = client.post(
            "/api/interviews",
            headers=headers,
            json={
                "role": "Full-Stack Engineer",
                "difficulty": "Mid-Level",
                "interview_type": "Mixed",
                "question_count": 3,
                "resume_text": "React FastAPI SQL PostgreSQL JWT Docker",
            },
        )
        assert r.status_code == 201, r.text
        sess = r.json()
        sid = sess["id"]
        print("CREATED SESSION:", sid, "| extracted skills:", sess["extracted_skills"])

        # Submit & evaluate answer
        first_ans = sess["answers"][0]
        r = client.post(
            f"/api/interviews/{sid}/answers/{first_ans['id']}",
            headers=headers,
            json={
                "user_answer": (
                    "First, in my previous role I built an authentication layer using FastAPI, bcrypt password hashing, "
                    "short-lived JWT access tokens, and strict CORS middleware. For example, adding parameterized "
                    "SQLAlchemy queries and composite indexes reduced API latency by 65% from 300ms to 105ms."
                ),
                "code_snippet": "SELECT * FROM interview_sessions WHERE user_id = :uid ORDER BY started_at DESC LIMIT 10;",
                "time_spent_sec": 75,
            },
        )
        assert r.status_code == 200, r.text
        ev = r.json()
        print("EVALUATED Q1:", ev["score"], "| matched:", ev["matched_keywords"])

        # Complete session
        r = client.post(f"/api/interviews/{sid}/complete", headers=headers)
        assert r.status_code == 200, r.text
        comp = r.json()
        print("COMPLETED:", comp["overall_score"], "| verdict:", comp["readiness_verdict"])

        # Unauthorized guard check
        r = client.get("/api/interviews")
        assert r.status_code == 401, r.text

        # Delete smoke-test session
        r = client.delete(f"/api/interviews/{sid}", headers=headers)
        assert r.status_code == 204, r.text

        print("ALL BACKEND SMOKE TESTS PASSED!")


if __name__ == "__main__":
    run_smoke_tests()
