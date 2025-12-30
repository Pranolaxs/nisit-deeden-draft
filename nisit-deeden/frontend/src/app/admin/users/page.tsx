'use client';

import React, { useState, useEffect } from 'react';
import { Search, Edit, UserPlus, Filter } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { User, Role, Campus, Faculty, Department } from '@/types';
import  adminApi  from '@/lib/api/admin';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedCampus, setSelectedCampus] = useState('');

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    studentId: '',
    campusId: '',
    facultyId: '',
    departmentId: '',
    roleCodes: [] as string[],
    isActive: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [search, selectedRole, selectedCampus]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [usersData, rolesData, campusesData] = await Promise.all([
        adminApi.getUsers({ search, role: selectedRole, campusId: selectedCampus }),
        adminApi.getRoles(),
        adminApi.getCampuses(),
      ]);
      setUsers(usersData.data);
      setRoles(rolesData);
      setCampuses(campusesData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadFaculties = async (campusId: string) => {
    try {
      const data = await adminApi.getFaculties(campusId);
      setFaculties(data);
    } catch (error) {
      console.error('Failed to load faculties:', error);
    }
  };

  const loadDepartments = async (facultyId: string) => {
    try {
      const data = await adminApi.getDepartments(facultyId);
      setDepartments(data);
    } catch (error) {
      console.error('Failed to load departments:', error);
    }
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setEditForm({
      firstName: user.firstName,
      lastName: user.lastName,
      studentId: user.studentId || '',
      campusId: user.campusId || '',
      facultyId: user.facultyId || '',
      departmentId: user.departmentId || '',
      roleCodes: user.roles?.map((ur) => ur.role?.code || '') || [],
      isActive: user.isActive,
    });
    if (user.campusId) loadFaculties(user.campusId);
    if (user.facultyId) loadDepartments(user.facultyId);
    setShowEditModal(true);
  };

  const handleSave = async () => {
    if (!editingUser) return;

    try {
      setIsSubmitting(true);
      await adminApi.updateUser(editingUser.id, editForm);
      setShowEditModal(false);
      setEditingUser(null);
      loadData();
    } catch (error) {
      console.error('Failed to update user:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRoleBadgeVariant = (code: string): 'default' | 'success' | 'warning' | 'danger' | 'info' => {
    switch (code) {
      case 'admin':
        return 'danger';
      case 'committee_chair':
      case 'president':
        return 'warning';
      case 'committee':
      case 'student_affairs':
        return 'info';
      case 'dean':
      case 'vice_dean':
      case 'department_head':
        return 'success';
      default:
        return 'default';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">จัดการผู้ใช้</h1>
            <p className="text-gray-500 mt-1">จัดการข้อมูลและสิทธิ์ผู้ใช้ในระบบ</p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="ค้นหาชื่อ, อีเมล, รหัสนิสิต..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="w-48">
                <Select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  options={[
                    { value: '', label: 'ทุกบทบาท' },
                    ...roles.map((r) => ({ value: r.code, label: r.name })),
                  ]}
                />
              </div>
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
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle>รายชื่อผู้ใช้ ({users.length} คน)</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">กำลังโหลด...</div>
            ) : users.length === 0 ? (
              <div className="text-center py-8 text-gray-500">ไม่พบผู้ใช้</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-medium text-gray-500">ชื่อ-นามสกุล</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">อีเมล</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">รหัสนิสิต</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">วิทยาเขต</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">บทบาท</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">สถานะ</th>
                      <th className="text-right py-3 px-4 font-medium text-gray-500">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                              <span className="text-green-600 font-medium text-sm">
                                {user.firstName[0]}
                              </span>
                            </div>
                            <span className="font-medium">
                              {user.firstName} {user.lastName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-600">{user.email}</td>
                        <td className="py-3 px-4 text-gray-600">{user.studentId || '-'}</td>
                        <td className="py-3 px-4 text-gray-600">{user.campus?.name || '-'}</td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1">
                            {user.roles?.map((ur) => (
                              <Badge
                                key={ur.id}
                                variant={getRoleBadgeVariant(ur.role?.code || '')}
                              >
                                {ur.role?.name}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={user.isActive ? 'success' : 'danger'}>
                            {user.isActive ? 'ใช้งาน' : 'ปิดใช้งาน'}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(user)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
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

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingUser(null);
        }}
        title="แก้ไขข้อมูลผู้ใช้"
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="ชื่อ"
              value={editForm.firstName}
              onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
            />
            <Input
              label="นามสกุล"
              value={editForm.lastName}
              onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
            />
          </div>

          <Input
            label="รหัสนิสิต"
            value={editForm.studentId}
            onChange={(e) => setEditForm({ ...editForm, studentId: e.target.value })}
          />

          <Select
            label="วิทยาเขต"
            value={editForm.campusId}
            onChange={(e) => {
              setEditForm({ ...editForm, campusId: e.target.value, facultyId: '', departmentId: '' });
              if (e.target.value) loadFaculties(e.target.value);
            }}
            options={[
              { value: '', label: 'เลือกวิทยาเขต' },
              ...campuses.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />

          <Select
            label="คณะ"
            value={editForm.facultyId}
            onChange={(e) => {
              setEditForm({ ...editForm, facultyId: e.target.value, departmentId: '' });
              if (e.target.value) loadDepartments(e.target.value);
            }}
            options={[
              { value: '', label: 'เลือกคณะ' },
              ...faculties.map((f) => ({ value: f.id, label: f.name })),
            ]}
            disabled={!editForm.campusId}
          />

          <Select
            label="ภาควิชา"
            value={editForm.departmentId}
            onChange={(e) => setEditForm({ ...editForm, departmentId: e.target.value })}
            options={[
              { value: '', label: 'เลือกภาควิชา' },
              ...departments.map((d) => ({ value: d.id, label: d.name })),
            ]}
            disabled={!editForm.facultyId}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">บทบาท</label>
            <div className="grid grid-cols-2 gap-2">
              {roles.map((role) => (
                <label key={role.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.roleCodes.includes(role.code)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setEditForm({
                          ...editForm,
                          roleCodes: [...editForm.roleCodes, role.code],
                        });
                      } else {
                        setEditForm({
                          ...editForm,
                          roleCodes: editForm.roleCodes.filter((c) => c !== role.code),
                        });
                      }
                    }}
                    className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                  />
                  <span className="text-sm text-gray-700">{role.name}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={editForm.isActive}
              onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
              className="rounded border-gray-300 text-green-600 focus:ring-green-500"
            />
            <span className="text-sm text-gray-700">เปิดใช้งานบัญชี</span>
          </label>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowEditModal(false);
                setEditingUser(null);
              }}
            >
              ยกเลิก
            </Button>
            <Button onClick={handleSave} isLoading={isSubmitting}>
              บันทึก
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
