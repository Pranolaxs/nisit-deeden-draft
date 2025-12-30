'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Edit, Calendar, Users, Play, Pause, CheckCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { ApplicationRound, Campus } from '@/types';
import  adminApi  from '@/lib/api/admin';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

export default function AdminRoundsPage() {
  const [rounds, setRounds] = useState<ApplicationRound[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCampus, setSelectedCampus] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingRound, setEditingRound] = useState<ApplicationRound | null>(null);
  const [form, setForm] = useState({
    campusId: '',
    academicYear: new Date().getFullYear() + 543,
    semester: 'first',
    name: '',
    startDate: '',
    endDate: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [selectedCampus, selectedStatus]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [roundsData, campusesData] = await Promise.all([
        adminApi.getRounds({ campusId: selectedCampus, status: selectedStatus }),
        adminApi.getCampuses(),
      ]);
      setRounds(roundsData.data);
      setCampuses(campusesData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingRound(null);
    setForm({
      campusId: '',
      academicYear: new Date().getFullYear() + 543,
      semester: 'first',
      name: '',
      startDate: '',
      endDate: '',
    });
    setShowModal(true);
  };

  const handleEdit = (round: ApplicationRound) => {
    setEditingRound(round);
    setForm({
      campusId: round.campusId,
      academicYear: round.academicYear,
      semester: round.semester,
      name: round.name,
      startDate: format(new Date(round.startDate), 'yyyy-MM-dd'),
      endDate: format(new Date(round.endDate), 'yyyy-MM-dd'),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      setIsSubmitting(true);
      if (editingRound) {
        await adminApi.updateRound(editingRound.id, form);
      } else {
        await adminApi.createRound(form);
      }
      setShowModal(false);
      loadData();
    } catch (error) {
      console.error('Failed to save round:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (roundId: string, status: string) => {
    try {
      await adminApi.updateRoundStatus(roundId, status);
      loadData();
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return <Badge variant="default">ร่าง</Badge>;
      case 'open':
        return <Badge variant="success">เปิดรับสมัคร</Badge>;
      case 'closed':
        return <Badge variant="warning">ปิดรับสมัคร</Badge>;
      case 'completed':
        return <Badge variant="info">เสร็จสิ้น</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">จัดการรอบการสมัคร</h1>
            <p className="text-gray-500 mt-1">สร้างและจัดการรอบการรับสมัครนิสิตดีเด่น</p>
          </div>
          <Button onClick={handleCreate}>
            <Plus className="w-4 h-4 mr-2" />
            สร้างรอบใหม่
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-4">
              <div className="w-48">
                <Select
                  value={selectedCampus}
                  onChange={(e) => setSelectedCampus(e.target.value)}
                  options={[
                    { value: '', label: 'ทุกวิทยาเขต' },
                    ...campuses.map((c) => ({ value: c.id, label: c.name })),
                  ]}
                />
              </div>
              <div className="w-48">
                <Select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  options={[
                    { value: '', label: 'ทุกสถานะ' },
                    { value: 'draft', label: 'ร่าง' },
                    { value: 'open', label: 'เปิดรับสมัคร' },
                    { value: 'closed', label: 'ปิดรับสมัคร' },
                    { value: 'completed', label: 'เสร็จสิ้น' },
                  ]}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Rounds List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
            <div className="col-span-full text-center py-8 text-gray-500">กำลังโหลด...</div>
          ) : rounds.length === 0 ? (
            <div className="col-span-full text-center py-8 text-gray-500">ไม่พบรอบการสมัคร</div>
          ) : (
            rounds.map((round) => (
              <Card key={round.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-medium text-gray-900">{round.name}</h3>
                      <p className="text-sm text-gray-500">{round.campus?.name}</p>
                    </div>
                    {getStatusBadge(round.status)}
                  </div>

                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>
                        ปีการศึกษา {round.academicYear} ภาค{round.semester === 'first' ? 'ต้น' : 'ปลาย'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {format(new Date(round.startDate), 'd MMM yyyy', { locale: th })} -{' '}
                        {format(new Date(round.endDate), 'd MMM yyyy', { locale: th })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(round)}>
                      <Edit className="w-4 h-4 mr-1" />
                      แก้ไข
                    </Button>
                    {round.status === 'draft' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStatusChange(round.id, 'open')}
                      >
                        <Play className="w-4 h-4 mr-1 text-green-600" />
                        เปิดรับสมัคร
                      </Button>
                    )}
                    {round.status === 'open' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStatusChange(round.id, 'closed')}
                      >
                        <Pause className="w-4 h-4 mr-1 text-yellow-600" />
                        ปิดรับสมัคร
                      </Button>
                    )}
                    {round.status === 'closed' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStatusChange(round.id, 'completed')}
                      >
                        <CheckCircle className="w-4 h-4 mr-1 text-blue-600" />
                        เสร็จสิ้น
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingRound ? 'แก้ไขรอบการสมัคร' : 'สร้างรอบการสมัครใหม่'}
      >
        <div className="space-y-4">
          <Select
            label="วิทยาเขต"
            value={form.campusId}
            onChange={(e) => setForm({ ...form, campusId: e.target.value })}
            options={[
              { value: '', label: 'เลือกวิทยาเขต' },
              ...campuses.map((c) => ({ value: c.id, label: c.name })),
            ]}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="ปีการศึกษา (พ.ศ.)"
              type="number"
              value={form.academicYear}
              onChange={(e) => setForm({ ...form, academicYear: parseInt(e.target.value) })}
              required
            />
            <Select
              label="ภาคการศึกษา"
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value })}
              options={[
                { value: 'first', label: 'ภาคต้น' },
                { value: 'second', label: 'ภาคปลาย' },
              ]}
              required
            />
          </div>

          <Input
            label="ชื่อรอบการสมัคร"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="เช่น รอบที่ 1 ประจำปีการศึกษา 2567"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="วันเริ่มต้น"
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              required
            />
            <Input
              label="วันสิ้นสุด"
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => setShowModal(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSave} isLoading={isSubmitting}>
              {editingRound ? 'บันทึก' : 'สร้างรอบ'}
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
