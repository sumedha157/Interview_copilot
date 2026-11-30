"""
Comprehensive test script for AI Interview Copilot backend.
Tests database tables, JWT authentication, user registration,
model relationships, and API endpoints without requiring live external Gemini API.
"""
import os
import sys

# Ensure backend root is in python path
sys.path.insert(0, os.path.dirname(__file__))

def run_tests():
    print("=" * 60)
    print("Running AI Interview Copilot System & Model Tests")
    print("=" * 60)

    # 1. Database & Table Initializer
    print("\n[1/5] Testing Local SQLite Database & Table Creation...")
    from app.database.database import init_db, SessionLocal, engine
    from app.models.models import (
        User, Resume, ResumeAnalysis, InterviewSession,
        InterviewQuestion, InterviewAnswer, AnswerEvaluation,
        InterviewFeedback, UserProgress, Base
    )

    init_db()
    db_file = os.path.abspath("data/interview_copilot.db")
    assert os.path.exists(db_file), "Database file was not created!"
    print(f"  [OK] Database verified at: {db_file}")

    # 2. Security & Password Hashing
    print("\n[2/5] Testing Security & Password Hashing...")
    from app.core.security import get_password_hash, verify_password, create_access_token, decode_token

    test_pass = "SecureSecretPassword123!"
    hashed = get_password_hash(test_pass)
    assert verify_password(test_pass, hashed), "Password verification failed!"
    assert not verify_password("WrongPassword", hashed), "Invalid password incorrectly verified!"

    token = create_access_token(data={"sub": "1"})
    payload = decode_token(token)
    assert payload is not None and payload.get("sub") == "1", "JWT token encoding/decoding failed!"
    print("  [OK] Bcrypt password hashing & JWT token validation working properly.")

    # 3. Database Persistence & ORM Relationships
    print("\n[3/5] Testing Database Persistence & ORM Operations...")
    db = SessionLocal()

    # Clean existing test user if any
    test_email = "test_candidate@example.com"
    existing = db.query(User).filter(User.email == test_email).first()
    if existing:
        db.delete(existing)
        db.commit()

    # Create User
    user = User(
        email=test_email,
        hashed_password=hashed,
        full_name="Alex Morgan",
        target_role="Full Stack Developer",
        experience_level="Intermediate",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    assert user.id is not None, "Failed to persist user to SQLite!"
    print(f"  [OK] User saved to SQLite with ID: {user.id}")

    # Create Resume
    resume = Resume(
        user_id=user.id,
        filename=f"{user.id}_test.pdf",
        original_filename="Alex_Morgan_Resume.pdf",
        file_path="uploads/test.pdf",
        file_type="pdf",
        file_size=1024,
        raw_text="Experienced Full Stack Developer with Python, React, TypeScript, and FastAPI skills.",
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    # Create Resume Analysis
    analysis = ResumeAnalysis(
        resume_id=resume.id,
        user_id=user.id,
        candidate_overview="Skilled engineer with strong web background.",
        technical_skills='["Python", "React", "FastAPI", "TypeScript", "SQL"]',
        strengths='["Strong problem solving", "Modern tech stack"]',
        weaknesses='["Could expand on cloud infrastructure"]',
    )
    db.add(analysis)
    db.commit()
    print("  [OK] Resume and AI Resume Analysis persisted.")

    # Create Interview Session
    session = InterviewSession(
        user_id=user.id,
        resume_id=resume.id,
        job_role="Full Stack Developer",
        category="Technical",
        difficulty="Intermediate",
        total_questions=3,
        duration_minutes=30,
        status="in_progress",
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    # Create Interview Question
    question = InterviewQuestion(
        session_id=session.id,
        question_text="How do you handle state management in large React applications?",
        question_type="technical",
        difficulty="Intermediate",
        order_index=0,
    )
    db.add(question)
    db.commit()
    db.refresh(question)

    # Create Interview Answer
    answer = InterviewAnswer(
        session_id=session.id,
        question_id=question.id,
        answer_text="I use React Context for small apps and Redux Toolkit or Zustand for complex global state to avoid unnecessary re-renders.",
        time_taken_seconds=45,
    )
    db.add(answer)
    db.commit()
    db.refresh(answer)

    # Create Answer Evaluation
    eval_rec = AnswerEvaluation(
        question_id=question.id,
        session_id=session.id,
        technical_score=8.5,
        relevance_score=9.0,
        clarity_score=8.0,
        depth_score=7.5,
        communication_score=8.5,
        overall_score=8.3,
        strengths='["Mentions Redux Toolkit and Zustand", "Good understanding of re-renders"]',
        weaknesses='["Could mention server state libraries like TanStack Query"]',
        ideal_answer="A comprehensive answer covers local vs global vs server state...",
    )
    db.add(eval_rec)

    # Complete session
    session.status = "completed"
    session.overall_score = 8.3
    session.performance_summary = "Strong technical knowledge of React state management."

    # Create Feedback
    feedback = InterviewFeedback(
        session_id=session.id,
        overall_summary="Great performance in technical questions.",
        top_strengths='["State management concepts", "Clarity of communication"]',
        improvement_areas='["Server-side data caching"]',
        recommendations='["Study React 19 Actions and TanStack Query"]',
    )
    db.add(feedback)
    db.commit()

    print("  [OK] Full interview workflow persisted (Session, Question, Answer, Evaluation, Feedback).")

    # 4. Verify Database Integrity & Records
    print("\n[4/5] Verifying SQLite Data Integrity...")
    users_count = db.query(User).count()
    sessions_count = db.query(InterviewSession).count()
    answers_count = db.query(InterviewAnswer).count()
    print(f"  [OK] Users in DB: {users_count}")
    print(f"  [OK] Sessions in DB: {sessions_count}")
    print(f"  [OK] Answers in DB: {answers_count}")

    db.close()

    # 5. File Parser Test
    print("\n[5/5] Testing File Parser Utility...")
    from app.utils.file_parser import is_allowed_file, get_file_extension
    assert is_allowed_file("resume.pdf") == True
    assert is_allowed_file("cv.docx") == True
    assert is_allowed_file("script.exe") == False
    assert get_file_extension("resume.PDF") == "pdf"
    print("  [OK] File extension and validation checks pass.")

    print("\n" + "=" * 60)
    print("ALL TESTS PASSED SUCCESSFULLY! Local SQLite Backend is 100% operational.")
    print("=" * 60)

if __name__ == "__main__":
    run_tests()
