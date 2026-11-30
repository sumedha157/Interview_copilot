"""Resume upload and analysis API endpoints."""
import os
import uuid
import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, get_current_user
from app.core.config import settings
from app.models.models import User, Resume, ResumeAnalysis
from app.schemas.schemas import ResumeResponse, ResumeAnalysisResponse
from app.utils.file_parser import extract_text_from_file, get_file_extension, is_allowed_file
from app.services.ai_service import analyze_resume

router = APIRouter()


def _serialize_analysis(analysis: ResumeAnalysis) -> dict:
    """Serialize analysis model to dict with parsed JSON fields."""
    def parse_json(value, default=None):
        if not value:
            return default
        try:
            return json.loads(value)
        except (json.JSONDecodeError, TypeError):
            return default

    return {
        "id": analysis.id,
        "resume_id": analysis.resume_id,
        "candidate_overview": analysis.candidate_overview,
        "technical_skills": parse_json(analysis.technical_skills, []),
        "soft_skills": parse_json(analysis.soft_skills, []),
        "education": parse_json(analysis.education, []),
        "experience": parse_json(analysis.experience, []),
        "projects": parse_json(analysis.projects, []),
        "strengths": parse_json(analysis.strengths, []),
        "weaknesses": parse_json(analysis.weaknesses, []),
        "improvement_areas": parse_json(analysis.improvement_areas, []),
        "suggested_topics": parse_json(analysis.suggested_topics, []),
        "overall_assessment": analysis.overall_assessment,
        "analyzed_at": analysis.analyzed_at,
    }


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Upload a resume file (PDF or DOCX)."""
    # Validate file type
    if not is_allowed_file(file.filename):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF and DOCX files are supported."
        )

    # Validate file size
    max_size = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    contents = await file.read()
    if len(contents) > max_size:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File size exceeds {settings.MAX_UPLOAD_SIZE_MB}MB limit."
        )

    # Save file with unique name
    file_ext = get_file_extension(file.filename)
    unique_filename = f"{current_user.id}_{uuid.uuid4().hex}.{file_ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    with open(file_path, "wb") as f:
        f.write(contents)

    # Extract text
    try:
        raw_text = extract_text_from_file(file_path, file_ext)
    except Exception as e:
        os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Failed to extract text from file: {str(e)}"
        )

    if len(raw_text.strip()) < 50:
        os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract meaningful text from the file. Please ensure the resume is not an image-only PDF."
        )

    # Save resume record
    resume = Resume(
        user_id=current_user.id,
        filename=unique_filename,
        original_filename=file.filename,
        file_path=file_path,
        file_type=file_ext,
        file_size=len(contents),
        raw_text=raw_text,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    return {
        "id": resume.id,
        "filename": resume.filename,
        "original_filename": resume.original_filename,
        "file_type": resume.file_type,
        "file_size": resume.file_size,
        "uploaded_at": resume.uploaded_at,
        "has_analysis": False,
        "message": "Resume uploaded successfully. Click 'Analyze' to generate AI analysis."
    }


@router.get("", response_model=List[dict])
def get_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all resumes for the current user."""
    resumes = db.query(Resume).filter(
        Resume.user_id == current_user.id,
        Resume.is_active == True
    ).order_by(Resume.uploaded_at.desc()).all()

    result = []
    for r in resumes:
        result.append({
            "id": r.id,
            "filename": r.filename,
            "original_filename": r.original_filename,
            "file_type": r.file_type,
            "file_size": r.file_size,
            "uploaded_at": r.uploaded_at,
            "has_analysis": r.analysis is not None,
        })
    return result


@router.get("/{resume_id}")
def get_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific resume by ID."""
    resume = db.query(Resume).filter(
        Resume.id == resume_id,
        Resume.user_id == current_user.id,
        Resume.is_active == True
    ).first()

    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    return {
        "id": resume.id,
        "filename": resume.filename,
        "original_filename": resume.original_filename,
        "file_type": resume.file_type,
        "file_size": resume.file_size,
        "uploaded_at": resume.uploaded_at,
        "has_analysis": resume.analysis is not None,
        "analysis": _serialize_analysis(resume.analysis) if resume.analysis else None,
    }


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Soft-delete a resume."""
    resume = db.query(Resume).filter(
        Resume.id == resume_id,
        Resume.user_id == current_user.id
    ).first()

    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    resume.is_active = False
    db.commit()


@router.post("/{resume_id}/analyze")
def analyze_resume_endpoint(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Analyze a resume using Gemini AI."""
    resume = db.query(Resume).filter(
        Resume.id == resume_id,
        Resume.user_id == current_user.id,
        Resume.is_active == True
    ).first()

    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    if not resume.raw_text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No text content found in resume."
        )

    # Run AI analysis
    try:
        analysis_data = analyze_resume(resume.raw_text)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI analysis failed: {str(e)}"
        )

    # Save or update analysis
    existing = db.query(ResumeAnalysis).filter(ResumeAnalysis.resume_id == resume_id).first()
    if existing:
        db.delete(existing)
        db.commit()

    analysis = ResumeAnalysis(
        resume_id=resume.id,
        user_id=current_user.id,
        candidate_overview=analysis_data.get("candidate_overview", ""),
        technical_skills=json.dumps(analysis_data.get("technical_skills", [])),
        soft_skills=json.dumps(analysis_data.get("soft_skills", [])),
        education=json.dumps(analysis_data.get("education", [])),
        experience=json.dumps(analysis_data.get("experience", [])),
        projects=json.dumps(analysis_data.get("projects", [])),
        strengths=json.dumps(analysis_data.get("strengths", [])),
        weaknesses=json.dumps(analysis_data.get("weaknesses", [])),
        improvement_areas=json.dumps(analysis_data.get("improvement_areas", [])),
        suggested_topics=json.dumps(analysis_data.get("suggested_topics", [])),
        overall_assessment=analysis_data.get("overall_assessment", ""),
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return _serialize_analysis(analysis)
