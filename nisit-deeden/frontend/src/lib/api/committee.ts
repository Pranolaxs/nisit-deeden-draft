import apiClient from './client';
import { ApiResponse, Application, CommitteeVote, CommitteeAssignment } from '@/types';

export interface VoteInput {
  vote: 'approve' | 'reject';
  comment?: string;
}

export interface VotingResult {
  applicationId: string;
  application: Application;
  totalVotes: number;
  approveVotes: number;
  rejectVotes: number;
  isPassed: boolean;
  votes: CommitteeVote[];
}

export interface AssignCommitteeInput {
  roundId: string;
  userIds: string[];
  chairUserId: string;
}

export const committeeApi = {
  // Get applications pending committee vote
  getPendingApplications: async (roundId?: string): Promise<Application[]> => {
    const response = await apiClient.get<ApiResponse<Application[]>>('/committee/applications', {
      params: { roundId },
    });
    return response.data.data || [];
  },

  // Cast vote
  vote: async (applicationId: string, input: VoteInput): Promise<CommitteeVote> => {
    const response = await apiClient.post<ApiResponse<CommitteeVote>>(
      `/committee/vote/${applicationId}`,
      input
    );
    return response.data.data!;
  },

  // Get my vote for an application
  getMyVote: async (applicationId: string): Promise<CommitteeVote | null> => {
    const response = await apiClient.get<ApiResponse<CommitteeVote>>(
      `/committee/vote/${applicationId}/my`
    );
    return response.data.data || null;
  },

  // Get voting results for a round
  getResults: async (roundId: string): Promise<VotingResult[]> => {
    const response = await apiClient.get<ApiResponse<VotingResult[]>>(
      `/committee/results/${roundId}`
    );
    return response.data.data || [];
  },

  // Chair endorsement
  endorse: async (applicationId: string, comment?: string): Promise<Application> => {
    const response = await apiClient.post<ApiResponse<Application>>(
      `/committee/endorse/${applicationId}`,
      { comment }
    );
    return response.data.data!;
  },

  // Get committee assignments for a round
  getAssignments: async (roundId: string): Promise<CommitteeAssignment[]> => {
    const response = await apiClient.get<ApiResponse<CommitteeAssignment[]>>(
      `/committee/assignments/${roundId}`
    );
    return response.data.data || [];
  },

  // Assign committee members (admin)
  assignCommittee: async (input: AssignCommitteeInput): Promise<CommitteeAssignment[]> => {
    const response = await apiClient.post<ApiResponse<CommitteeAssignment[]>>(
      '/committee/assignments',
      input
    );
    return response.data.data || [];
  },

  // Close voting for a round
  closeVoting: async (roundId: string): Promise<void> => {
    await apiClient.post(`/committee/close-voting/${roundId}`);
  },
};

export default committeeApi;
