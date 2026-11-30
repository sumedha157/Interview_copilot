// API types matching backend schemas

export interface User {
  id: number;
  email: string;
  full_name: string;
  target_role?: string;
  experience_level?: string;
  bio?: string;
  skills?: string;
  phone?: string;
  linkedin_url?: string;
  github_url?: string;
  created_at: string;
}

export interface UserUpdate {
  full_name?: string;
  target_role?: string;
  experience_level?: string;
  bio?: string;
  skills?: string;
  phone?: string;
  linkedin_url?: string;
  github_url?: string;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Resume {
  id: number;
  filename: string;
  original_filename: string;
  file_type: string;
  file_size?: number;
  uploaded_at: string;
  has_analysis: boolean;
  analysis?: ResumeAnalysis;
}

export interface ResumeAnalysis {
  id: number;
  resume_id: number;
  candidate_overview?: string;
  technical_skills?: string[];
  soft_skills?: string[];
  education?: EducationItem[];
  experience?: ExperienceItem[];
  projects?: ProjectItem[];
  strengths?: string[];
  weaknesses?: string[];
  improvement_areas?: string[];
  suggested_topics?: string[];
  overall_assessment?: string;
  analyzed_at: string;
}

export interface EducationItem {
  degree: string;
  institution: string;
  year?: string;
  gpa?: string;
}

export interface ExperienceItem {
  title: string;
  company: string;
  duration: string;
  highlights?: string[];
}

export interface ProjectItem {
  name: string;
  description: string;
  technologies?: string[];
  highlights?: string[];
}

export interface InterviewSession {
  id: number;
  job_role: string;
  category: string;
  difficulty: string;
  target_skill?: string;
  total_questions: number;
  duration_minutes: number;
  status: 'in_progress' | 'completed' | 'abandoned';
  overall_score?: number;
  performance_summary?: string;
  started_at: string;
  completed_at?: string;
  resume_id?: number;
  questions_count?: number;
  answered_count?: number;
  questions?: InterviewQuestion[];
  feedback?: InterviewFeedback;
}

export interface InterviewQuestion {
  id: number;
  question_text: string;
  question_type?: string;
  difficulty?: string;
  order_index: number;
  is_follow_up: boolean;
  answer?: InterviewAnswer;
  evaluation?: AnswerEvaluation;
}

export interface InterviewAnswer {
  id: number;
  answer_text: string;
  submitted_at: string;
  time_taken_seconds?: number;
}

export interface AnswerEvaluation {
  technical_score: number;
  relevance_score: number;
  clarity_score: number;
  depth_score: number;
  communication_score: number;
  overall_score: number;
  strengths?: string[];
  weaknesses?: string[];
  mistakes?: string[];
  improvements?: string[];
  ideal_answer?: string;
}

export interface InterviewFeedback {
  overall_summary?: string;
  top_strengths?: string[];
  improvement_areas?: string[];
  recommendations?: string[];
  preparation_plan?: PreparationPlanItem[];
}

export interface PreparationPlanItem {
  topic: string;
  priority: 'High' | 'Medium' | 'Low';
  resources: string;
  timeline: string;
}

export interface DashboardStats {
  total_interviews: number;
  avg_score: number;
  highest_score: number;
  interviews_this_week: number;
  total_questions_answered: number;
  most_practiced_category?: string;
  recent_sessions: InterviewSession[];
}

export interface PerformanceData {
  trend_data: { date: string; score: number; category: string; job_role: string }[];
  category_scores: { category: string; avg_score: number; count: number }[];
  skill_scores: { skill: string; score: number }[];
  score_distribution: { range: string; count: number }[];
  weak_topics: string[];
  strong_topics: string[];
  recommendations: string[];
  progress_trend: { date: string; avg_score: number; count: number }[];
}

export interface InterviewConfig {
  job_role: string;
  category: string;
  difficulty: string;
  total_questions: number;
  duration_minutes: number;
  resume_id?: number;
  target_skill?: string;
  skill_focus_type?: 'conceptual' | 'coding' | 'mixed';
}

export interface CodeExecutionRequest {
  language: string;
  code: string;
  input_data?: string;
}

export interface CodeExecutionResponse {
  stdout: string;
  stderr: string;
  success: boolean;
  execution_time_ms: number;
  language: string;
}

export type InterviewCategory =
  | 'Technical'
  | 'HR'
  | 'Behavioral'
  | 'Project-Based'
  | 'Coding'
  | 'Mixed';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
