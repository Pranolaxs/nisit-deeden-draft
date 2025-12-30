import apiClient from './client';
import {
  ApiResponse,
  Campus,
  Faculty,
  Department,
  AwardType,
  ApplicationRound,
  User,
  Role,
  PaginatedResponse,
} from '@/types';

// Campus API
export const campusApi = {
  list: async (): Promise<Campus[]> => {
    const response = await apiClient.get<ApiResponse<Campus[]>>('/admin/campuses');
    return response.data.data || [];
  },

  create: async (data: { name: string; code: string }): Promise<Campus> => {
    const response = await apiClient.post<ApiResponse<Campus>>('/admin/campuses', data);
    return response.data.data!;
  },

  update: async (id: string, data: { name?: string; code?: string }): Promise<Campus> => {
    const response = await apiClient.put<ApiResponse<Campus>>(`/admin/campuses/${id}`, data);
    return response.data.data!;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/admin/campuses/${id}`);
  },
};

// Faculty API
export const facultyApi = {
  list: async (campusId?: string): Promise<Faculty[]> => {
    const response = await apiClient.get<ApiResponse<Faculty[]>>('/admin/faculties', {
      params: { campusId },
    });
    return response.data.data || [];
  },

  create: async (data: { campusId: string; name: string; code: string }): Promise<Faculty> => {
    const response = await apiClient.post<ApiResponse<Faculty>>('/admin/faculties', data);
    return response.data.data!;
  },

  update: async (id: string, data: { name?: string; code?: string }): Promise<Faculty> => {
    const response = await apiClient.put<ApiResponse<Faculty>>(`/admin/faculties/${id}`, data);
    return response.data.data!;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/admin/faculties/${id}`);
  },
};

// Department API
export const departmentApi = {
  list: async (facultyId?: string): Promise<Department[]> => {
    const response = await apiClient.get<ApiResponse<Department[]>>('/admin/departments', {
      params: { facultyId },
    });
    return response.data.data || [];
  },

  create: async (data: { facultyId: string; name: string; code: string }): Promise<Department> => {
    const response = await apiClient.post<ApiResponse<Department>>('/admin/departments', data);
    return response.data.data!;
  },

  update: async (id: string, data: { name?: string; code?: string }): Promise<Department> => {
    const response = await apiClient.put<ApiResponse<Department>>(`/admin/departments/${id}`, data);
    return response.data.data!;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/admin/departments/${id}`);
  },
};

// Award Type API
export const awardTypeApi = {
  list: async (): Promise<AwardType[]> => {
    const response = await apiClient.get<ApiResponse<AwardType[]>>('/admin/award-types');
    return response.data.data || [];
  },

  get: async (id: string): Promise<AwardType> => {
    const response = await apiClient.get<ApiResponse<AwardType>>(`/admin/award-types/${id}`);
    return response.data.data!;
  },

  update: async (
    id: string,
    data: Partial<Omit<AwardType, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<AwardType> => {
    const response = await apiClient.put<ApiResponse<AwardType>>(`/admin/award-types/${id}`, data);
    return response.data.data!;
  },
};

// Application Round API
export const roundApi = {
  list: async (campusId?: string): Promise<ApplicationRound[]> => {
    const response = await apiClient.get<ApiResponse<ApplicationRound[]>>('/rounds', {
      params: { campusId },
    });
    return response.data.data || [];
  },

  get: async (id: string): Promise<ApplicationRound> => {
    const response = await apiClient.get<ApiResponse<ApplicationRound>>(`/rounds/${id}`);
    return response.data.data!;
  },

  create: async (
    data: Omit<ApplicationRound, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'createdBy'>
  ): Promise<ApplicationRound> => {
    const response = await apiClient.post<ApiResponse<ApplicationRound>>('/rounds', data);
    return response.data.data!;
  },

  update: async (
    id: string,
    data: Partial<Omit<ApplicationRound, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<ApplicationRound> => {
    const response = await apiClient.put<ApiResponse<ApplicationRound>>(`/rounds/${id}`, data);
    return response.data.data!;
  },

  open: async (id: string): Promise<ApplicationRound> => {
    const response = await apiClient.post<ApiResponse<ApplicationRound>>(`/rounds/${id}/open`);
    return response.data.data!;
  },

  close: async (id: string): Promise<ApplicationRound> => {
    const response = await apiClient.post<ApiResponse<ApplicationRound>>(`/rounds/${id}/close`);
    return response.data.data!;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/rounds/${id}`);
  },
};

// User Management API
export const userApi = {
  list: async (params?: {
    campusId?: string;
    facultyId?: string;
    roleCode?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedResponse<User>> => {
    const response = await apiClient.get<ApiResponse<PaginatedResponse<User>>>('/admin/users', {
      params,
    });
    return response.data.data!;
  },

  get: async (id: string): Promise<User> => {
    const response = await apiClient.get<ApiResponse<User>>(`/admin/users/${id}`);
    return response.data.data!;
  },

  update: async (id: string, data: Partial<User>): Promise<User> => {
    const response = await apiClient.put<ApiResponse<User>>(`/admin/users/${id}`, data);
    return response.data.data!;
  },

  assignRole: async (
    userId: string,
    data: {
      roleId: string;
      campusId?: string;
      facultyId?: string;
      departmentId?: string;
    }
  ): Promise<void> => {
    await apiClient.post(`/admin/users/${userId}/roles`, data);
  },

  removeRole: async (userId: string, roleId: string): Promise<void> => {
    await apiClient.delete(`/admin/users/${userId}/roles/${roleId}`);
  },
};

// Role API
export const roleApi = {
  list: async (): Promise<Role[]> => {
    const response = await apiClient.get<ApiResponse<Role[]>>('/admin/roles');
    return response.data.data || [];
  },
};

export default {
  campus: campusApi,
  faculty: facultyApi,
  department: departmentApi,
  awardType: awardTypeApi,
  round: roundApi,
  user: userApi,
  role: roleApi,
};
