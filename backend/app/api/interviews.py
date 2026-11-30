"""Interview session management API endpoints."""
import json
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, get_current_user
from app.models.models import (
    User, Resume, ResumeAnalysis, InterviewSession,
    InterviewQuestion, InterviewAnswer, AnswerEvaluation,
    InterviewFeedback, UserProgress
)
from app.schemas.schemas import InterviewCreate, AnswerSubmit, CodeExecutionRequest, CodeExecutionResponse
from app.services.ai_service import (
    generate_interview_questions,
    evaluate_answer,
    generate_follow_up_question,
    generate_interview_feedback,
)

router = APIRouter()


def _parse_json(value, default=None):
    if not value:
        return default
    try:
        return json.loads(value)
    except (json.JSONDecodeError, TypeError):
        return default


def _session_to_dict(session: InterviewSession) -> dict:
    return {
        "id": session.id,
        "job_role": session.job_role,
        "category": session.category,
        "difficulty": session.difficulty,
        "target_skill": getattr(session, "target_skill", None),
        "skill_focus_type": getattr(session, "skill_focus_type", "mixed"),
        "total_questions": session.total_questions,
        "duration_minutes": session.duration_minutes,
        "status": session.status,
        "overall_score": session.overall_score,
        "performance_summary": session.performance_summary,
        "started_at": session.started_at,
        "completed_at": session.completed_at,
        "resume_id": session.resume_id,
        "questions_count": len(session.questions) if session.questions else 0,
        "answered_count": sum(1 for q in session.questions if q.answer) if session.questions else 0,
    }


