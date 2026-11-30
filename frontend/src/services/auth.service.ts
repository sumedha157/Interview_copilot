import api from './api';
import type { AuthToken, User, UserUpdate } from '../types';

export const authService = {
  async register(data: {
    email: string;
    password: string;
    full_name: string;
    target_role?: string;
    experience_level?: string;
  }): Promise<AuthToken> {
    const res = await api.post<AuthToken>('/api/auth/register', data);
    return res.data;
  },

  async login(email: string, password: string): Promise<AuthToken> {
    const res = await api.post<AuthToken>('/api/auth/login', { email, password });
    return res.data;
  },

  async getMe(): Promise<User> {
    const res = await api.get<User>('/api/auth/me');
    return res.data;
  },

  async resetPassword(email: string, newPassword: string): Promise<{ message: string }> {
    const res = await api.post('/api/auth/forgot-password', {
      email,
      new_password: newPassword,
    });
    return res.data;
  },
};

export const profileService = {
  async getProfile(): Promise<User> {
    const res = await api.get<User>('/api/profile');
    return res.data;
  },

  async updateProfile(data: Partial<UserUpdate>): Promise<User> {
    const res = await api.put<User>('/api/profile', data);
    return res.data;
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const res = await api.put('/api/profile/change-password', null, {
      params: { current_password: currentPassword, new_password: newPassword },
    });
    return res.data;
  },
};
