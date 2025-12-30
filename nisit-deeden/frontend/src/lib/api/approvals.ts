import apiClient from './client';
import { ApiResponse, Application, ApprovalLog } from '@/types';

export interface ApprovalInput {
  comment?: string;
}

export interface AffairsReviewInput {
  awardTypeId?: string;
  comment?: string;
}

export const approvalsApi = {
  // Get pending approvals for current user
  getPending: async (): Promise<Application[]> => {
    const response = await apiClient.get<ApiResponse<Application[]>>('/approvals/pending');
    return response.data.data || [];
  },

  // Approve application
  approve: async (applicationId: string, input: ApprovalInput = {}): Promise<ApprovalLog> => {
    const response = await apiClient.post<ApiResponse<ApprovalLog>>(
      `/approvals/${applicationId}/approve`,
      input
    );
    return response.data.data!;
  },

  // Reject application
  reject: async (applicationId: string, input: ApprovalInput): Promise<ApprovalLog> => {
    const response = await apiClient.post<ApiResponse<ApprovalLog>>(
      `/approvals/${applicationId}/reject`,
      input
    );
    return response.data.data!;
  },

  // Return application for revision
  return: async (applicationId: string, input: ApprovalInput): Promise<ApprovalLog> => {
    const response = await apiClient.post<ApiResponse<ApprovalLog>>(
      `/approvals/${applicationId}/return`,
      input
    );
    return response.data.data!;
  },

  // Student Affairs review (can change award type)
  affairsReview: async (applicationId: string, input: AffairsReviewInput): Promise<Application> => {
    const response = await apiClient.post<ApiResponse<Application>>(
      `/approvals/${applicationId}/affairs-review`,
      input
    );
    return response.data.data!;
  },

  // Get approval history for an application
  getHistory: async (applicationId: string): Promise<ApprovalLog[]> => {
    const response = await apiClient.get<ApiResponse<ApprovalLog[]>>(
      `/approvals/${applicationId}/history`
    );
    return response.data.data || [];
  },
};

export default approvalsApi;
