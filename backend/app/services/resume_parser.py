"""Resume and Job Description parser that extracts plain text and technical skills."""

import io
import re
from pypdf import PdfReader

KNOWN_SKILLS = [
    "react", "next.js", "nextjs", "vue", "angular", "typescript", "javascript", "html", "css",
    "tailwind", "redux", "zustand", "graphql", "rest api", "restful", "websocket",
    "python", "fastapi", "django", "flask", "node.js", "nodejs", "express", "java", "spring boot",
    "go", "golang", "rust", "c++", "sql", "postgresql", "postgres", "mysql", "sqlite", "oracle",
    "mongodb", "redis", "elasticsearch", "sqlalchemy", "prisma", "orm", "database indexing",
    "docker", "kubernetes", "aws", "gcp", "azure", "ci/cd", "github actions", "terraform", "linux",
    "nginx", "microservices", "kafka", "rabbitmq", "celery", "system design", "caching",
    "load balancing", "sharding", "jwt", "oauth", "rbac", "security", "unit testing", "pytest",
    "jest", "cypress", "playwright", "git", "agile", "scrum", "machine learning", "llm", "rag",
    "pandas", "numpy", "spark", "airflow", "etl", "data modeling", "analytics", "prometheus",
    "grafana", "observability", "async", "asyncio", "concurrency", "oop", "solid",
]


def extract_text_from_upload(filename: str, content: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        try:
            reader = PdfReader(io.BytesIO(content))
            pages = [page.extract_text() or "" for page in reader.pages]
            return "\n".join(pages).strip()
        except Exception:
            return content.decode("utf-8", errors="ignore").strip()
    return content.decode("utf-8", errors="ignore").strip()


def extract_skills(text: str, max_skills: int = 16) -> list[str]:
    if not text:
        return []
    normalized = f" {text.lower()} "
    found: list[str] = []
    for skill in KNOWN_SKILLS:
        pattern = r"(?<![a-z0-9])" + re.escape(skill) + r"(?![a-z0-9])"
        if re.search(pattern, normalized):
            display = skill.upper() if skill in {"sql", "css", "html", "jwt", "aws", "gcp", "orm", "etl", "oop", "llm", "rag", "rbac", "solid", "ci/cd"} else skill.title()
            if skill == "fastapi":
                display = "FastAPI"
            elif skill == "postgresql":
                display = "PostgreSQL"
            elif skill == "mysql":
                display = "MySQL"
            elif skill == "sqlite":
                display = "SQLite"
            elif skill == "mongodb":
                display = "MongoDB"
            elif skill == "graphql":
                display = "GraphQL"
            elif skill == "javascript":
                display = "JavaScript"
            elif skill == "typescript":
                display = "TypeScript"
            elif skill == "sqlalchemy":
                display = "SQLAlchemy"
            elif skill == "node.js" or skill == "nodejs":
                display = "Node.js"
            elif skill == "next.js" or skill == "nextjs":
                display = "Next.js"
            elif skill == "rest api" or skill == "restful":
                display = "REST API"
            elif skill == "github actions":
                display = "GitHub Actions"
            elif skill == "pytest":
                display = "pytest"
            if display not in found:
                found.append(display)
        if len(found) >= max_skills:
            break
    return found
