'use client';

import React from 'react';
import { CheckCircle, Circle, XCircle, Clock, User } from 'lucide-react';

interface WorkflowStep {
  id: string;
  name: string;
  status: 'completed' | 'current' | 'pending' | 'rejected';
  approver?: {
    name: string;
    date?: string;
    comment?: string;
  };
}

interface WorkflowProgressProps {
  currentStep: string;
  status: string;
  approvalLogs?: {
    step: string;
    action: string;
    approver?: { firstName: string; lastName: string };
    createdAt: string;
    comment?: string;
  }[];
}

const WORKFLOW_STEPS = [
  { id: 'draft', name: 'ร่าง' },
  { id: 'department_head', name: 'หัวหน้าภาควิชา' },
  { id: 'vice_dean', name: 'รองคณบดี' },
  { id: 'dean', name: 'คณบดี' },
  { id: 'student_affairs', name: 'กองพัฒนานิสิต' },
  { id: 'committee', name: 'คณะกรรมการ' },
  { id: 'committee_chair', name: 'ประธานคณะกรรมการ' },
  { id: 'president', name: 'อธิการบดี' },
];

export function WorkflowProgress({ currentStep, status, approvalLogs = [] }: WorkflowProgressProps) {
  const getStepStatus = (stepId: string): 'completed' | 'current' | 'pending' | 'rejected' => {
    // Check if rejected at this step
    const rejectedLog = approvalLogs.find(
      (log) => log.step === stepId && log.action === 'rejected'
    );
    if (rejectedLog) return 'rejected';

    // Check if approved at this step
    const approvedLog = approvalLogs.find(
      (log) => log.step === stepId && log.action === 'approved'
    );
    if (approvedLog) return 'completed';

    // Check if current step
    if (stepId === currentStep) return 'current';

    // Check if step is before current
    const currentIndex = WORKFLOW_STEPS.findIndex((s) => s.id === currentStep);
    const stepIndex = WORKFLOW_STEPS.findIndex((s) => s.id === stepId);
    if (stepIndex < currentIndex) return 'completed';

    return 'pending';
  };

  const getApproverInfo = (stepId: string) => {
    const log = approvalLogs.find((l) => l.step === stepId);
    if (!log) return null;
    return {
      name: `${log.approver?.firstName || ''} ${log.approver?.lastName || ''}`,
      date: log.createdAt,
      comment: log.comment,
      action: log.action,
    };
  };

  const getStepIcon = (stepStatus: string) => {
    switch (stepStatus) {
      case 'completed':
        return <CheckCircle className="w-6 h-6 text-green-600" />;
      case 'current':
        return <Clock className="w-6 h-6 text-yellow-500" />;
      case 'rejected':
        return <XCircle className="w-6 h-6 text-red-600" />;
      default:
        return <Circle className="w-6 h-6 text-gray-300" />;
    }
  };

  // Filter steps based on status
  const visibleSteps = status === 'draft' 
    ? WORKFLOW_STEPS.slice(0, 1) 
    : WORKFLOW_STEPS;

  return (
    <div className="space-y-4">
      <h3 className="font-medium text-gray-900">ขั้นตอนการพิจารณา</h3>
      
      <div className="relative">
        {/* Progress Line */}
        <div className="absolute left-3 top-3 bottom-3 w-0.5 bg-gray-200" />
        
        <div className="space-y-6">
          {visibleSteps.map((step, index) => {
            const stepStatus = getStepStatus(step.id);
            const approverInfo = getApproverInfo(step.id);
            
            return (
              <div key={step.id} className="relative flex gap-4">
                {/* Icon */}
                <div className="relative z-10 bg-white">
                  {getStepIcon(stepStatus)}
                </div>
                
                {/* Content */}
                <div className="flex-1 pb-4">
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-medium ${
                        stepStatus === 'current'
                          ? 'text-yellow-600'
                          : stepStatus === 'completed'
                          ? 'text-green-600'
                          : stepStatus === 'rejected'
                          ? 'text-red-600'
                          : 'text-gray-400'
                      }`}
                    >
                      {step.name}
                    </span>
                    {stepStatus === 'current' && (
                      <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full">
                        รอการพิจารณา
                      </span>
                    )}
                  </div>
                  
                  {approverInfo && (
                    <div className="mt-2 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <User className="w-4 h-4" />
                        <span>{approverInfo.name}</span>
                      </div>
                      {approverInfo.date && (
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(approverInfo.date).toLocaleDateString('th-TH', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                      {approverInfo.comment && (
                        <p className="text-gray-600 mt-1 bg-gray-50 p-2 rounded">
                          "{approverInfo.comment}"
                        </p>
                      )}
                      {approverInfo.action === 'rejected' && (
                        <span className="text-xs text-red-600 font-medium">ไม่เห็นชอบ</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
