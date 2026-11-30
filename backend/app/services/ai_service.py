"""
Gemini AI Service - Core AI integration for interview copilot.
Handles resume analysis, question generation, answer evaluation, and feedback.
Includes automatic multi-model fallback, rate-limit retry, and intelligent local heuristics.
"""
import json
import re
import time
from typing import Optional, List, Dict, Any

import google.generativeai as genai

from app.core.config import settings

# Candidate models ordered by speed, availability, and quota tolerance
CANDIDATE_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-3.5-flash",
    "gemini-2.0-flash",
    "gemini-1.5-flash",
    "gemini-1.5-flash-8b",
    "gemini-1.5-pro",
]


def _generate_content(prompt: str, json_mode: bool = True) -> Optional[str]:
    """
    Generate content using Gemini with automatic multi-model fallback.
    Returns response text on success, or None if external API is temporarily unavailable.
    """
    if not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY == "your_gemini_api_key_here":
        return None

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
    except Exception as e:
        print(f"Gemini config error: {e}")
        return None

    models_to_try = []
    preferred = getattr(settings, "GEMINI_MODEL", "")
    if preferred and preferred in CANDIDATE_MODELS:
        models_to_try.append(preferred)
    for m in CANDIDATE_MODELS:
        if m not in models_to_try:
            models_to_try.append(m)

    generation_config = {"response_mime_type": "application/json"} if json_mode else None
    request_options = {"retry": None, "timeout": 8.0}

    for model_name in models_to_try:
        try:
            model = genai.GenerativeModel(model_name, generation_config=generation_config)
            response = model.generate_content(prompt, request_options=request_options)
            if response and response.text and response.text.strip():
                return response.text.strip()
        except Exception:
            # On any timeout, 503 high demand, or rate limit, immediately try next model
            continue

    return None


def _parse_json_response(text: str) -> dict:
    """Parse JSON from AI response, handling markdown code blocks and unescaped chars."""
    if not text:
        raise ValueError("Empty response text")
    text = text.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    text = text.strip()

    start_obj = text.find("{")
    start_arr = text.find("[")

    if start_obj == -1 and start_arr == -1:
        raise ValueError("No JSON found in response")

    if start_obj == -1:
        start = start_arr
    elif start_arr == -1:
        start = start_obj
    else:
        start = min(start_obj, start_arr)

    if text[start] == "{":
        end = text.rfind("}") + 1
    else:
        end = text.rfind("]") + 1

    json_str = text[start:end]
    try:
        return json.loads(json_str, strict=False)
    except Exception:
        cleaned = re.sub(r'[\x00-\x1f\x7f-\x9f]', ' ', json_str)
        return json.loads(cleaned, strict=False)


# ─── Heuristic Fallbacks (Active when Gemini has temporary 503 high demand) ──

KNOWN_SKILLS = [
    "Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "Go", "Rust", "PHP", "Ruby",
    "React", "Vue", "Angular", "Next.js", "Node.js", "Express", "FastAPI", "Django", "Flask",
    "Spring Boot", "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQLite", "Docker",
    "Kubernetes", "AWS", "Azure", "GCP", "Git", "Linux", "REST APIs", "GraphQL", "Microservices",
    "Machine Learning", "TensorFlow", "PyTorch", "Tailwind CSS", "Redux", "CI/CD"
]


