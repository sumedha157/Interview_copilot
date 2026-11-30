"""Evaluation and feedback retrieval endpoints."""
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, get_current_user
from app.models.models import User, InterviewSession, AnswerEvaluation, InterviewFeedback

router = APIRouter()


def _parse_json(value, default=None):
    if not value:
        return default
    try:
        return json.loads(value)
    except (json.JSONDecodeError, TypeError):
        return default


@router.get("/evaluations/{interview_id}")
def get_evaluations(
    interview_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all answer evaluations for an interview session."""
    session = db.query(InterviewSession).filter(
        InterviewSession.id == interview_id,
        InterviewSession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    evaluations = []
    for question in session.questions:
        if question.evaluation:
            ev = question.evaluation
            evaluations.append({
                "question_id": question.id,
                "question_text": question.question_text,
                "question_type": question.question_type,
                "order_index": question.order_index,
                "answer_text": question.answer.answer_text if question.answer else None,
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
                "evaluated_at": ev.evaluated_at,
            })

    return {
        "session_id": interview_id,
        "evaluations": evaluations,
        "summary": {
            "total_evaluated": len(evaluations),
            "avg_overall": round(
                sum(e["overall_score"] for e in evaluations) / len(evaluations), 1
            ) if evaluations else 0,
            "avg_technical": round(
                sum(e["technical_score"] for e in evaluations) / len(evaluations), 1
            ) if evaluations else 0,
        }
    }


@router.get("/feedback/{interview_id}")
def get_feedback(
    interview_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get comprehensive feedback for an interview session."""
    session = db.query(InterviewSession).filter(
        InterviewSession.id == interview_id,
        InterviewSession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    if not session.feedback:
        raise HTTPException(status_code=404, detail="Feedback not yet generated. Complete the interview first.")

    fb = session.feedback
    return {
        "session_id": interview_id,
        "overall_summary": fb.overall_summary,
        "top_strengths": _parse_json(fb.top_strengths, []),
        "improvement_areas": _parse_json(fb.improvement_areas, []),
        "recommendations": _parse_json(fb.recommendations, []),
        "preparation_plan": _parse_json(fb.preparation_plan, []),
        "generated_at": fb.generated_at,
    }
