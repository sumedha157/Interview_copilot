import api from './api';
import type { Resume, ResumeAnalysis } from '../types';

export const resumeService = {
  async upload(file: File): Promise<Resume> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/api/resumes/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async getResumes(): Promise<Resume[]> {
    const res = await api.get<Resume[]>('/api/resumes');
    return res.data;
  },

  async getResume(id: number): Promise<Resume> {
    const res = await api.get<Resume>(`/api/resumes/${id}`);
    return res.data;
  },

  async deleteResume(id: number): Promise<void> {
    await api.delete(`/api/resumes/${id}`);
  },

  async analyzeResume(id: number): Promise<ResumeAnalysis> {
    const res = await api.post<ResumeAnalysis>(`/api/resumes/${id}/analyze`);
    return res.data;
  },
};