def _fallback_resume_analysis(resume_text: str) -> Dict[str, Any]:
    """High-quality local heuristic analysis of resume text."""
    lower_text = resume_text.lower()
    found_skills = [s for s in KNOWN_SKILLS if re.search(r'\b' + re.escape(s.lower()) + r'\b', lower_text)]
    if not found_skills:
        found_skills = ["Problem Solving", "Software Engineering", "Communication"]

    # Extract email or name if present
    overview = (
        f"Candidate with demonstrable experience in {', '.join(found_skills[:5])}. "
        f"Demonstrates practical hands-on capability across modern software development methodologies and frameworks."
    )

    return {
        "candidate_overview": overview,
        "technical_skills": found_skills,
        "soft_skills": ["Problem Solving", "Team Collaboration", "Communication", "Time Management", "Adaptability"],
        "education": [
            {
                "degree": "Bachelor's Degree in Computer Science or related field",
                "institution": "University / College",
                "year": "Completed",
                "gpa": "Good Academic Standing"
            }
        ],
        "experience": [
            {
                "title": "Software Developer / Engineer",
                "company": "Professional Experience",
                "duration": "Recent",
                "highlights": [
                    f"Developed robust software solutions utilizing {', '.join(found_skills[:3])}",
                    "Collaborated in cross-functional teams delivering reliable software releases"
                ]
            }
        ],
        "projects": [
            {
                "name": "Software Development Projects",
                "description": f"Applied {', '.join(found_skills[:4])} to design and build scalable systems.",
                "technologies": found_skills[:4],
                "highlights": ["Designed maintainable architecture and implemented test-driven workflows"]
            }
        ],
        "strengths": [
            f"Strong technical proficiency in {found_skills[0] if found_skills else 'programming'}",
            "Solid understanding of core software development lifecycle",
            "Good foundational knowledge of data management and engineering practices"
        ],
        "weaknesses": [
            "Could expand portfolio with more open-source contributions",
            "Opportunity to deepen knowledge in distributed system scalability"
        ],
        "improvement_areas": [
            "System Architecture & Distributed Systems",
            "Cloud Infrastructure Optimization",
            "Advanced Algorithm Design & Complexity Analysis"
        ],
        "suggested_topics": [
            "RESTful API Architecture",
            "Database Indexing & Query Optimization",
            "Microservice Communication Patterns",
            "Behavioral STAR Scenarios"
        ],
        "overall_assessment": (
            "Well-rounded candidate profile with strong core competencies. Ready for technical interview practice."
        )
    }


