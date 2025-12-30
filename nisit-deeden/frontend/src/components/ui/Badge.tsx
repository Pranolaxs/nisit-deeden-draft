'use client';

import React from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-gray-100 text-gray-800',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-yellow-100 text-yellow-800',
  danger: 'bg-red-100 text-red-800',
  info: 'bg-blue-100 text-blue-800',
  outline: 'border border-gray-300 text-gray-600',
};

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
        ${variantStyles[variant]}
        ${className}
      `}
    >
      {children}
    </span>
  );
}

// Status badge helper
export function StatusBadge({ status }: { status: string }) {
  const statusConfig: Record<string, { label: string; variant: BadgeVariant }> = {
    draft: { label: 'ฉบับร่าง', variant: 'default' },
    submitted: { label: 'ส่งแล้ว', variant: 'info' },
    dept_approved: { label: 'หัวหน้าภาคเห็นชอบ', variant: 'success' },
    dept_rejected: { label: 'หัวหน้าภาคไม่เห็นชอบ', variant: 'danger' },
    vice_dean_approved: { label: 'รองคณบดีเห็นชอบ', variant: 'success' },
    vice_dean_rejected: { label: 'รองคณบดีไม่เห็นชอบ', variant: 'danger' },
    dean_approved: { label: 'คณบดีเห็นชอบ', variant: 'success' },
    dean_rejected: { label: 'คณบดีไม่เห็นชอบ', variant: 'danger' },
    affairs_reviewed: { label: 'กองพัฒนานิสิตตรวจสอบแล้ว', variant: 'info' },
    committee_pending: { label: 'รอคณะกรรมการพิจารณา', variant: 'warning' },
    committee_approved: { label: 'คณะกรรมการเห็นชอบ', variant: 'success' },
    committee_rejected: { label: 'คณะกรรมการไม่เห็นชอบ', variant: 'danger' },
    chair_endorsed: { label: 'ประธานลงนามแล้ว', variant: 'success' },
    president_approved: { label: 'อธิการบดีอนุมัติ', variant: 'success' },
    announced: { label: 'ประกาศผลแล้ว', variant: 'success' },
  };

  const config = statusConfig[status] || { label: status, variant: 'default' as BadgeVariant };

  return <Badge variant={config.variant}>{config.label}</Badge>;
}

export default Badge;