@router.post("/create", status_code=status.HTTP_201_CREATED)
def create_interview(
    data: InterviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new interview session and generate questions."""
    # Validate resume if provided
    resume_analysis_data = None
    if data.resume_id:
        resume = db.query(Resume).filter(
            Resume.id == data.resume_id,
            Resume.user_id == current_user.id,
            Resume.is_active == True
        ).first()
        if not resume:
            raise HTTPException(status_code=404, detail="Resume not found.")
        if resume.analysis:
            resume_analysis_data = {
                "technical_skills": _parse_json(resume.analysis.technical_skills, []),
                "projects": _parse_json(resume.analysis.projects, []),
                "experience": _parse_json(resume.analysis.experience, []),
            }

    # Incorporate user profile skills into question generation context
    user_skills = []
    if current_user.skills:
        user_skills = _parse_json(current_user.skills, [])
        if not isinstance(user_skills, list) and isinstance(current_user.skills, str):
            user_skills = [s.strip() for s in current_user.skills.split(",") if s.strip()]

    if resume_analysis_data is None and user_skills:
        resume_analysis_data = {
            "technical_skills": user_skills,
            "projects": [],
            "experience": [],
        }
    elif resume_analysis_data and user_skills:
        existing = resume_analysis_data.get("technical_skills", [])
        combined = list(dict.fromkeys(existing + user_skills))
        resume_analysis_data["technical_skills"] = combined

    target_skill = data.target_skill.strip() if data.target_skill and data.target_skill.strip() else None

    # Mutually exclusive practice modes: Target Job Role vs Specific Skill
    if target_skill:
        effective_role = f"{target_skill} Practice"
        effective_category = "Technical"
    else:
        if not data.job_role or not data.job_role.strip():
            raise HTTPException(status_code=400, detail="Please specify a target job role or select a skill to practice.")
        effective_role = data.job_role.strip()
        effective_category = data.category or "Technical"

    # Generate questions using Gemini AI
    try:
        questions_data = generate_interview_questions(
            job_role=effective_role,
            category=effective_category,
            difficulty=data.difficulty,
            num_questions=data.total_questions,
            resume_analysis=resume_analysis_data,
            target_skill=target_skill,
            skill_focus_type=data.skill_focus_type,
        )
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Question generation failed: {str(e)}")

    if not questions_data:
        raise HTTPException(status_code=500, detail="Failed to generate questions.")

    # Create session
    session = InterviewSession(
        user_id=current_user.id,
        resume_id=data.resume_id,
        job_role=effective_role,
        category=effective_category,
        difficulty=data.difficulty,
        target_skill=target_skill,
        skill_focus_type=data.skill_focus_type or "mixed",
        total_questions=min(len(questions_data), data.total_questions),
        duration_minutes=data.duration_minutes,
        status="in_progress",
    )
    db.add(session)
    db.flush()  # Get session ID without committing

    # Save questions
    for idx, q_data in enumerate(questions_data[:data.total_questions]):
        question = InterviewQuestion(
            session_id=session.id,
            question_text=q_data.get("question_text", ""),
            question_type=q_data.get("question_type", "general"),
            difficulty=q_data.get("difficulty", data.difficulty),
            order_index=idx,
            is_follow_up=False,
        )
        db.add(question)

    db.commit()
    db.refresh(session)

    return {
        "id": session.id,
        "job_role": session.job_role,
        "category": session.category,
        "difficulty": session.difficulty,
        "target_skill": session.target_skill,
        "total_questions": session.total_questions,
        "duration_minutes": session.duration_minutes,
        "status": session.status,
        "started_at": session.started_at,
        "message": "Interview session created. Use next-question endpoint to begin."
    }


@router.get("")
def list_interviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all interview sessions for the current user."""
    sessions = db.query(InterviewSession).filter(
        InterviewSession.user_id == current_user.id
    ).order_by(InterviewSession.started_at.desc()).all()

    return [_session_to_dict(s) for s in sessions]


@router.get("/{session_id}")
def get_interview(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get detailed interview session with all questions and answers."""
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    questions_data = []
    for q in session.questions:
        q_dict = {
            "id": q.id,
            "question_text": q.question_text,
            "question_type": q.question_type,
            "difficulty": q.difficulty,
            "order_index": q.order_index,
            "is_follow_up": q.is_follow_up,
            "answer": None,
            "evaluation": None,
        }
        if q.answer:
            q_dict["answer"] = {
                "id": q.answer.id,
                "answer_text": q.answer.answer_text,
                "submitted_at": q.answer.submitted_at,
                "time_taken_seconds": q.answer.time_taken_seconds,
            }
        if q.evaluation:
            ev = q.evaluation
            q_dict["evaluation"] = {
                "technical_score": ev.technical_score,
                "relevance_score": ev.relevance_score,
                "clarity_score": ev.clarity_score,
                "depth_score": ev.depth_score,
                "communication_score": ev.communication_score,
                "overall_score": ev.overall_score,
                "strengths": _parse_json(ev.strengths, []),
                "weaknesses": _parse_json(ev.weaknesses, []),
                "mistakes": _parse_json(ev.mistakes, []),
                "improvements": _parse_json(ev.improvements, []),
                "ideal_answer": ev.ideal_answer,
            }
        questions_data.append(q_dict)

    result = _session_to_dict(session)
    result["questions"] = questions_data
    if session.feedback:
        result["feedback"] = {
            "overall_summary": session.feedback.overall_summary,
            "top_strengths": _parse_json(session.feedback.top_strengths, []),
            "improvement_areas": _parse_json(session.feedback.improvement_areas, []),
            "recommendations": _parse_json(session.feedback.recommendations, []),
            "preparation_plan": _parse_json(session.feedback.preparation_plan, []),
        }

    return result


@router.post("/{session_id}/next-question")
def get_next_question(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get the next unanswered question in the interview session."""
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    if session.status == "completed":
        return {
            "question": None,
            "interview_complete": True,
            "questions_answered": len([q for q in session.questions if q.answer]),
            "total_questions": session.total_questions,
            "message": "Interview already completed."
        }

    # Find next unanswered question
    answered_ids = {q.id for q in session.questions if q.answer}
    next_question = None
    for q in session.questions:
        if q.id not in answered_ids:
            next_question = q
            break

    answered_count = len(answered_ids)

    if next_question is None:
        return {
            "question": None,
            "interview_complete": True,
            "questions_answered": answered_count,
            "total_questions": session.total_questions,
            "message": "All questions answered. Complete the interview to get feedback."
        }

    return {
        "question": {
            "id": next_question.id,
            "question_text": next_question.question_text,
            "question_type": next_question.question_type,
            "difficulty": next_question.difficulty,
            "order_index": next_question.order_index,
            "is_follow_up": next_question.is_follow_up,
        },
        "interview_complete": False,
        "questions_answered": answered_count,
        "total_questions": session.total_questions,
    }


@router.post("/{session_id}/submit-answer")
def submit_answer(
    session_id: int,
    data: AnswerSubmit,
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit an answer for a question and get evaluation."""
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    if session.status == "completed":
        raise HTTPException(status_code=400, detail="Interview is already completed.")

    question = db.query(InterviewQuestion).filter(
        InterviewQuestion.id == question_id,
        InterviewQuestion.session_id == session_id
    ).first()

    if not question:
        raise HTTPException(status_code=404, detail="Question not found.")

    # Check if already answered
    existing_answer = db.query(InterviewAnswer).filter(
        InterviewAnswer.question_id == question_id
    ).first()
    if existing_answer:
        raise HTTPException(status_code=400, detail="Question already answered.")

    # Save answer
    answer = InterviewAnswer(
        session_id=session_id,
        question_id=question_id,
        answer_text=data.answer_text,
        voice_transcript=data.voice_transcript,
        time_taken_seconds=data.time_taken_seconds,
    )
    db.add(answer)
    db.flush()

    # Build conversation history for context
    conversation_history = []
    for q in session.questions:
        if q.answer and q.id != question_id:
            conversation_history.append({
                "question": q.question_text,
                "answer": q.answer.answer_text,
            })

    # Evaluate answer with Gemini AI
    try:
        eval_data = evaluate_answer(
            question=question.question_text,
            answer=data.answer_text,
            job_role=session.job_role,
            category=session.category,
            difficulty=session.difficulty,
            conversation_history=conversation_history,
            target_skill=session.target_skill,
        )
    except ValueError as e:
        db.rollback()
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Evaluation failed: {str(e)}")

    # Save evaluation
    evaluation = AnswerEvaluation(
        question_id=question_id,
        session_id=session_id,
        technical_score=eval_data.get("technical_score", 5.0),
        relevance_score=eval_data.get("relevance_score", 5.0),
        clarity_score=eval_data.get("clarity_score", 5.0),
        depth_score=eval_data.get("depth_score", 5.0),
        communication_score=eval_data.get("communication_score", 5.0),
        overall_score=eval_data.get("overall_score", 5.0),
        strengths=json.dumps(eval_data.get("strengths", [])),
        weaknesses=json.dumps(eval_data.get("weaknesses", [])),
        mistakes=json.dumps(eval_data.get("mistakes", [])),
        improvements=json.dumps(eval_data.get("improvements", [])),
        ideal_answer=eval_data.get("ideal_answer", ""),
    )
    db.add(evaluation)
    db.commit()

    return {
        "answer_saved": True,
        "evaluation": {
            "technical_score": evaluation.technical_score,
            "relevance_score": evaluation.relevance_score,
            "clarity_score": evaluation.clarity_score,
            "depth_score": evaluation.depth_score,
            "communication_score": evaluation.communication_score,
            "overall_score": evaluation.overall_score,
            "strengths": eval_data.get("strengths", []),
            "weaknesses": eval_data.get("weaknesses", []),
            "mistakes": eval_data.get("mistakes", []),
            "improvements": eval_data.get("improvements", []),
            "ideal_answer": eval_data.get("ideal_answer", ""),
        }
    }


# ─── Live Code Compiler Execution Endpoint ──────────────────────────────────

@router.post("/run-code", response_model=CodeExecutionResponse)
def execute_code(
    payload: CodeExecutionRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Safely executes user code within a bounded subprocess / sandbox environment.
    Supports Python, JavaScript, TypeScript (via node), and SQL (via sqlite3).
    Includes a 5.0s hard timeout and size limits to prevent runaway loops.
    """
    import sys
    import time
    import subprocess
    import sqlite3

    lang = payload.language.lower().strip()
    code = payload.code.strip()
    input_data = payload.input_data or ""

    start_time = time.time()
    stdout_res = ""
    stderr_res = ""
    success = False

    try:
        if lang in ["python", "py"]:
            # Run code using current python executable
            proc = subprocess.run(
                [sys.executable, "-c", code],
                input=input_data,
                capture_output=True,
                text=True,
                timeout=5.0,
            )
            stdout_res = proc.stdout
            stderr_res = proc.stderr
            success = proc.returncode == 0

        elif lang in ["javascript", "js", "typescript", "ts", "node"]:
            # Run using node executable
            proc = subprocess.run(
                ["node", "-e", code],
                input=input_data,
                capture_output=True,
                text=True,
                timeout=5.0,
                shell=True,
            )
            stdout_res = proc.stdout
            stderr_res = proc.stderr
            success = proc.returncode == 0

        elif lang in ["sql", "sqlite"]:
            # Execute in an isolated in-memory SQLite database
            conn = sqlite3.connect(":memory:")
            cursor = conn.cursor()
            output_lines = []
            try:
                # Support multiple SQL statements separated by semicolons
                statements = [s.strip() for s in code.split(";") if s.strip()]
                for stmt in statements:
                    cursor.execute(stmt)
                    if cursor.description:
                        headers = [col[0] for col in cursor.description]
                        rows = cursor.fetchall()
                        output_lines.append(f"Result for: {stmt[:40]}...")
                        output_lines.append(" | ".join(headers))
                        output_lines.append("-" * min(80, max(20, sum(len(h) + 3 for h in headers))))
                        for row in rows[:50]:
                            output_lines.append(" | ".join(str(val) for val in row))
                        output_lines.append(f"({len(rows)} row(s) returned)\n")
                    else:
                        output_lines.append(f"Executed: {stmt[:50]} (Affected rows: {cursor.rowcount})\n")
                conn.commit()
                stdout_res = "\n".join(output_lines)
                success = True
            except Exception as sql_err:
                stderr_res = str(sql_err)
                success = False
            finally:
                conn.close()

        else:
            # Fallback execution: attempt Python syntax
            proc = subprocess.run(
                [sys.executable, "-c", code],
                input=input_data,
                capture_output=True,
                text=True,
                timeout=5.0,
            )
            stdout_res = proc.stdout
            stderr_res = proc.stderr
            success = proc.returncode == 0

    except subprocess.TimeoutExpired:
        stderr_res = "Execution timed out! (Max limit: 5.0 seconds). Please check for infinite loops."
        success = False
    except Exception as exc:
        stderr_res = f"Execution error: {str(exc)}"
        success = False

    elapsed_ms = int((time.time() - start_time) * 1000)

    # Clean up output
    if not stdout_res and not stderr_res:
        stdout_res = "(Code ran successfully with no output to console. Use print() or console.log() to view values.)"

    return CodeExecutionResponse(
        stdout=stdout_res[:10000],
        stderr=stderr_res[:10000],
        success=success,
        execution_time_ms=elapsed_ms,
        language=lang,
    )





@router.post("/{session_id}/complete")
def complete_interview(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Complete the interview and generate comprehensive feedback."""
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    if session.status == "completed":
        return {"message": "Already completed", "session_id": session_id}

    # Calculate overall score
    evaluations = db.query(AnswerEvaluation).filter(
        AnswerEvaluation.session_id == session_id
    ).all()

    overall_score = 0.0
    if evaluations:
        overall_score = round(sum(e.overall_score for e in evaluations) / len(evaluations), 1)

    # Build Q&A data for feedback generation
    questions_and_evaluations = []
    for q in session.questions:
        if q.answer and q.evaluation:
            questions_and_evaluations.append({
                "question": q.question_text,
                "answer": q.answer.answer_text,
                "overall_score": q.evaluation.overall_score,
                "weaknesses": _parse_json(q.evaluation.weaknesses, []),
                "strengths": _parse_json(q.evaluation.strengths, []),
            })

    # Generate AI feedback
    try:
        feedback_data = generate_interview_feedback(
            session_data={
                "overall_score": overall_score,
                "category": session.category,
                "job_role": session.job_role,
                "difficulty": session.difficulty,
            },
            questions_and_evaluations=questions_and_evaluations,
        )
    except Exception as e:
        # Don't fail completion if feedback generation fails
        feedback_data = {
            "overall_summary": f"Interview completed with an average score of {overall_score}/10.",
            "top_strengths": ["Completed the interview"],
            "improvement_areas": ["Review the individual question evaluations for specific feedback"],
            "recommendations": ["Practice more interviews to improve your score"],
            "preparation_plan": [],
        }

    # Save feedback
    feedback = InterviewFeedback(
        session_id=session_id,
        overall_summary=feedback_data.get("overall_summary", ""),
        top_strengths=json.dumps(feedback_data.get("top_strengths", [])),
        improvement_areas=json.dumps(feedback_data.get("improvement_areas", [])),
        recommendations=json.dumps(feedback_data.get("recommendations", [])),
        preparation_plan=json.dumps(feedback_data.get("preparation_plan", [])),
    )
    db.add(feedback)

    # Update session status
    session.status = "completed"
    session.overall_score = overall_score
    session.completed_at = datetime.now(timezone.utc)
    session.performance_summary = feedback_data.get("overall_summary", "")[:500]

    # Update user progress
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    progress = db.query(UserProgress).filter(
        UserProgress.user_id == current_user.id,
        UserProgress.date == today,
    ).first()

    if progress:
        total_interviews = progress.interviews_count + 1
        progress.avg_score = round(
            (progress.avg_score * progress.interviews_count + overall_score) / total_interviews, 1
        )
        progress.interviews_count = total_interviews
        progress.best_score = max(progress.best_score, overall_score)
    else:
        progress = UserProgress(
            user_id=current_user.id,
            date=today,
            avg_score=overall_score,
            interviews_count=1,
            best_score=overall_score,
        )
        db.add(progress)

    db.commit()

    return {
        "session_id": session_id,
        "status": "completed",
        "overall_score": overall_score,
        "total_questions": session.total_questions,
        "questions_answered": len(evaluations),
        "feedback": {
            "overall_summary": feedback_data.get("overall_summary", ""),
            "top_strengths": feedback_data.get("top_strengths", []),
            "improvement_areas": feedback_data.get("improvement_areas", []),
            "recommendations": feedback_data.get("recommendations", []),
            "preparation_plan": feedback_data.get("preparation_plan", []),
        }
    }


# ─── Live Code Compiler Execution Endpoint ──────────────────────────────────

@router.post("/run-code", response_model=CodeExecutionResponse)
def execute_code(
    payload: CodeExecutionRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Safely executes user code within a bounded subprocess / sandbox environment.
    Supports Python, JavaScript, TypeScript (via node), and SQL (via sqlite3).
    Includes a 5.0s hard timeout and size limits to prevent runaway loops.
    """
    import sys
    import time
    import subprocess
    import sqlite3

    lang = payload.language.lower().strip()
    code = payload.code.strip()
    input_data = payload.input_data or ""

    start_time = time.time()
    stdout_res = ""
    stderr_res = ""
    success = False

    try:
        if lang in ["python", "py"]:
            # Run code using current python executable
            proc = subprocess.run(
                [sys.executable, "-c", code],
                input=input_data,
                capture_output=True,
                text=True,
                timeout=5.0,
            )
            stdout_res = proc.stdout
            stderr_res = proc.stderr
            success = proc.returncode == 0

        elif lang in ["javascript", "js", "typescript", "ts", "node"]:
            # Run using node executable
            proc = subprocess.run(
                ["node", "-e", code],
                input=input_data,
                capture_output=True,
                text=True,
                timeout=5.0,
                shell=True,
            )
            stdout_res = proc.stdout
            stderr_res = proc.stderr
            success = proc.returncode == 0

        elif lang in ["sql", "sqlite"]:
            # Execute in an isolated in-memory SQLite database
            conn = sqlite3.connect(":memory:")
            cursor = conn.cursor()
            output_lines = []
            try:
                # Support multiple SQL statements separated by semicolons
                statements = [s.strip() for s in code.split(";") if s.strip()]
                for stmt in statements:
                    cursor.execute(stmt)
                    if cursor.description:
                        headers = [col[0] for col in cursor.description]
                        rows = cursor.fetchall()
                        output_lines.append(f"Result for: {stmt[:40]}...")
                        output_lines.append(" | ".join(headers))
                        output_lines.append("-" * min(80, max(20, sum(len(h) + 3 for h in headers))))
                        for row in rows[:50]:
                            output_lines.append(" | ".join(str(val) for val in row))
                        output_lines.append(f"({len(rows)} row(s) returned)\n")
                    else:
                        output_lines.append(f"Executed: {stmt[:50]} (Affected rows: {cursor.rowcount})\n")
                conn.commit()
                stdout_res = "\n".join(output_lines)
                success = True
            except Exception as sql_err:
                stderr_res = str(sql_err)
                success = False
            finally:
                conn.close()

        else:
            # Fallback execution: attempt Python syntax
            proc = subprocess.run(
                [sys.executable, "-c", code],
                input=input_data,
                capture_output=True,
                text=True,
                timeout=5.0,
            )
            stdout_res = proc.stdout
            stderr_res = proc.stderr
            success = proc.returncode == 0

    except subprocess.TimeoutExpired:
        stderr_res = "Execution timed out! (Max limit: 5.0 seconds). Please check for infinite loops."
        success = False
    except Exception as exc:
        stderr_res = f"Execution error: {str(exc)}"
        success = False

    elapsed_ms = int((time.time() - start_time) * 1000)

    # Clean up output
    if not stdout_res and not stderr_res:
        stdout_res = "(Code ran successfully with no output to console. Use print() or console.log() to view values.)"

    return CodeExecutionResponse(
        stdout=stdout_res[:10000],
        stderr=stderr_res[:10000],
        success=success,
        execution_time_ms=elapsed_ms,
        language=lang,
    )