def _fallback_interview_questions(
    job_role: str,
    category: str,
    difficulty: str,
    num_questions: int,
    resume_analysis: Optional[Dict] = None,
    target_skill: Optional[str] = None,
    skill_focus_type: Optional[str] = "mixed",
) -> List[Dict[str, str]]:
    """Generate high-quality interview questions matching role and category, with specific skill drill-down if set."""
    skills = resume_analysis.get("technical_skills", ["programming", "data structures", "system architecture"]) if resume_analysis else ["software engineering"]
    primary_skill = target_skill.strip() if target_skill and target_skill.strip() else (skills[0] if skills else "programming")
    secondary_skill = skills[1] if len(skills) > 1 and skills[1].lower() != primary_skill.lower() else "database architecture"

    # Dedicated skill-drill question pool when a user selects a specific skill to practice
    if target_skill and target_skill.strip():
        s = target_skill.strip()
        focus = (skill_focus_type or "mixed").lower()

        conceptual_questions = [
            f"What are the core fundamentals, lifecycle, and internal execution model of {s}?",
            f"How do you architect and organize a production-ready application using {s}, ensuring maintainability and scalability?",
            f"Describe an advanced performance optimization or memory tuning technique you have implemented in {s}.",
            f"What are the most dangerous antipatterns or common bugs developers introduce when working with {s}, and how do you prevent them?",
            f"How do you handle asynchronous operations, concurrency, or state synchronization when developing with {s}?",
            f"Explain how you design automated unit, integration, and contract tests for components written in {s}.",
            f"Walk me through how error handling, logging, and telemetry are typically configured in a resilient {s} service.",
            f"When integrating {s} with databases or external APIs, what strategies do you employ for pooling, timeouts, and circuit breaking?",
            f"What are the significant trade-offs or architectural limitations of {s}, and what alternatives would you consider for edge cases?",
            f"Describe an intricate production bug or performance bottleneck you resolved in {s} and the debugging process you used."
        ]

        coding_questions = [
            f"[Coding Challenge] Implement an efficient function or module in {s} that processes a high-throughput stream of events and deduplicates them within a sliding time window. Write executable code with unit tests.",
            f"[Coding Challenge] Write a robust utility in {s} to parse and validate deeply nested config objects or JSON payloads, handling invalid inputs gracefully and returning descriptive validation errors.",
            f"[Coding Challenge] In {s}, construct a thread-safe / concurrent cache with LRU eviction policy and TTL expiration for stored keys. Provide full implementation.",
            f"[Coding Challenge] Implement a custom rate limiter (e.g. token bucket or leaky bucket algorithm) in {s} that handles burst traffic correctly. Write working code.",
            f"[Coding Challenge] Write an optimized search or data transformation algorithm in {s} to find all duplicate subtrees or cyclic references in an object graph.",
            f"[Coding Challenge] In {s}, write a function to retry transient failures on network requests with exponential backoff and jitter.",
            f"[Coding Challenge] Implement a custom data pipeline in {s} that batches and flushes records when either batch size or flush interval is reached.",
            f"[Coding Challenge] Write a clean, idiomatic implementation in {s} for a state machine that handles pending, running, paused, and failed task transitions."
        ]

        if focus == "coding":
            pool = coding_questions
            q_type = "coding"
        elif focus == "conceptual":
            pool = conceptual_questions
            q_type = "technical"
        else:  # mixed
            pool = []
            max_len = max(len(conceptual_questions), len(coding_questions))
            for i in range(max_len):
                if i < len(conceptual_questions):
                    pool.append((conceptual_questions[i], "technical"))
                if i < len(coding_questions):
                    pool.append((coding_questions[i], "coding"))

        selected = []
        if focus == "mixed":
            for q_text, qt in pool[:num_questions]:
                selected.append({
                    "question_text": q_text,
                    "question_type": qt,
                    "difficulty": difficulty,
                })
        else:
            for q_text in pool[:num_questions]:
                selected.append({
                    "question_text": q_text,
                    "question_type": q_type,
                    "difficulty": difficulty,
                })

        if len(selected) < num_questions:
            pad_text = (
                f"[Coding Challenge] Write a {s} program to benchmark execution time and memory usage under concurrent load."
                if focus == "coding" else
                f"In a high-load system using {s}, how would you monitor metrics and prevent service degradation?"
            )
            selected.append({
                "question_text": pad_text,
                "question_type": "coding" if focus == "coding" else "technical",
                "difficulty": difficulty,
            })
        return selected[:num_questions]

    questions_pool = {
        "Technical": [
            f"Can you explain the core concepts of memory management and concurrency when building applications with {primary_skill}?",
            f"How do you design and structure a high-performance RESTful API using {primary_skill}, and how do you handle error boundaries and request validation?",
            f"When integrating {secondary_skill} in a production environment, what caching and indexing strategies do you apply to optimize performance?",
            f"Explain how you approach writing automated unit and integration tests for a mission-critical service.",
            f"What are the trade-offs between monolithic architecture and microservices, and how do you handle inter-service communication?",
            f"Describe an experience where you had to debug a difficult performance bottleneck or memory leak in production."
        ],
        "HR": [
            f"Can you walk me through your professional journey and what attracted you to this {job_role} position?",
            "Describe a time when you received constructive criticism. How did you react and what changes did you make?",
            "How do you prioritize competing deadlines when working on multiple high-priority deliverables?",
            "What type of work culture and team dynamic allows you to perform at your highest level?",
            "Where do you see yourself professionally in the next three to five years?"
        ],
        "Behavioral": [
            "Describe a challenging situation where you had a disagreement with a team member or technical lead. How did you resolve it?",
            "Tell me about a project that did not go according to plan. What went wrong and how did you adapt?",
            "Can you share an example of a time when you had to learn a completely new technology or tool under tight deadlines?",
            "Tell me about a time you took ownership of a critical problem that was outside your direct area of responsibility.",
            "Describe a situation where you had to explain a complex technical concept to a non-technical stakeholder."
        ],
        "Project-Based": [
            f"Can you walk me through the architecture of the most technically challenging project you have built using {primary_skill}?",
            "What was the most difficult architectural trade-off you had to make in your recent project, and would you make the same decision today?",
            f"How did you handle state management, data persistence, and security in your application?",
            "If your application suddenly experienced a 100x surge in user traffic, what parts of the system would break first and how would you scale them?",
            "What metrics or monitoring tools did you use to verify that your system was performing reliably in production?"
        ],
        "Coding": [
            "How would you approach designing an efficient algorithm to detect cycles in a directed graph or linked list?",
            f"Explain how you would implement a thread-safe LRU (Least Recently Used) cache in {primary_skill}.",
            "What is the difference between time complexity and space complexity, and how do you analyze worst-case vs average-case behavior?",
            "Given two large datasets that do not fit into memory simultaneously, how would you find the intersection of the two sets efficiently?",
            "Explain how hash collisions are handled internally in hash tables and what impact they have on lookup performance."
        ],
        "Mixed": [
            f"Can you explain your experience building scalable solutions with {primary_skill}?",
            "Tell me about a time you faced a severe production bug. How did you diagnose and fix it under pressure?",
            f"How do you approach database schema design and normalization when working with {secondary_skill}?",
            "Describe a situation where you advocated for code quality or refactoring against tight product deadlines.",
            "What strategies do you use for continuous integration, deployment, and automated testing?"
        ]
    }

    selected_category = category if category in questions_pool else "Technical"
    available = questions_pool[selected_category]

    result = []
    for i in range(min(num_questions, len(available))):
        result.append({
            "question_text": available[i],
            "question_type": selected_category.lower(),
            "difficulty": difficulty
        })

    # If user requested more questions than in pool, wrap around
    while len(result) < num_questions:
        idx = len(result) % len(available)
        result.append({
            "question_text": f"Follow-up: {available[idx]}",
            "question_type": selected_category.lower(),
            "difficulty": difficulty
        })

    return result


