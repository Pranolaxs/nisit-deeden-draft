'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Edit,
  Send,
  Trash2,
  User,
  Calendar,
  Award,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge, Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Application, ApprovalLog } from '@/types';
import { applicationsApi } from '@/lib/api/applications';
import { useAuthStore } from '@/lib/stores/authStore';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

export default function ApplicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [application, setApplication] = useState<Application | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadApplication();
  }, [params.id]);

  const loadApplication = async () => {
    try {
      setIsLoading(true);
      const data = await applicationsApi.getById(params.id as string);
      setApplication(data);
    } catch (error) {
      console.error('Failed to load application:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!application) return;

    try {
      setIsSubmitting(true);
      await applicationsApi.submit(application.id);
      setShowSubmitModal(false);
      loadApplication();
    } catch (error) {
      console.error('Failed to submit application:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!application) return;

    try {
      setIsSubmitting(true);
      await applicationsApi.delete(application.id);
      router.push('/applications');
    } catch (error) {
      console.error('Failed to delete application:', error);
    } finally {
      setIsSubmitting(false);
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

  const getStepName = (step: string) => {
    const names: Record<string, string> = {
      draft: 'ร่าง',
      department_head: 'หัวหน้าภาควิชา',
      vice_dean: 'รองคณบดี',
      dean: 'คณบดี',
      student_affairs: 'กองพัฒนานิสิต',
      committee: 'คณะกรรมการ',
      committee_chair: 'ประธานคณะกรรมการ',
      president: 'อธิการบดี',
      completed: 'เสร็จสิ้น',
    };
    return names[step] || step;
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'approved':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'rejected':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'returned':
        return <Clock className="w-4 h-4 text-yellow-600" />;
      default:
        return null;
    }
  };

  const isOwner = application?.userId === user?.id;
  const canEdit = isOwner && application?.status === 'draft';
  const canSubmit = isOwner && application?.status === 'draft';
  const canDelete = isOwner && application?.status === 'draft';

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="text-center py-12 text-gray-500">กำลังโหลด...</div>
      </DashboardLayout>
    );
  }

  if (!application) {
    return (
      <DashboardLayout>
        <div className="text-center py-12 text-gray-500">ไม่พบใบสมัคร</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/applications">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-1" />
                กลับ
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">รายละเอียดใบสมัคร</h1>
              <p className="text-gray-500 mt-1">
                {getAwardTypeName(application.awardType?.code)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canEdit && (
              <Link href={`/applications/${application.id}/edit`}>
                <Button variant="outline">
                  <Edit className="w-4 h-4 mr-2" />
                  แก้ไข
                </Button>
              </Link>
            )}
            {canSubmit && (
              <Button onClick={() => setShowSubmitModal(true)}>
                <Send className="w-4 h-4 mr-2" />
                ส่งใบสมัคร
              </Button>
            )}
            {canDelete && (
              <Button variant="danger" onClick={() => setShowDeleteModal(true)}>
                <Trash2 className="w-4 h-4 mr-2" />
                ลบ
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Application Info */}
            <Card>
              <CardHeader>
                <CardTitle>ข้อมูลใบสมัคร</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">สถานะ</p>
                    <StatusBadge status={application.status} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">ขั้นตอนปัจจุบัน</p>
                    <p className="font-medium">{getStepName(application.currentStep)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">รอบการสมัคร</p>
                    <p className="font-medium">{application.round?.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">วันที่สร้าง</p>
                    <p className="font-medium">
                      {format(new Date(application.createdAt), 'd MMMM yyyy HH:mm', { locale: th })}
                    </p>
                  </div>
                  {application.submittedAt && (
                    <div>
                      <p className="text-sm text-gray-500">วันที่ส่ง</p>
                      <p className="font-medium">
                        {format(new Date(application.submittedAt), 'd MMMM yyyy HH:mm', { locale: th })}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Form Data */}
            <Card>
              <CardHeader>
                <CardTitle>ข้อมูลที่กรอก</CardTitle>
              </CardHeader>
              <CardContent>
                {application.formData ? (
                  <div className="space-y-3">
                    {Object.entries(JSON.parse(application.formData)).map(([key, value]) => (
                      <div key={key} className="border-b border-gray-100 pb-3">
                        <p className="text-sm text-gray-500">{key}</p>
                        <p className="font-medium">{String(value)}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">ยังไม่มีข้อมูล</p>
                )}
              </CardContent>
            </Card>

            {/* Documents */}
            <Card>
              <CardHeader>
                <CardTitle>เอกสารประกอบ</CardTitle>
              </CardHeader>
              <CardContent>
                {application.documents && application.documents.length > 0 ? (
                  <div className="space-y-3">
                    {application.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between p-3 border border-gray-200 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="font-medium">{doc.fileName}</p>
                            <p className="text-sm text-gray-500">{doc.documentType}</p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(doc.filePath, '_blank')}
                        >
                          ดู
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">ไม่มีเอกสารประกอบ</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Applicant Info */}
            <Card>
              <CardHeader>
                <CardTitle>ข้อมูลผู้สมัคร</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium">
                      {application.user?.firstName} {application.user?.lastName}
                    </p>
                    <p className="text-sm text-gray-500">{application.user?.email}</p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">รหัสนิสิต</span>
                    <span>{application.user?.studentId || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">คณะ</span>
                    <span>{application.user?.faculty?.name || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">ภาควิชา</span>
                    <span>{application.user?.department?.name || '-'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Approval History */}
            <Card>
              <CardHeader>
                <CardTitle>ประวัติการอนุมัติ</CardTitle>
              </CardHeader>
              <CardContent>
                {application.approvalLogs && application.approvalLogs.length > 0 ? (
                  <div className="space-y-4">
                    {application.approvalLogs.map((log) => (
                      <div key={log.id} className="flex gap-3">
                        <div className="mt-1">{getActionIcon(log.action)}</div>
                        <div className="flex-1">
                          <p className="font-medium text-sm">
                            {log.approver?.firstName} {log.approver?.lastName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {getStepName(log.step)} •{' '}
                            {format(new Date(log.createdAt), 'd MMM yyyy HH:mm', { locale: th })}
                          </p>
                          {log.comment && (
                            <p className="text-sm text-gray-600 mt-1">{log.comment}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">ยังไม่มีประวัติการอนุมัติ</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Submit Modal */}
      <Modal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        title="ยืนยันการส่งใบสมัคร"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            คุณต้องการส่งใบสมัครนี้หรือไม่? หลังจากส่งแล้วจะไม่สามารถแก้ไขได้
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowSubmitModal(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting}>
              ยืนยันส่งใบสมัคร
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="ยืนยันการลบใบสมัคร"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            คุณต้องการลบใบสมัครนี้หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              ยกเลิก
            </Button>
            <Button variant="danger" onClick={handleDelete} isLoading={isSubmitting}>
              ยืนยันลบ
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
