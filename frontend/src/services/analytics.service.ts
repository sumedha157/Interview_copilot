import api from './api';
import type { DashboardStats, PerformanceData } from '../types';

export const analyticsService = {
  async getDashboard(): Promise<DashboardStats> {
    const res = await api.get<DashboardStats>('/api/analytics/dashboard');
    return res.data;
  },

  async getPerformance(): Promise<PerformanceData> {
    const res = await api.get<PerformanceData>('/api/analytics/performance');
    return res.data;
  },
};
