"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, EmailStr, Field, field_validator
import re


# ─── Auth Schemas ───────────────────────────────────────────────────────────

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

class UserRegister(BaseModel):
    email: str
    password: str = Field(min_length=8)
    full_name: str = Field(min_length=2, max_length=100)
    target_role: Optional[str] = None
    experience_level: Optional[str] = "Beginner"

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        if not EMAIL_REGEX.match(v):
            raise ValueError("Invalid email format")
        return v.lower().strip()

    @field_validator("password")
    @classmethod
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserLogin(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        if not EMAIL_REGEX.match(v):
            raise ValueError("Invalid email format")
        return v.lower().strip()


class PasswordResetRequest(BaseModel):
    email: str
    new_password: str = Field(min_length=8)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        if not EMAIL_REGEX.match(v):
            raise ValueError("Invalid email format")
        return v.lower().strip()

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    target_role: Optional[str]
    experience_level: Optional[str]
    bio: Optional[str]
    skills: Optional[str] = None
    phone: Optional[str]
    linkedin_url: Optional[str]
    github_url: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    target_role: Optional[str] = None
    experience_level: Optional[str] = None
    bio: Optional[str] = None
    skills: Optional[str] = None
    phone: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None


# ─── Resume Schemas ──────────────────────────────────────────────────────────

class ResumeResponse(BaseModel):
    id: int
    filename: str
    original_filename: str
    file_type: str
    file_size: Optional[int]
    uploaded_at: datetime
    has_analysis: bool = False

    class Config:
        from_attributes = True


class ResumeAnalysisResponse(BaseModel):
    id: int
    resume_id: int
    candidate_overview: Optional[str]
    technical_skills: Optional[List[str]]
    soft_skills: Optional[List[str]]
    education: Optional[List[Any]]
    experience: Optional[List[Any]]
    projects: Optional[List[Any]]
    strengths: Optional[List[str]]
    weaknesses: Optional[List[str]]
    improvement_areas: Optional[List[str]]
    suggested_topics: Optional[List[str]]
    overall_assessment: Optional[str]
    analyzed_at: datetime

    class Config:
        from_attributes = True


# ─── Interview Schemas ───────────────────────────────────────────────────────

class InterviewCreate(BaseModel):
    job_role: Optional[str] = None
    category: str = "Technical"  # Technical, HR, Behavioral, Project-Based, Coding, Mixed
    difficulty: str = "Intermediate"  # Beginner, Intermediate, Advanced
    target_skill: Optional[str] = None  # Specific skill drill-down e.g. React, Python, Docker
    skill_focus_type: Optional[str] = "mixed"  # "coding", "conceptual", "mixed"
    total_questions: int = Field(default=10, ge=3, le=30)
    duration_minutes: int = Field(default=30, ge=5, le=120)
    resume_id: Optional[int] = None


class InterviewSessionResponse(BaseModel):
    id: int
    job_role: str
    category: str
    difficulty: str
    target_skill: Optional[str] = None
    skill_focus_type: Optional[str] = None
    total_questions: int
    duration_minutes: int
    status: str
    overall_score: Optional[float]
    started_at: datetime
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True


class QuestionResponse(BaseModel):
    id: int
    question_text: str
    question_type: Optional[str]
    difficulty: Optional[str]
    order_index: int
    is_follow_up: bool

    class Config:
        from_attributes = True


class NextQuestionResponse(BaseModel):
    question: Optional[QuestionResponse]
    interview_complete: bool
    questions_answered: int
    total_questions: int
    message: Optional[str] = None


class AnswerSubmit(BaseModel):
    answer_text: str = Field(min_length=1)
    voice_transcript: Optional[str] = None
    time_taken_seconds: Optional[int] = None


class EvaluationResponse(BaseModel):
    id: int
    question_id: int
    session_id: int
    technical_score: float
    relevance_score: float
    clarity_score: float
    depth_score: float
    communication_score: float
    overall_score: float
    strengths: Optional[List[str]]
    weaknesses: Optional[List[str]]
    mistakes: Optional[List[str]]
    improvements: Optional[List[str]]
    ideal_answer: Optional[str]
    evaluated_at: datetime

    class Config:
        from_attributes = True


class FeedbackResponse(BaseModel):
    id: int
    session_id: int
    overall_summary: Optional[str]
    top_strengths: Optional[List[str]]
    improvement_areas: Optional[List[str]]
    recommendations: Optional[List[str]]
    preparation_plan: Optional[List[Any]]
    generated_at: datetime

    class Config:
        from_attributes = True


# ─── Code Compiler Schemas ───────────────────────────────────────────────────

class CodeExecutionRequest(BaseModel):
    language: str = "python"  # python, javascript, typescript, sql
    code: str = Field(min_length=1, max_length=20000)
    input_data: Optional[str] = None


class CodeExecutionResponse(BaseModel):
    stdout: str
    stderr: str
    success: bool
    execution_time_ms: int
    language: str


# ─── Analytics Schemas ───────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_interviews: int
    avg_score: float
    highest_score: float
    interviews_this_week: int
    total_questions_answered: int
    most_practiced_category: Optional[str]
    recent_sessions: List[InterviewSessionResponse]


class PerformanceData(BaseModel):
    trend_data: List[dict]
    category_scores: List[dict]
    skill_scores: List[dict]
    score_distribution: List[dict]
    weak_topics: List[str]
    strong_topics: List[str]
    recommendations: List[str]
