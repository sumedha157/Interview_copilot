"""
SQLAlchemy ORM Models for AI Interview Copilot.
All data is stored in local SQLite: backend/data/interview_copilot.db
"""
import json
from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Text, Float, Boolean,
    ForeignKey, DateTime, Index
)
from sqlalchemy.orm import relationship
from app.database.database import Base


def now_utc():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    target_role = Column(String(255), nullable=True)
    experience_level = Column(String(50), nullable=True, default="Beginner")
    bio = Column(Text, nullable=True)
    skills = Column(Text, nullable=True)
    phone = Column(String(50), nullable=True)
    linkedin_url = Column(String(500), nullable=True)
    github_url = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=now_utc)
    updated_at = Column(DateTime, default=now_utc, onupdate=now_utc)

    # Relationships
    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    interview_sessions = relationship("InterviewSession", back_populates="user", cascade="all, delete-orphan")
    progress_records = relationship("UserProgress", back_populates="user", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<User id={self.id} email={self.email}>"


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(500), nullable=False)
    original_filename = Column(String(500), nullable=False)
    file_path = Column(String(1000), nullable=False)
    file_type = Column(String(20), nullable=False)  # pdf or docx
    file_size = Column(Integer, nullable=True)
    raw_text = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    uploaded_at = Column(DateTime, default=now_utc)

    # Relationships
    user = relationship("User", back_populates="resumes")
    analysis = relationship("ResumeAnalysis", back_populates="resume", uselist=False, cascade="all, delete-orphan")
    interview_sessions = relationship("InterviewSession", back_populates="resume")

    def __repr__(self):
        return f"<Resume id={self.id} filename={self.filename}>"


class ResumeAnalysis(Base):
    __tablename__ = "resume_analyses"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Stored as JSON strings
    candidate_overview = Column(Text, nullable=True)
    technical_skills = Column(Text, nullable=True)   # JSON list
    soft_skills = Column(Text, nullable=True)        # JSON list
    education = Column(Text, nullable=True)          # JSON list
    experience = Column(Text, nullable=True)         # JSON list
    projects = Column(Text, nullable=True)           # JSON list
    strengths = Column(Text, nullable=True)          # JSON list
    weaknesses = Column(Text, nullable=True)         # JSON list
    improvement_areas = Column(Text, nullable=True)  # JSON list
    suggested_topics = Column(Text, nullable=True)   # JSON list
    overall_assessment = Column(Text, nullable=True)
    analyzed_at = Column(DateTime, default=now_utc)

    # Relationships
    resume = relationship("Resume", back_populates="analysis")

    def get_technical_skills(self):
        return json.loads(self.technical_skills) if self.technical_skills else []

    def get_projects(self):
        return json.loads(self.projects) if self.projects else []

    def get_experience(self):
        return json.loads(self.experience) if self.experience else []

    def __repr__(self):
        return f"<ResumeAnalysis id={self.id} resume_id={self.resume_id}>"


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True, index=True)
    job_role = Column(String(255), nullable=False)
    category = Column(String(100), nullable=False)   # Technical, HR, Behavioral, etc.
    difficulty = Column(String(50), nullable=False)  # Beginner, Intermediate, Advanced
    target_skill = Column(String(100), nullable=True)  # Specific skill drill-down e.g. React, Python, Docker
    skill_focus_type = Column(String(50), nullable=True, default="mixed")  # coding, conceptual, mixed
    total_questions = Column(Integer, default=10)
    duration_minutes = Column(Integer, default=30)
    status = Column(String(50), default="in_progress")  # in_progress, completed, abandoned
    overall_score = Column(Float, nullable=True)
    performance_summary = Column(Text, nullable=True)
    started_at = Column(DateTime, default=now_utc)
    completed_at = Column(DateTime, nullable=True)

    # Relationships
    user = relationship("User", back_populates="interview_sessions")
    resume = relationship("Resume", back_populates="interview_sessions")
    questions = relationship("InterviewQuestion", back_populates="session", cascade="all, delete-orphan", order_by="InterviewQuestion.order_index")
    feedback = relationship("InterviewFeedback", back_populates="session", uselist=False, cascade="all, delete-orphan")

    def __repr__(self):
        return f"<InterviewSession id={self.id} role={self.job_role} status={self.status}>"


