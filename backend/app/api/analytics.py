"""Analytics and performance dashboard endpoints."""
import json
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.dependencies import get_db, get_current_user
from app.models.models import (
    User, InterviewSession, AnswerEvaluation,
    InterviewFeedback, UserProgress, InterviewQuestion
)

router = APIRouter()


def _parse_json(value, default=None):
    if not value:
        return default
    try:
        return json.loads(value)
    except (json.JSONDecodeError, TypeError):
        return default


@router.get("/dashboard")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get dashboard statistics for the current user."""
    # All completed sessions
    completed_sessions = db.query(InterviewSession).filter(
        InterviewSession.user_id == current_user.id,
        InterviewSession.status == "completed"
    ).order_by(InterviewSession.completed_at.desc()).all()

    total_interviews = len(completed_sessions)
    avg_score = 0.0
    highest_score = 0.0

    if completed_sessions:
        scores = [s.overall_score for s in completed_sessions if s.overall_score is not None]
        if scores:
            avg_score = round(sum(scores) / len(scores), 1)
            highest_score = round(max(scores), 1)

    # This week's interviews
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    interviews_this_week = sum(
        1 for s in completed_sessions
        if s.completed_at and s.completed_at.replace(tzinfo=timezone.utc) >= week_ago
        if hasattr(s.completed_at, 'tzinfo')
    )
    # Simpler count
    interviews_this_week = db.query(InterviewSession).filter(
        InterviewSession.user_id == current_user.id,
        InterviewSession.status == "completed",
        InterviewSession.completed_at >= week_ago.replace(tzinfo=None)
    ).count()

    # Total questions answered
    total_questions = db.query(AnswerEvaluation).join(
        InterviewSession, AnswerEvaluation.session_id == InterviewSession.id
    ).filter(
        InterviewSession.user_id == current_user.id
    ).count()

    # Most practiced category
    category_counts = defaultdict(int)
    for s in completed_sessions:
        category_counts[s.category] += 1
    most_practiced = max(category_counts, key=category_counts.get) if category_counts else None

    # Recent sessions (last 5)
    recent_sessions = []
    for s in completed_sessions[:5]:
        recent_sessions.append({
            "id": s.id,
            "job_role": s.job_role,
            "category": s.category,
            "difficulty": s.difficulty,
            "overall_score": s.overall_score,
            "total_questions": s.total_questions,
            "completed_at": s.completed_at,
            "status": s.status,
        })

    return {
        "total_interviews": total_interviews,
        "avg_score": avg_score,
        "highest_score": highest_score,
        "interviews_this_week": interviews_this_week,
        "total_questions_answered": total_questions,
        "most_practiced_category": most_practiced,
        "recent_sessions": recent_sessions,
    }


@router.get("/performance")
def get_performance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get detailed performance analytics."""
    completed_sessions = db.query(InterviewSession).filter(
        InterviewSession.user_id == current_user.id,
        InterviewSession.status == "completed"
    ).order_by(InterviewSession.completed_at).all()

    # 1. Trend data (score over time)
    trend_data = []
    for s in completed_sessions:
        if s.overall_score is not None and s.completed_at:
            trend_data.append({
                "date": s.completed_at.strftime("%Y-%m-%d") if s.completed_at else "",
                "score": s.overall_score,
                "category": s.category,
                "job_role": s.job_role,
            })

    # 2. Category comparison
    category_scores = defaultdict(list)
    for s in completed_sessions:
        if s.overall_score is not None:
            category_scores[s.category].append(s.overall_score)

    category_data = []
    for cat, scores in category_scores.items():
        category_data.append({
            "category": cat,
            "avg_score": round(sum(scores) / len(scores), 1),
            "count": len(scores),
        })

    # 3. Skill-wise performance from evaluations
    all_evaluations = db.query(AnswerEvaluation).join(
        InterviewSession, AnswerEvaluation.session_id == InterviewSession.id
    ).filter(
        InterviewSession.user_id == current_user.id,
        InterviewSession.status == "completed"
    ).all()

    skill_scores = []
    if all_evaluations:
        avg_tech = round(sum(e.technical_score for e in all_evaluations) / len(all_evaluations), 1)
        avg_rel = round(sum(e.relevance_score for e in all_evaluations) / len(all_evaluations), 1)
        avg_clar = round(sum(e.clarity_score for e in all_evaluations) / len(all_evaluations), 1)
        avg_depth = round(sum(e.depth_score for e in all_evaluations) / len(all_evaluations), 1)
        avg_comm = round(sum(e.communication_score for e in all_evaluations) / len(all_evaluations), 1)

        skill_scores = [
            {"skill": "Technical Knowledge", "score": avg_tech},
            {"skill": "Relevance", "score": avg_rel},
            {"skill": "Clarity", "score": avg_clar},
            {"skill": "Depth", "score": avg_depth},
            {"skill": "Communication", "score": avg_comm},
        ]

    # 4. Score distribution
    score_ranges = {"0-4": 0, "4-6": 0, "6-7": 0, "7-8": 0, "8-9": 0, "9-10": 0}
    for s in completed_sessions:
        if s.overall_score is not None:
            score = s.overall_score
            if score < 4:
                score_ranges["0-4"] += 1
            elif score < 6:
                score_ranges["4-6"] += 1
            elif score < 7:
                score_ranges["6-7"] += 1
            elif score < 8:
                score_ranges["7-8"] += 1
            elif score < 9:
                score_ranges["8-9"] += 1
            else:
                score_ranges["9-10"] += 1

    score_distribution = [{"range": k, "count": v} for k, v in score_ranges.items()]

    # 5. Weak and strong topics from feedback
    all_improvements = []
    all_strengths = []
    for s in completed_sessions:
        if s.feedback:
            improvements = _parse_json(s.feedback.improvement_areas, [])
            strengths = _parse_json(s.feedback.top_strengths, [])
            all_improvements.extend(improvements[:2])
            all_strengths.extend(strengths[:2])

    # Deduplicate
    weak_topics = list(dict.fromkeys(all_improvements))[:8]
    strong_topics = list(dict.fromkeys(all_strengths))[:8]

    # 6. Personalized recommendations
    recommendations = []
    if all_evaluations:
        avg_overall = sum(e.overall_score for e in all_evaluations) / len(all_evaluations)
        if avg_overall < 6:
            recommendations.append("Focus on fundamentals - review core concepts for your target role")
        if skill_scores:
            min_skill = min(skill_scores, key=lambda x: x["score"])
            if min_skill["score"] < 7:
                recommendations.append(f"Improve your {min_skill['skill']} - this is your lowest scoring area")
    if weak_topics:
        recommendations.append(f"Study these weak areas: {', '.join(weak_topics[:3])}")
    recommendations.append("Practice daily - consistency is key to interview success")

    # 7. Progress from UserProgress table
    progress_records = db.query(UserProgress).filter(
        UserProgress.user_id == current_user.id
    ).order_by(UserProgress.date).all()

    progress_trend = [
        {"date": p.date, "avg_score": p.avg_score, "count": p.interviews_count}
        for p in progress_records
    ]

    return {
        "trend_data": trend_data,
        "category_scores": category_data,
        "skill_scores": skill_scores,
        "score_distribution": score_distribution,
        "weak_topics": weak_topics,
        "strong_topics": strong_topics,
        "recommendations": recommendations,
        "progress_trend": progress_trend,
    }
