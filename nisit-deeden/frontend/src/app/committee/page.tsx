'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ThumbsUp, ThumbsDown, Eye, User, Vote, CheckCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Application, CommitteeVote } from '@/types';
import { committeeApi } from '@/lib/api/committee';
import { useAuthStore } from '@/lib/stores/authStore';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

export default function CommitteePage() {
  const { hasRole } = useAuthStore();
  const isChair = hasRole('committee_chair');

  const [applications, setApplications] = useState<Application[]>([]);
  const [myVotes, setMyVotes] = useState<Record<string, CommitteeVote | null>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [showVoteModal, setShowVoteModal] = useState(false);
  const [voteType, setVoteType] = useState<'approve' | 'reject'>('approve');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      setIsLoading(true);
      const data = await committeeApi.getPendingApplications();
      setApplications(data);

      // Load my votes for each application
      const votes: Record<string, CommitteeVote | null> = {};
      for (const app of data) {
        const vote = await committeeApi.getMyVote(app.id);
        votes[app.id] = vote;
      }
      setMyVotes(votes);
    } catch (error) {
      console.error('Failed to load applications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVote = async () => {
    if (!selectedApp) return;

    try {
      setIsSubmitting(true);
      const vote = await committeeApi.vote(selectedApp.id, {
        vote: voteType,
        comment,
      });
      setMyVotes({ ...myVotes, [selectedApp.id]: vote });
      setShowVoteModal(false);
      setSelectedApp(null);
      setComment('');
    } catch (error) {
      console.error('Failed to vote:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEndorse = async (appId: string) => {
    if (!confirm('คุณต้องการลงนามรับรองใบสมัครนี้หรือไม่?')) return;

    try {
      await committeeApi.endorse(appId);
      loadApplications();
    } catch (error) {
      console.error('Failed to endorse:', error);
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

  const getVoteStats = (app: Application) => {
    const votes = app.votes || [];
    const approves = votes.filter((v) => v.vote === 'approve').length;
    const rejects = votes.filter((v) => v.vote === 'reject').length;
    return { approves, rejects, total: votes.length };
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isChair ? 'คณะกรรมการ (ประธาน)' : 'คณะกรรมการพิจารณา'}
          </h1>
          <p className="text-gray-500 mt-1">
            {isChair
              ? 'พิจารณาและลงนามรับรองผลการโหวต'
              : 'ลงคะแนนเห็นชอบหรือไม่เห็นชอบนิสิตดีเด่น'}
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Vote className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{applications.length}</p>
                <p className="text-sm text-gray-500">รอการพิจารณา</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <ThumbsUp className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {Object.values(myVotes).filter((v) => v?.vote === 'approve').length}
                </p>
                <p className="text-sm text-gray-500">โหวตเห็นชอบ</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <ThumbsDown className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {Object.values(myVotes).filter((v) => v?.vote === 'reject').length}
                </p>
                <p className="text-sm text-gray-500">โหวตไม่เห็นชอบ</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Applications List */}
        <Card>
          <CardHeader>
            <CardTitle>รายการผู้สมัครนิสิตดีเด่น</CardTitle>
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
                {applications.map((app) => {
                  const myVote = myVotes[app.id];
                  const stats = getVoteStats(app);

                  return (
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
                              {myVote && (
                                <Badge
                                  variant={myVote.vote === 'approve' ? 'success' : 'danger'}
                                >
                                  {myVote.vote === 'approve' ? 'โหวตเห็นชอบแล้ว' : 'โหวตไม่เห็นชอบแล้ว'}
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <ThumbsUp className="w-4 h-4 text-green-500" />
                                {stats.approves}
                              </span>
                              <span className="flex items-center gap-1">
                                <ThumbsDown className="w-4 h-4 text-red-500" />
                                {stats.rejects}
                              </span>
                              <span>รวม {stats.total} คะแนน</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link href={`/applications/${app.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="w-4 h-4 mr-1" />
                              ดูรายละเอียด
                            </Button>
                          </Link>
                          {!myVote && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedApp(app);
                                  setVoteType('approve');
                                  setShowVoteModal(true);
                                }}
                              >
                                <ThumbsUp className="w-4 h-4 mr-1 text-green-600" />
                                เห็นชอบ
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedApp(app);
                                  setVoteType('reject');
                                  setShowVoteModal(true);
                                }}
                              >
                                <ThumbsDown className="w-4 h-4 mr-1 text-red-600" />
                                ไม่เห็นชอบ
                              </Button>
                            </>
                          )}
                          {isChair && app.status === 'committee_approved' && (
                            <Button
                              size="sm"
                              onClick={() => handleEndorse(app.id)}
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              ลงนามรับรอง
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Vote Modal */}
      <Modal
        isOpen={showVoteModal}
        onClose={() => {
          setShowVoteModal(false);
          setSelectedApp(null);
          setComment('');
        }}
        title={voteType === 'approve' ? 'ยืนยันการเห็นชอบ' : 'ยืนยันการไม่เห็นชอบ'}
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            คุณต้องการ{voteType === 'approve' ? 'เห็นชอบ' : 'ไม่เห็นชอบ'}ใบสมัครของ{' '}
            <strong>
              {selectedApp?.user?.firstName} {selectedApp?.user?.lastName}
            </strong>{' '}
            หรือไม่?
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ความคิดเห็น {voteType === 'reject' && <span className="text-red-500">*</span>}
            </label>
            <textarea
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="ระบุความคิดเห็นเพิ่มเติม..."
              required={voteType === 'reject'}
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowVoteModal(false);
                setSelectedApp(null);
                setComment('');
              }}
            >
              ยกเลิก
            </Button>
            <Button
              variant={voteType === 'approve' ? 'primary' : 'danger'}
              onClick={handleVote}
              isLoading={isSubmitting}
              disabled={voteType === 'reject' && !comment.trim()}
            >
              ยืนยัน{voteType === 'approve' ? 'เห็นชอบ' : 'ไม่เห็นชอบ'}
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