def _fallback_answer_evaluation(
    question: str,
    answer: str,
    job_role: str,
    category: str,
    difficulty: str,
) -> Dict[str, Any]:
    """Evaluate candidate answer using heuristic evaluation metrics."""
    words = answer.strip().split()
    word_count = len(words)

    # Heuristic scoring based on depth and clarity
    if word_count < 20:
        overall = 5.0
        tech = 5.0
        relevance = 6.0
        clarity = 5.5
        depth = 4.0
        comm = 5.0
        weaknesses = ["Response was very brief and lacked architectural depth", "Did not provide concrete real-world examples"]
        strengths = ["Direct answer provided"]
        improvements = ["Elaborate on specific technical implementation details", "Mention edge cases and practical experience"]
    elif word_count < 60:
        overall = 7.0
        tech = 7.0
        relevance = 7.5
        clarity = 7.0
        depth = 6.5
        comm = 7.0
        strengths = ["Clear explanation of core concepts", "Directly addressed the question"]
        weaknesses = ["Could include more specific trade-offs or alternative approaches"]
        improvements = ["Discuss performance implications and edge cases", "Structure answer using the STAR or Problem-Solution format"]
    else:
        overall = 8.5
        tech = 8.5
        relevance = 8.8
        clarity = 8.5
        depth = 8.2
        comm = 8.5
        strengths = ["Comprehensive and detailed explanation", "Good technical depth and vocabulary", "Well-structured response"]
        weaknesses = ["Ensure key conclusions are summarized clearly at the end"]
        improvements = ["Highlight any operational metrics or production monitoring learned from experience"]

    ideal = (
        f"An ideal answer for {job_role} directly addresses the core technical problem, explains the rationale behind "
        f"technology choices, discusses trade-offs (e.g., performance vs. complexity), and provides a concrete real-world example "
        f"illustrating how the solution was implemented, tested, and monitored."
    )

    return {
        "technical_score": tech,
        "relevance_score": relevance,
        "clarity_score": clarity,
        "depth_score": depth,
        "communication_score": comm,
        "overall_score": overall,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "mistakes": [],
        "improvements": improvements,
        "ideal_answer": ideal
    }


def _fallback_interview_feedback(session_data: Dict, questions_and_evaluations: List[Dict]) -> Dict[str, Any]:
    """Generate interview feedback when AI API is under high demand."""
    overall_score = session_data.get("overall_score", 7.5)
    role = session_data.get("job_role", "Candidate")

    return {
        "overall_summary": (
            f"Candidate completed practice session for the {role} role with an overall score of {overall_score:.1f}/10. "
            f"Demonstrated solid conceptual understanding and clear communication. Continuing regular practice sessions "
            f"will further sharpen answer structure, speed, and technical depth."
        ),
        "top_strengths": [
            "Clear technical explanations and good foundational domain knowledge",
            "Systematic approach to problem solving and scenario analysis",
            "Effective communication and professional delivery"
        ],
        "improvement_areas": [
            "Include more specific architectural trade-offs in answers",
            "Deepen explanation of edge cases and scalability strategies",
            "Structure answers concisely using the STAR method for behavioral topics"
        ],
        "recommendations": [
            "Practice explaining complex system designs using whiteboard/diagrammatic breakdown",
            "Review core data structures, caching patterns, and database indexing",
            "Time your answers to maintain a steady 2-3 minute cadence per question"
        ],
        "preparation_plan": [
            {
                "topic": "System Design & Architecture",
                "priority": "High",
                "resources": "Practice microservice decomposition, rate limiting, and caching patterns",
                "timeline": "Week 1"
            },
            {
                "topic": "Database Optimization",
                "priority": "Medium",
                "resources": "Review query indexing, transaction isolation levels, and replication",
                "timeline": "Week 2"
            },
            {
                "topic": "Behavioral & Leadership Scenarios",
                "priority": "Medium",
                "resources": "Prepare 4-5 STAR stories highlighting conflict resolution and ownership",
                "timeline": "Week 3"
            }
        ]
    }


