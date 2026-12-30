"""Resume upload & skill extraction endpoint."""

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.auth import get_current_user
from app.models import User
from app.schemas import ResumeParseResponse
from app.services.resume_parser import extract_skills, extract_text_from_upload

router = APIRouter(prefix="/api/resume", tags=["Resume Parser"])

MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB


@router.post("/parse", response_model=ResumeParseResponse)
async def parse_resume(
    file: UploadFile = File(...),
    _current_user: User = Depends(get_current_user),
):
    filename = file.filename or "resume.txt"
    allowed = (".pdf", ".txt", ".md")
    if not filename.lower().endswith(allowed):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Please upload a .pdf, .txt, or .md resume.",
        )

    raw = await file.read()
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Resume file exceeds the 5 MB limit.",
        )

    text = extract_text_from_upload(filename, raw)
    skills = extract_skills(text)
    words = len(text.split())
    return ResumeParseResponse(
        filename=filename,
        extracted_text=text[:10000],
        extracted_skills=skills,
        word_count=words,
    )
