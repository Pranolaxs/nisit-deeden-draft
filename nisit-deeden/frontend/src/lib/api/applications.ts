import apiClient from './client';
import { ApiResponse, Application, PaginatedResponse, ApplicationDocument } from '@/types';

export interface CreateApplicationInput {
  roundId: string;
  awardTypeId: string;
  formData: Record<string, unknown>;
}

export interface UpdateApplicationInput {
  formData?: Record<string, unknown>;
  awardTypeId?: string;
}

export interface ApplicationFilters {
  roundId?: string;
  status?: string;
  awardTypeId?: string;
  userId?: string;
  campusId?: string;
  facultyId?: string;
  page?: number;
  pageSize?: number;
}

export const applicationsApi = {
  // List applications
  list: async (filters: ApplicationFilters = {}): Promise<PaginatedResponse<Application>> => {
    const response = await apiClient.get<ApiResponse<PaginatedResponse<Application>>>('/applications', {
      params: filters,
    });
    return response.data.data!;
  },

  // Get single application
  get: async (id: string): Promise<Application> => {
    const response = await apiClient.get<ApiResponse<Application>>(`/applications/${id}`);
    return response.data.data!;
  },

  // Create application
  create: async (input: CreateApplicationInput): Promise<Application> => {
    const response = await apiClient.post<ApiResponse<Application>>('/applications', input);
    return response.data.data!;
  },

  // Update application
  update: async (id: string, input: UpdateApplicationInput): Promise<Application> => {
    const response = await apiClient.put<ApiResponse<Application>>(`/applications/${id}`, input);
    return response.data.data!;
  },

  // Submit application
  submit: async (id: string): Promise<Application> => {
    const response = await apiClient.post<ApiResponse<Application>>(`/applications/${id}/submit`);
    return response.data.data!;
  },

  // Delete application (draft only)
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/applications/${id}`);
  },

  // Upload document
  uploadDocument: async (
    applicationId: string,
    documentType: string,
    file: File
  ): Promise<ApplicationDocument> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);

    const response = await apiClient.post<ApiResponse<ApplicationDocument>>(
      `/applications/${applicationId}/documents`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.data!;
  },

  // Delete document
  deleteDocument: async (applicationId: string, documentId: string): Promise<void> => {
    await apiClient.delete(`/applications/${applicationId}/documents/${documentId}`);
  },

  // Get my applications
  getMyApplications: async (): Promise<Application[]> => {
    const response = await apiClient.get<ApiResponse<Application[]>>('/applications/my');
    return response.data.data || [];
  },
};

export default applicationsApi;