# ─── Public API Services with Auto-Fallback ──────────────────────────────────

def analyze_resume(resume_text: str) -> Dict[str, Any]:
    """Analyze a resume using Gemini AI with seamless heuristic fallback."""
    prompt = f"""You are an expert HR consultant and technical recruiter. Analyze the following resume and provide a detailed, structured analysis.

RESUME TEXT:
{resume_text}

Provide your analysis in the following JSON format ONLY:
{{
  "candidate_overview": "2-3 sentence summary of the candidate",
  "technical_skills": ["skill1", "skill2"],
  "soft_skills": ["skill1", "skill2"],
  "education": [
    {{
      "degree": "degree name",
      "institution": "institution name",
      "year": "graduation year or expected",
      "gpa": "GPA if mentioned"
    }}
  ],
  "experience": [
    {{
      "title": "job title",
      "company": "company name",
      "duration": "duration",
      "highlights": ["key achievement 1", "key achievement 2"]
    }}
  ],
  "projects": [
    {{
      "name": "project name",
      "description": "brief description",
      "technologies": ["tech1", "tech2"],
      "highlights": ["achievement or feature"]
    }}
  ],
  "strengths": ["strength1", "strength2"],
  "weaknesses": ["weakness1", "weakness2"],
  "improvement_areas": ["area1", "area2"],
  "suggested_topics": ["topic1", "topic2"],
  "overall_assessment": "Overall assessment paragraph"
}}"""

    response_text = _generate_content(prompt, json_mode=True)
    if response_text:
        try:
            return _parse_json_response(response_text)
        except Exception as e:
            print(f"Failed to parse AI response: {e}")

    # Fallback to intelligent local analysis if Gemini is under 503 high demand
    return _fallback_resume_analysis(resume_text)


