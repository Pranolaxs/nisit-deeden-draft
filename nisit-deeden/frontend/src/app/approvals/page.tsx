'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { CheckCircle, XCircle, Eye, Clock, User } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge, Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Application } from '@/types';
import { approvalsApi } from '@/lib/api/approvals';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

export default function ApprovalsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadPendingApprovals();
  }, []);

  const loadPendingApprovals = async () => {
    try {
      setIsLoading(true);
      const data = await approvalsApi.getPending();
      setApplications(data);
    } catch (error) {
      console.error('Failed to load pending approvals:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedApp) return;

    try {
      setIsSubmitting(true);
      await approvalsApi.approve(selectedApp.id, { comment });
      setApplications(applications.filter((app) => app.id !== selectedApp.id));
      setShowApproveModal(false);
      setSelectedApp(null);
      setComment('');
    } catch (error) {
      console.error('Failed to approve:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!selectedApp || !comment.trim()) return;

    try {
      setIsSubmitting(true);
      await approvalsApi.reject(selectedApp.id, { comment });
      setApplications(applications.filter((app) => app.id !== selectedApp.id));
      setShowRejectModal(false);
      setSelectedApp(null);
      setComment('');
    } catch (error) {
      console.error('Failed to reject:', error);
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">รอการอนุมัติ</h1>
          <p className="text-gray-500 mt-1">ใบสมัครที่รอการพิจารณาจากคุณ</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{applications.length}</p>
                <p className="text-sm text-gray-500">รอการพิจารณา</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pending Approvals List */}
        <Card>
          <CardHeader>
            <CardTitle>รายการรอการอนุมัติ</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">กำลังโหลด...</div>
            ) : applications.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle className="w-12 h-12 text-green-300 mx-auto" />
                <p className="mt-4 text-gray-500">ไม่มีใบสมัครที่รอการพิจารณา</p>
              </div>
            ) : (
              <div className="space-y-4">
                {applications.map((app) => (
                  <div
                    key={app.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                          <User className="w-6 h-6 text-green-600" />
                        </div>
                        <div>
                          <h3 className="font-medium text-gray-900">
                            {app.user?.firstName} {app.user?.lastName}
                          </h3>
                          <p className="text-sm text-gray-500">
                            รหัสนิสิต: {app.user?.studentId || '-'}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="info">
                              {getAwardTypeName(app.awardType?.code)}
                            </Badge>
                            <StatusBadge status={app.status} />
                          </div>
                          <p className="text-xs text-gray-400 mt-2">
                            ส่งเมื่อ:{' '}
                            {app.submittedAt
                              ? format(new Date(app.submittedAt), 'd MMM yyyy HH:mm', {
                                  locale: th,
                                })
                              : '-'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link href={`/applications/${app.id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="w-4 h-4 mr-1" />
                            ดูรายละเอียด
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedApp(app);
                            setShowApproveModal(true);
                          }}
                        >
                          <CheckCircle className="w-4 h-4 mr-1 text-green-600" />
                          เห็นชอบ
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedApp(app);
                            setShowRejectModal(true);
                          }}
                        >
                          <XCircle className="w-4 h-4 mr-1 text-red-600" />
                          ไม่เห็นชอบ
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Approve Modal */}
      <Modal
        isOpen={showApproveModal}
        onClose={() => {
          setShowApproveModal(false);
          setSelectedApp(null);
          setComment('');
        }}
        title="ยืนยันการเห็นชอบ"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            คุณต้องการเห็นชอบใบสมัครของ{' '}
            <strong>
              {selectedApp?.user?.firstName} {selectedApp?.user?.lastName}
            </strong>{' '}
            หรือไม่?
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ความคิดเห็น (ถ้ามี)
            </label>
            <textarea
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="ระบุความคิดเห็นเพิ่มเติม..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowApproveModal(false);
                setSelectedApp(null);
                setComment('');
              }}
            >
              ยกเลิก
            </Button>
            <Button onClick={handleApprove} isLoading={isSubmitting}>
              ยืนยันเห็นชอบ
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={showRejectModal}
        onClose={() => {
          setShowRejectModal(false);
          setSelectedApp(null);
          setComment('');
        }}
        title="ยืนยันการไม่เห็นชอบ"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            คุณต้องการไม่เห็นชอบใบสมัครของ{' '}
            <strong>
              {selectedApp?.user?.firstName} {selectedApp?.user?.lastName}
            </strong>{' '}
            หรือไม่?
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              เหตุผล <span className="text-red-500">*</span>
            </label>
            <textarea
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="กรุณาระบุเหตุผลในการไม่เห็นชอบ..."
              required
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowRejectModal(false);
                setSelectedApp(null);
                setComment('');
              }}
            >
              ยกเลิก
            </Button>
            <Button
              variant="danger"
              onClick={handleReject}
              isLoading={isSubmitting}
              disabled={!comment.trim()}
            >
              ยืนยันไม่เห็นชอบ
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
