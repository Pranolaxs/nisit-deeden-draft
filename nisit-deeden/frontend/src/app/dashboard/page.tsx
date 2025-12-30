'use client';

import React from 'react';
import {
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  Users,
  Award,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useAuthStore } from '@/lib/stores/authStore';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
}

function StatCard({ title, value, icon, trend, trendUp }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">{title}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
            {trend && (
              <p
                className={`text-sm mt-1 ${
                  trendUp ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {trend}
              </p>
            )}
          </div>
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user, hasRole, hasAnyRole } = useAuthStore();

  const isStudent = hasRole('student');
  const isApprover = hasAnyRole(['department_head', 'vice_dean', 'dean', 'student_affairs']);
  const isCommittee = hasAnyRole(['committee', 'committee_chair']);
  const isAdmin = hasRole('admin');

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-xl p-6 text-white">
          <h1 className="text-2xl font-bold">
            สวัสดี, {user?.firstName} {user?.lastName}
          </h1>
          <p className="mt-1 text-green-100">
            ยินดีต้อนรับสู่ระบบนิสิตดีเด่น มหาวิทยาลัยเกษตรศาสตร์
          </p>
        </div>

        {/* Stats Grid */}
        {isStudent && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="ใบสมัครของฉัน"
              value={0}
              icon={<FileText className="w-6 h-6 text-green-600" />}
            />
            <StatCard
              title="รอการพิจารณา"
              value={0}
              icon={<Clock className="w-6 h-6 text-yellow-600" />}
            />
            <StatCard
              title="ผ่านการพิจารณา"
              value={0}
              icon={<CheckCircle className="w-6 h-6 text-green-600" />}
            />
            <StatCard
              title="ไม่ผ่านการพิจารณา"
              value={0}
              icon={<XCircle className="w-6 h-6 text-red-600" />}
            />
          </div>
        )}

        {isApprover && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="รอการอนุมัติ"
              value={0}
              icon={<Clock className="w-6 h-6 text-yellow-600" />}
            />
            <StatCard
              title="อนุมัติแล้ว"
              value={0}
              icon={<CheckCircle className="w-6 h-6 text-green-600" />}
            />
            <StatCard
              title="ไม่อนุมัติ"
              value={0}
              icon={<XCircle className="w-6 h-6 text-red-600" />}
            />
            <StatCard
              title="ทั้งหมดในรอบนี้"
              value={0}
              icon={<FileText className="w-6 h-6 text-blue-600" />}
            />
          </div>
        )}

        {isCommittee && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="รอการโหวต"
              value={0}
              icon={<Clock className="w-6 h-6 text-yellow-600" />}
            />
            <StatCard
              title="โหวตแล้ว"
              value={0}
              icon={<CheckCircle className="w-6 h-6 text-green-600" />}
            />
            <StatCard
              title="ผู้สมัครทั้งหมด"
              value={0}
              icon={<Users className="w-6 h-6 text-blue-600" />}
            />
            <StatCard
              title="ผ่านการโหวต"
              value={0}
              icon={<Award className="w-6 h-6 text-green-600" />}
            />
          </div>
        )}

        {isAdmin && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="ผู้ใช้ทั้งหมด"
              value={0}
              icon={<Users className="w-6 h-6 text-blue-600" />}
            />
            <StatCard
              title="ใบสมัครทั้งหมด"
              value={0}
              icon={<FileText className="w-6 h-6 text-green-600" />}
            />
            <StatCard
              title="รอบที่เปิดอยู่"
              value={0}
              icon={<Clock className="w-6 h-6 text-yellow-600" />}
            />
            <StatCard
              title="นิสิตดีเด่น"
              value={0}
              icon={<Award className="w-6 h-6 text-green-600" />}
            />
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>กิจกรรมล่าสุด</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-gray-500">
                ยังไม่มีกิจกรรม
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>การดำเนินการด่วน</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isStudent && (
                <a
                  href="/applications/new"
                  className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">สมัครนิสิตดีเด่น</p>
                    <p className="text-sm text-gray-500">เสนอตนเองเป็นนิสิตดีเด่น</p>
                  </div>
                </a>
              )}

              {isApprover && (
                <a
                  href="/approvals"
                  className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">ตรวจสอบใบสมัคร</p>
                    <p className="text-sm text-gray-500">พิจารณาใบสมัครที่รอการอนุมัติ</p>
                  </div>
                </a>
              )}

              {isCommittee && (
                <a
                  href="/committee"
                  className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">โหวตคณะกรรมการ</p>
                    <p className="text-sm text-gray-500">ลงคะแนนเห็นชอบ/ไม่เห็นชอบ</p>
                  </div>
                </a>
              )}

              {isAdmin && (
                <a
                  href="/admin/settings"
                  className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">จัดการระบบ</p>
                    <p className="text-sm text-gray-500">ตั้งค่าและดูแลระบบ</p>
                  </div>
                </a>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Current Round Info */}
        <Card>
          <CardHeader>
            <CardTitle>รอบการสมัครปัจจุบัน</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              ยังไม่มีรอบการสมัครที่เปิดอยู่
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