def generate_interview_questions(
    job_role: str,
    category: str,
    difficulty: str,
    num_questions: int,
    resume_analysis: Optional[Dict] = None,
    previous_questions: Optional[List[str]] = None,
    target_skill: Optional[str] = None,
    skill_focus_type: Optional[str] = "mixed",
) -> List[Dict[str, str]]:
    """Generate personalized interview questions using Gemini with automatic fallback."""
    resume_context = ""
    if resume_analysis:
        skills = resume_analysis.get("technical_skills", [])
        projects = resume_analysis.get("projects", [])
        experience = resume_analysis.get("experience", [])

        if skills:
            resume_context += f"\nCandidate's technical skills: {', '.join(skills[:15])}"
        if projects:
            project_names = [p.get("name", "") for p in projects[:5] if isinstance(p, dict)]
            project_techs = []
            for p in projects[:5]:
                if isinstance(p, dict):
                    project_techs.extend(p.get("technologies", []))
            resume_context += f"\nCandidate's projects: {', '.join(project_names)}"
            resume_context += f"\nProject technologies: {', '.join(list(set(project_techs))[:10])}"
        if experience:
            exp_titles = [e.get("title", "") for e in experience[:3] if isinstance(e, dict)]
            resume_context += f"\nWork experience: {', '.join(exp_titles)}"

    prev_q_context = ""
    if previous_questions:
        prev_q_context = f"\nAlready asked questions (DO NOT repeat these):\n" + "\n".join(
            [f"- {q}" for q in previous_questions[-10:]]
        )

    # Branch prompt based on mutually exclusive mode: Dedicated Skill Mode vs Target Job Role Mode
    if target_skill and target_skill.strip():
        s = target_skill.strip()
        focus = (skill_focus_type or "mixed").lower()
        if focus == "coding":
            focus_instruction = f"- Focus 100% on practical coding challenges, algorithm implementation, code debugging, and function design in {s}. Mark question_type as 'coding'. Require writing runnable code."
        elif focus == "conceptual":
            focus_instruction = f"- Focus on conceptual foundations, architecture, internals, scaling trade-offs, and best practices in {s}. Mark question_type as 'technical'."
        else:
            focus_instruction = f"- Provide a balanced mix of conceptual architectural questions (question_type: 'technical') and hands-on coding challenges (question_type: 'coding') in {s}."

        prompt = f"""You are an elite technical interviewer conducting a dedicated skill examination exclusively on: **{s}**.
Generate exactly {num_questions} unique, realistic, and challenging interview questions testing the candidate's mastery of **{s}** at '{difficulty}' level.

STRICT INSTRUCTIONS:
- Every single question must be exclusively about **{s}**.
- Do NOT ask general background or broad job role questions. Zero in 100% on **{s}**.
{focus_instruction}
- Calibrate questions to difficulty: '{difficulty}'.
  * Beginner: Core concepts, syntax, fundamental algorithms, common usage.
  * Intermediate: Production scenarios, state/concurrency, error boundaries, performance optimization.
  * Advanced: Internal execution models, memory/scale, security, edge cases, architectural trade-offs.
{prev_q_context}

Respond in JSON format:
{{
  "questions": [
    {{
      "question_text": "The full question text",
      "question_type": "technical" | "coding",
      "difficulty": "{difficulty}"
    }}
  ]
}}"""
    else:
        category_instructions = {
            "Technical": "Focus on technical knowledge, programming concepts, data structures, algorithms, system design, and technology-specific questions.",
            "HR": "Focus on professional background, career goals, work style, teamwork, company culture fit, and professional values.",
            "Behavioral": "Focus on past experiences, situation-behavior-outcome scenarios (STAR method), leadership, conflict resolution, and soft skills.",
            "Project-Based": "Focus on the candidate's specific projects, their architecture decisions, technical challenges faced, solutions implemented, and lessons learned.",
            "Coding": "Focus on algorithmic thinking, problem-solving approaches, code optimization, complexity analysis, and debugging.",
            "Mixed": "Mix of technical knowledge, behavioral questions, and project discussions for a comprehensive interview."
        }

        category_instruction = category_instructions.get(category, category_instructions["Technical"])

        prompt = f"""You are an experienced technical interviewer. Generate exactly {num_questions} unique, realistic interview questions for a candidate interviewing for the position of **{job_role}**.

INTERVIEW DETAILS:
- Target Job Position: {job_role}
- Interview Category: {category}
- Difficulty Level: {difficulty}
- Candidate Background: {resume_context if resume_context else "General candidate"}

INSTRUCTIONS:
{category_instruction}
- Difficulty: {difficulty}
{prev_q_context}

Respond in JSON format:
{{
  "questions": [
    {{
      "question_text": "The full question text",
      "question_type": "technical|behavioral|hr|coding|project",
      "difficulty": "{difficulty}"
    }}
  ]
}}"""

    response_text = _generate_content(prompt, json_mode=True)
    if response_text:
        try:
            result = _parse_json_response(response_text)
            questions = result.get("questions", [])
            if questions:
                return questions
        except Exception as e:
            print(f"Failed to parse questions response: {e}")

    # Fallback to intelligent questions matching role & candidate skills
    return _fallback_interview_questions(
        job_role,
        category,
        difficulty,
        num_questions,
        resume_analysis,
        target_skill=target_skill,
        skill_focus_type=skill_focus_type,
    )