class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    question_text = Column(Text, nullable=False)
    question_type = Column(String(100), nullable=True)  # technical, behavioral, hr, etc.
    difficulty = Column(String(50), nullable=True)
    order_index = Column(Integer, nullable=False, default=0)
    is_follow_up = Column(Boolean, default=False)
    parent_question_id = Column(Integer, ForeignKey("interview_questions.id"), nullable=True)
    created_at = Column(DateTime, default=now_utc)

    # Relationships
    session = relationship("InterviewSession", back_populates="questions")
    answer = relationship("InterviewAnswer", back_populates="question", uselist=False, cascade="all, delete-orphan")
    evaluation = relationship("AnswerEvaluation", back_populates="question", uselist=False, cascade="all, delete-orphan")

    def __repr__(self):
        return f"<InterviewQuestion id={self.id} session_id={self.session_id}>"


class InterviewAnswer(Base):
    __tablename__ = "interview_answers"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("interview_questions.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    answer_text = Column(Text, nullable=False)
    voice_transcript = Column(Text, nullable=True)
    submitted_at = Column(DateTime, default=now_utc)
    time_taken_seconds = Column(Integer, nullable=True)

    # Relationships
    question = relationship("InterviewQuestion", back_populates="answer")

    def __repr__(self):
        return f"<InterviewAnswer id={self.id} question_id={self.question_id}>"


class AnswerEvaluation(Base):
    __tablename__ = "answer_evaluations"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("interview_questions.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    session_id = Column(Integer, ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False, index=True)

    # Scores out of 10
    technical_score = Column(Float, default=0.0)
    relevance_score = Column(Float, default=0.0)
    clarity_score = Column(Float, default=0.0)
    depth_score = Column(Float, default=0.0)
    communication_score = Column(Float, default=0.0)
    overall_score = Column(Float, default=0.0)

    # Feedback stored as JSON
    strengths = Column(Text, nullable=True)       # JSON list
    weaknesses = Column(Text, nullable=True)      # JSON list
    mistakes = Column(Text, nullable=True)        # JSON list
    improvements = Column(Text, nullable=True)    # JSON list
    ideal_answer = Column(Text, nullable=True)
    evaluated_at = Column(DateTime, default=now_utc)

    # Relationships
    question = relationship("InterviewQuestion", back_populates="evaluation")

    def __repr__(self):
        return f"<AnswerEvaluation id={self.id} score={self.overall_score}>"


class InterviewFeedback(Base):
    __tablename__ = "interview_feedback"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    overall_summary = Column(Text, nullable=True)
    top_strengths = Column(Text, nullable=True)       # JSON list
    improvement_areas = Column(Text, nullable=True)   # JSON list
    recommendations = Column(Text, nullable=True)     # JSON list
    preparation_plan = Column(Text, nullable=True)    # JSON list
    generated_at = Column(DateTime, default=now_utc)

    # Relationships
    session = relationship("InterviewSession", back_populates="feedback")

    def __repr__(self):
        return f"<InterviewFeedback id={self.id} session_id={self.session_id}>"


class UserProgress(Base):
    __tablename__ = "user_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    date = Column(String(20), nullable=False)  # YYYY-MM-DD
    avg_score = Column(Float, default=0.0)
    interviews_count = Column(Integer, default=0)
    best_score = Column(Float, default=0.0)
    topic_scores = Column(Text, nullable=True)  # JSON dict

    # Relationships
    user = relationship("User", back_populates="progress_records")

    __table_args__ = (
        Index("ix_user_progress_user_date", "user_id", "date"),
    )

    def __repr__(self):
        return f"<UserProgress id={self.id} user_id={self.user_id} date={self.date}>"
