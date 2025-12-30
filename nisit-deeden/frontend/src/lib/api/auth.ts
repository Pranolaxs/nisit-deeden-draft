import apiClient from './client';
import { ApiResponse, LoginResponse, User } from '@/types';

export const authApi = {
  // Get OAuth login URL
  getLoginUrl: async (provider: 'google' | 'ku'): Promise<string> => {
    const response = await apiClient.get<ApiResponse<{ url: string }>>(`/auth/login/${provider}`);
    return response.data.data?.url || '';
  },

  // Handle OAuth callback
  handleCallback: async (provider: string, code: string): Promise<LoginResponse> => {
    const response = await apiClient.post<ApiResponse<LoginResponse>>(`/auth/callback/${provider}`, { code });
    if (response.data.data) {
      localStorage.setItem('token', response.data.data.token);
    }
    return response.data.data!;
  },

  // Get current user
  getCurrentUser: async (): Promise<User> => {
    const response = await apiClient.get<ApiResponse<User>>('/auth/me');
    return response.data.data!;
  },

  // Logout
  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
    localStorage.removeItem('token');
  },

  // Refresh token
  refreshToken: async (): Promise<string> => {
    const response = await apiClient.post<ApiResponse<{ token: string }>>('/auth/refresh');
    const token = response.data.data?.token;
    if (token) {
      localStorage.setItem('token', token);
    }
    return token || '';
  },
};

export default authApi;
