"""System, local database inspection, and configuration endpoints."""
import os
import sqlite3
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.dependencies import get_db, get_current_user
from app.models.models import (
    User,
    Resume,
    ResumeAnalysis,
    InterviewSession,
    InterviewQuestion,
    InterviewAnswer,
    AnswerEvaluation,
)

router = APIRouter()

DB_RELATIVE_PATH = "data/interview_copilot.db"


@router.get("/database-info")
def get_database_info(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return local SQLite database file statistics, path, and table row counts."""
    abs_path = os.path.abspath(DB_RELATIVE_PATH)
    exists = os.path.exists(abs_path)
    file_size_bytes = os.path.getsize(abs_path) if exists else 0

    if file_size_bytes < 1024:
        formatted_size = f"{file_size_bytes} B"
    elif file_size_bytes < 1024 * 1024:
        formatted_size = f"{file_size_bytes / 1024:.1f} KB"
    else:
        formatted_size = f"{file_size_bytes / (1024 * 1024):.2f} MB"

    last_modified = (
        datetime.fromtimestamp(os.path.getmtime(abs_path)).isoformat()
        if exists
        else None
    )

    # Count rows across all main tables
    try:
        table_counts = {
            "users": db.query(User).count(),
            "resumes": db.query(Resume).count(),
            "resume_analyses": db.query(ResumeAnalysis).count(),
            "interview_sessions": db.query(InterviewSession).count(),
            "interview_questions": db.query(InterviewQuestion).count(),
            "interview_answers": db.query(InterviewAnswer).count(),
            "answer_evaluations": db.query(AnswerEvaluation).count(),
        }
    except Exception:
        table_counts = {}

    return {
        "database_type": "SQLite",
        "relative_path": DB_RELATIVE_PATH,
        "absolute_path": abs_path,
        "exists": exists,
        "file_size_bytes": file_size_bytes,
        "file_size_formatted": formatted_size,
        "last_modified": last_modified,
        "sqlite_version": sqlite3.sqlite_version,
        "table_counts": table_counts,
    }


@router.get("/database-download")
def download_database(
    current_user: User = Depends(get_current_user),
):
    """Download the actual local interview_copilot.db SQLite database file."""
    abs_path = os.path.abspath(DB_RELATIVE_PATH)
    if not os.path.exists(abs_path):
        raise HTTPException(status_code=404, detail="Database file not found.")

    return FileResponse(
        path=abs_path,
        filename="interview_copilot.db",
        media_type="application/x-sqlite3",
    )


@router.get("/config-status")
def get_config_status(
    current_user: User = Depends(get_current_user),
):
    """Return AI and integration status."""
    has_key = bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here")
    masked_key = ""
    if has_key:
        k = settings.GEMINI_API_KEY
        masked_key = f"{k[:4]}...{k[-4:]}" if len(k) > 8 else "****"

    return {
        "ai_provider": "Google Gemini",
        "api_key_configured": has_key,
        "api_key_masked": masked_key,
        "preferred_model": getattr(settings, "GEMINI_MODEL", "gemini-3.5-flash-lite"),
        "candidate_models": [
            "gemini-3.5-flash-lite",
            "gemini-3.8-flash",
            "gemini-3.5-flash",
        ],
        "speech_engine": "Browser Web Speech API (W3C Standard)",
        "fallback_heuristics": True,
    }
