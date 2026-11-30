import api from './api';
import type {
  InterviewConfig,
  InterviewSession,
  InterviewQuestion,
  AnswerEvaluation,
  InterviewFeedback,
} from '../types';

export const interviewService = {
  async createInterview(config: InterviewConfig): Promise<{ id: number; [key: string]: unknown }> {
    const res = await api.post('/api/interviews/create', config);
    return res.data;
  },

  async getInterviews(): Promise<InterviewSession[]> {
    const res = await api.get<InterviewSession[]>('/api/interviews');
    return res.data;
  },

  async getInterview(id: number): Promise<InterviewSession> {
    const res = await api.get<InterviewSession>(`/api/interviews/${id}`);
    return res.data;
  },

  async getNextQuestion(sessionId: number): Promise<{
    question: InterviewQuestion | null;
    interview_complete: boolean;
    questions_answered: number;
    total_questions: number;
    message?: string;
  }> {
    const res = await api.post(`/api/interviews/${sessionId}/next-question`);
    return res.data;
  },

  async submitAnswer(
    sessionId: number,
    questionId: number,
    answerText: string,
    voiceTranscript?: string,
    timeTakenSeconds?: number
  ): Promise<{ answer_saved: boolean; evaluation: AnswerEvaluation }> {
    const res = await api.post(
      `/api/interviews/${sessionId}/submit-answer`,
      {
        answer_text: answerText,
        voice_transcript: voiceTranscript,
        time_taken_seconds: timeTakenSeconds,
      },
      { params: { question_id: questionId } }
    );
    return res.data;
  },

  async completeInterview(sessionId: number): Promise<{
    session_id: number;
    status: string;
    overall_score: number;
    total_questions: number;
    questions_answered: number;
    feedback: InterviewFeedback;
  }> {
    const res = await api.post(`/api/interviews/${sessionId}/complete`);
    return res.data;
  },

  async getEvaluations(interviewId: number) {
    const res = await api.get(`/api/evaluations/${interviewId}`);
    return res.data;
  },

  async getFeedback(interviewId: number) {
    const res = await api.get(`/api/feedback/${interviewId}`);
    return res.data;
  },

  async runCode(
    language: string,
    code: string,
    inputData?: string
  ): Promise<{
    stdout: string;
    stderr: string;
    success: boolean;
    execution_time_ms: number;
    language: string;
  }> {
    const res = await api.post('/api/interviews/run-code', {
      language,
      code,
      input_data: inputData,
    });
    return res.data;
  },
};