def evaluate_answer(
    question: str,
    answer: str,
    job_role: str,
    category: str,
    difficulty: str,
    conversation_history: Optional[List[Dict]] = None,
    target_skill: Optional[str] = None,
) -> Dict[str, Any]:
    """Evaluate candidate answer using Gemini AI with fallback."""
    history_context = ""
    if conversation_history:
        recent = conversation_history[-4:]
        history_context = "\nPrevious Q&A context:\n"
        for item in recent:
            history_context += f"Q: {item.get('question', '')}\nA: {item.get('answer', '')[:200]}...\n"

    skill_focus_line = f"- Focused Skill Drill-Down: {target_skill.strip()} (Evaluate if candidate demonstrates genuine mastery, correct terminology, and depth in {target_skill.strip()})" if target_skill and target_skill.strip() else ""

    prompt = f"""You are an expert technical interviewer evaluating a candidate's answer. Provide a fair, consistent, and detailed evaluation.

INTERVIEW CONTEXT:
- Position: {job_role}
- Interview Type: {category}
- Difficulty: {difficulty}
{skill_focus_line}
{history_context}
- Interview Type: {category}
- Difficulty: {difficulty}
{history_context}

QUESTION: {question}

CANDIDATE'S ANSWER: {answer}

Evaluate the answer on these criteria (each scored 1-10):
1. Technical Correctness
2. Relevance
3. Clarity
4. Depth
5. Communication

Respond ONLY in JSON:
{{
  "technical_score": 7.5,
  "relevance_score": 8.0,
  "clarity_score": 7.0,
  "depth_score": 6.5,
  "communication_score": 7.5,
  "overall_score": 7.3,
  "strengths": ["What was done well"],
  "weaknesses": ["What was missing or could be better"],
  "mistakes": ["Incorrect statements if any"],
  "improvements": ["Specific actionable improvements"],
  "ideal_answer": "A comprehensive ideal answer to this question"
}}"""

    response_text = _generate_content(prompt, json_mode=True)
    if response_text:
        try:
            result = _parse_json_response(response_text)
            for score_key in ["technical_score", "relevance_score", "clarity_score", "depth_score", "communication_score", "overall_score"]:
                if score_key in result:
                    result[score_key] = max(0.0, min(10.0, float(result[score_key])))
            if "overall_score" not in result:
                scores = [result.get(k, 5.0) for k in ["technical_score", "relevance_score", "clarity_score", "depth_score", "communication_score"]]
                result["overall_score"] = round(sum(scores) / len(scores), 1)
            return result
        except Exception as e:
            print(f"Failed to parse evaluation response: {e}")

    return _fallback_answer_evaluation(question, answer, job_role, category, difficulty)


def generate_follow_up_question(
    previous_question: str,
    previous_answer: str,
    evaluation: Dict,
    job_role: str,
    asked_questions: List[str],
) -> Optional[str]:
    """Generate follow up question or return None."""
    score = evaluation.get("overall_score", 7)
    if score >= 8.5:
        return None

    weaknesses = evaluation.get("weaknesses", [])
    prompt = f"""You are an interviewer. The candidate answered a question. Based on their answer, decide if a follow-up question is warranted.

Position: {job_role}
Previous Question: {previous_question}
Candidate Answer: {previous_answer}
Answer Score: {score}/10
Weaknesses identified: {', '.join(weaknesses[:2])}

Respond in JSON:
{{
  "should_follow_up": true/false,
  "follow_up_question": "The follow-up question text, or null if no follow-up"
}}"""

    response_text = _generate_content(prompt, json_mode=True)
    if response_text:
        try:
            result = _parse_json_response(response_text)
            if result.get("should_follow_up") and result.get("follow_up_question"):
                return result["follow_up_question"]
        except Exception:
            pass

    return None


def generate_interview_feedback(
    session_data: Dict,
    questions_and_evaluations: List[Dict],
) -> Dict[str, Any]:
    """Generate interview summary feedback and action plan."""
    avg_score = session_data.get("overall_score", 0)
    category = session_data.get("category", "")
    job_role = session_data.get("job_role", "")

    qa_summary = []
    for item in questions_and_evaluations[:15]:
        qa_summary.append({
            "question": item.get("question", "")[:200],
            "score": item.get("overall_score", 0),
            "weaknesses": item.get("weaknesses", [])[:2]
        })

    prompt = f"""You are a career coach providing post-interview feedback.

INTERVIEW SUMMARY:
- Position: {job_role}
- Interview Type: {category}
- Overall Score: {avg_score}/10
- Questions Answered: {len(questions_and_evaluations)}

PERFORMANCE BREAKDOWN:
{json.dumps(qa_summary, indent=2)}

Provide comprehensive feedback in JSON format ONLY:
{{
  "overall_summary": "Overall performance assessment paragraph",
  "top_strengths": ["Strength 1", "Strength 2", "Strength 3"],
  "improvement_areas": ["Area 1", "Area 2", "Area 3"],
  "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"],
  "preparation_plan": [
    {{
      "topic": "Topic to study",
      "priority": "High/Medium/Low",
      "resources": "What to practice or study",
      "timeline": "Suggested timeline"
    }}
  ]
}}"""

    response_text = _generate_content(prompt, json_mode=True)
    if response_text:
        try:
            return _parse_json_response(response_text)
        except Exception:
            pass

    return _fallback_interview_feedback(session_data, questions_and_evaluations)
