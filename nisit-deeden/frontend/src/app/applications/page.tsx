'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, FileText, Eye, Edit, Trash2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Application } from '@/types';
import { applicationsApi } from '@/lib/api/applications';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      setIsLoading(true);
      const data = await applicationsApi.getMyApplications();
      setApplications(data);
    } catch (error) {
      console.error('Failed to load applications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('คุณต้องการลบใบสมัครนี้หรือไม่?')) return;

    try {
      await applicationsApi.delete(id);
      setApplications(applications.filter((app) => app.id !== id));
    } catch (error) {
      console.error('Failed to delete application:', error);
    }
  };

  const getAwardTypeName = (code?: string) => {
    const names: Record<string, string> = {
      extracurricular: 'ด้านกิจกรรมเสริมหลักสูตร',
      innovation: 'ด้านความคิดสร้างสรรค์และนวัตกรรม',
      good_conduct: 'ด้านความประพฤติดี',
    };
    return code ? names[code] || code : '-';
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">ใบสมัครของฉัน</h1>
            <p className="text-gray-500 mt-1">จัดการใบสมัครนิสิตดีเด่นของคุณ</p>
          </div>
          <Link href="/applications/new">
            <Button leftIcon={<Plus className="w-4 h-4" />}>
              สมัครใหม่
            </Button>
          </Link>
        </div>

        {/* Applications List */}
        <Card>
          <CardHeader>
            <CardTitle>รายการใบสมัคร</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">กำลังโหลด...</div>
            ) : applications.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-gray-300 mx-auto" />
                <p className="mt-4 text-gray-500">ยังไม่มีใบสมัคร</p>
                <Link href="/applications/new">
                  <Button className="mt-4" leftIcon={<Plus className="w-4 h-4" />}>
                    สมัครนิสิตดีเด่น
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                        รอบการสมัคร
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                        ประเภทรางวัล
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                        สถานะ
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                        วันที่ส่ง
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                        การดำเนินการ
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr key={app.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-4 px-4">
                          <p className="font-medium text-gray-900">
                            {app.round?.name || '-'}
                          </p>
                          <p className="text-sm text-gray-500">
                            ปีการศึกษา {app.round?.academicYear}
                          </p>
                        </td>
                        <td className="py-4 px-4">
                          {getAwardTypeName(app.awardType?.code)}
                        </td>
                        <td className="py-4 px-4">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="py-4 px-4 text-gray-500">
                          {app.submittedAt
                            ? format(new Date(app.submittedAt), 'd MMM yyyy', { locale: th })
                            : '-'}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <Link href={`/applications/${app.id}`}>
                              <Button variant="ghost" size="sm">
                                <Eye className="w-4 h-4" />
                              </Button>
                            </Link>
                            {app.status === 'draft' && (
                              <>
                                <Link href={`/applications/${app.id}/edit`}>
                                  <Button variant="ghost" size="sm">
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                </Link>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDelete(app.id)}
                                >
                                  <Trash2 className="w-4 h-4 text-red-500" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
