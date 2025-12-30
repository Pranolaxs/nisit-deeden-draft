// User & Authentication Types
export interface User {
  id: string;
  email: string;
  studentId?: string;
  firstName: string;
  lastName: string;
  campusId?: string;
  facultyId?: string;
  departmentId?: string;
  avatarUrl?: string;
  isActive: boolean;
  roles: UserRole[];
  createdAt: string;
  updatedAt: string;
}

export interface UserRole {
  id: string;
  roleId: string;
  role: Role;
  campusId?: string;
  facultyId?: string;
  departmentId?: string;
}

export interface Role {
  id: string;
  name: string;
  code: RoleCode;
  description?: string;
  permissions: string[];
}

export type RoleCode =
  | 'student'
  | 'department_head'
  | 'vice_dean'
  | 'dean'
  | 'student_affairs'
  | 'committee'
  | 'committee_chair'
  | 'president'
  | 'admin';

// Organization Types
export interface Campus {
  id: string;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
}

export interface Faculty {
  id: string;
  campusId: string;
  campus?: Campus;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  facultyId: string;
  faculty?: Faculty;
  name: string;
  code: string;
  createdAt: string;
  updatedAt: string;
}

// Award Types
export interface AwardType {
  id: string;
  name: string;
  code: AwardTypeCode;
  description?: string;
  formSchema: FormField[];
  requiredDocuments: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AwardTypeCode = 'extracurricular' | 'innovation' | 'good_conduct';

export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'file' | 'checkbox';
  required: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    message?: string;
  };
}

// Application Round Types
export interface ApplicationRound {
  id: string;
  campusId: string;
  campus?: Campus;
  academicYear: number;
  semester: 'first' | 'second';
  name: string;
  startDate: string;
  endDate: string;
  status: RoundStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type RoundStatus = 'draft' | 'open' | 'closed' | 'completed';

// Application Types
export interface Application {
  id: string;
  roundId: string;
  round?: ApplicationRound;
  userId: string;
  user?: User;
  awardTypeId: string;
  awardType?: AwardType;
  formData: Record<string, unknown>;
  status: ApplicationStatus;
  currentStep: WorkflowStep;
  documents: ApplicationDocument[];
  approvalLogs: ApprovalLog[];
  votes: CommitteeVote[];
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'dept_approved'
  | 'dept_rejected'
  | 'vice_dean_approved'
  | 'vice_dean_rejected'
  | 'dean_approved'
  | 'dean_rejected'
  | 'affairs_reviewed'
  | 'committee_pending'
  | 'committee_approved'
  | 'committee_rejected'
  | 'chair_endorsed'
  | 'president_approved'
  | 'announced';

export type WorkflowStep =
  | 'draft'
  | 'department_head'
  | 'vice_dean'
  | 'dean'
  | 'student_affairs'
  | 'committee'
  | 'committee_chair'
  | 'president'
  | 'completed';

export interface ApplicationDocument {
  id: string;
  applicationId: string;
  documentType: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  version: number;
  uploadedAt: string;
}

// Approval Types
export interface ApprovalLog {
  id: string;
  applicationId: string;
  approverId: string;
  approver?: User;
  step: WorkflowStep;
  action: ApprovalAction;
  comment?: string;
  createdAt: string;
}

export type ApprovalAction = 'approved' | 'rejected' | 'returned';

// Committee Types
export interface CommitteeAssignment {
  id: string;
  roundId: string;
  userId: string;
  user?: User;
  isChair: boolean;
  createdAt: string;
}

export interface CommitteeVote {
  id: string;
  applicationId: string;
  committeeId: string;
  committee?: User;
  vote: 'approve' | 'reject';
  comment?: string;
  votedAt: string;
}

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  link?: string;
  isRead: boolean;
  createdAt: string;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Dashboard Stats
export interface DashboardStats {
  totalApplications: number;
  pendingApprovals: number;
  approvedApplications: number;
  rejectedApplications: number;
  byAwardType: {
    type: AwardTypeCode;
    count: number;
  }[];
  byStatus: {
    status: ApplicationStatus;
    count: number;
  }[];
}

// Auth Types
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginResponse {
  user: User;
  token: string;
}
