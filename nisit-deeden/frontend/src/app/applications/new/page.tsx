'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Upload, X, FileText, AlertCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { AwardType, ApplicationRound } from '@/types';
import { applicationsApi } from '@/lib/api/applications';
import { awardTypeApi, roundApi } from '@/lib/api/admin';

const applicationSchema = z.object({
  roundId: z.string().min(1, 'กรุณาเลือกรอบการสมัคร'),
  awardTypeId: z.string().min(1, 'กรุณาเลือกประเภทรางวัล'),
  activityHours: z.string().optional(),
  projectTitle: z.string().optional(),
  projectDescription: z.string().optional(),
  achievements: z.string().optional(),
  reason: z.string().min(10, 'กรุณากรอกเหตุผลอย่างน้อย 10 ตัวอักษร'),
});

type ApplicationFormData = z.infer<typeof applicationSchema>;

export default function NewApplicationPage() {
  const router = useRouter();
  const [rounds, setRounds] = useState<ApplicationRound[]>([]);
  const [awardTypes, setAwardTypes] = useState<AwardType[]>([]);
  const [selectedAwardType, setSelectedAwardType] = useState<string>('');
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationSchema),
  });

  const watchAwardType = watch('awardTypeId');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setSelectedAwardType(watchAwardType || '');
  }, [watchAwardType]);

  const loadData = async () => {
    try {
      const [roundsData, awardTypesData] = await Promise.all([
        roundApi.list(),
        awardTypeApi.list(),
      ]);
      setRounds(roundsData.filter((r) => r.status === 'open'));
      setAwardTypes(awardTypesData.filter((a) => a.isActive));
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const validFiles = selectedFiles.filter((file) => {
      const isValid =
        file.type === 'application/pdf' ||
        file.type === 'application/zip' ||
        file.type === 'application/x-zip-compressed';
      const isValidSize = file.size <= 10 * 1024 * 1024; // 10MB
      return isValid && isValidSize;
    });
    setFiles([...files, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: ApplicationFormData) => {
    try {
      setIsSubmitting(true);
      setError(null);

      // Create application
      const application = await applicationsApi.create({
        roundId: data.roundId,
        awardTypeId: data.awardTypeId,
        formData: {
          activityHours: data.activityHours,
          projectTitle: data.projectTitle,
          projectDescription: data.projectDescription,
          achievements: data.achievements,
          reason: data.reason,
        },
      });

      // Upload files
      for (const file of files) {
        await applicationsApi.uploadDocument(application.id, 'supporting_document', file);
      }

      router.push(`/applications/${application.id}`);
    } catch (err) {
      setError('เกิดข้อผิดพลาดในการสร้างใบสมัคร กรุณาลองใหม่อีกครั้ง');
      console.error('Failed to create application:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getAwardTypeFields = () => {
    const awardType = awardTypes.find((a) => a.id === selectedAwardType);
    if (!awardType) return null;

    switch (awardType.code) {
      case 'extracurricular':
        return (
          <div className="space-y-4">
            <Input
              label="จำนวนชั่วโมงกิจกรรม"
              type="number"
              placeholder="เช่น 100"
              {...register('activityHours')}
              error={errors.activityHours?.message}
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                รายละเอียดกิจกรรมที่เข้าร่วม
              </label>
              <textarea
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                rows={4}
                placeholder="อธิบายกิจกรรมที่เข้าร่วม ตำแหน่ง และผลงานที่โดดเด่น"
                {...register('achievements')}
              />
            </div>
          </div>
        );

      case 'innovation':
        return (
          <div className="space-y-4">
            <Input
              label="ชื่อโครงการ/ผลงาน"
              placeholder="ระบุชื่อโครงการหรือผลงานนวัตกรรม"
              {...register('projectTitle')}
              error={errors.projectTitle?.message}
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                รายละเอียดโครงการ
              </label>
              <textarea
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                rows={4}
                placeholder="อธิบายรายละเอียดโครงการ แนวคิด และผลกระทบ"
                {...register('projectDescription')}
              />
            </div>
          </div>
        );

      case 'good_conduct':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ผลงานด้านความประพฤติดี
              </label>
              <textarea
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                rows={4}
                placeholder="อธิบายผลงานด้านความประพฤติดี การช่วยเหลือสังคม หรือกิจกรรมจิตอาสา"
                {...register('achievements')}
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">สมัครนิสิตดีเด่น</h1>
          <p className="text-gray-500 mt-1">กรอกข้อมูลเพื่อเสนอตนเองเป็นนิสิตดีเด่น</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3 text-red-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Round Selection */}
          <Card>
            <CardHeader>
              <CardTitle>รอบการสมัคร</CardTitle>
              <CardDescription>เลือกรอบการสมัครที่ต้องการ</CardDescription>
            </CardHeader>
            <CardContent>
              {rounds.length === 0 ? (
                <div className="text-center py-4 text-gray-500">
                  ไม่มีรอบการสมัครที่เปิดอยู่ในขณะนี้
                </div>
              ) : (
                <Select
                  label="รอบการสมัคร"
                  options={rounds.map((r) => ({
                    value: r.id,
                    label: `${r.name} (ปีการศึกษา ${r.academicYear})`,
                  }))}
                  placeholder="เลือกรอบการสมัคร"
                  required
                  {...register('roundId')}
                  error={errors.roundId?.message}
                />
              )}
            </CardContent>
          </Card>

          {/* Award Type Selection */}
          <Card>
            <CardHeader>
              <CardTitle>ประเภทรางวัล</CardTitle>
              <CardDescription>
                เลือกประเภทรางวัลที่ต้องการสมัคร (สมัครได้ 1 ประเภทต่อรอบ)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                label="ประเภทรางวัล"
                options={awardTypes.map((a) => ({
                  value: a.id,
                  label: a.name,
                }))}
                placeholder="เลือกประเภทรางวัล"
                required
                {...register('awardTypeId')}
                error={errors.awardTypeId?.message}
              />

              {selectedAwardType && (
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-700">
                    {awardTypes.find((a) => a.id === selectedAwardType)?.description}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Dynamic Form Fields */}
          {selectedAwardType && (
            <Card>
              <CardHeader>
                <CardTitle>ข้อมูลเพิ่มเติม</CardTitle>
                <CardDescription>
                  กรอกข้อมูลตามประเภทรางวัลที่เลือก
                </CardDescription>
              </CardHeader>
              <CardContent>{getAwardTypeFields()}</CardContent>
            </Card>
          )}

          {/* Reason */}
          <Card>
            <CardHeader>
              <CardTitle>เหตุผลในการสมัคร</CardTitle>
              <CardDescription>
                อธิบายเหตุผลที่คุณควรได้รับรางวัลนิสิตดีเด่น
              </CardDescription>
            </CardHeader>
            <CardContent>
              <textarea
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                rows={6}
                placeholder="อธิบายเหตุผลและคุณสมบัติของคุณ..."
                {...register('reason')}
              />
              {errors.reason && (
                <p className="mt-1 text-sm text-red-500">{errors.reason.message}</p>
              )}
            </CardContent>
          </Card>

          {/* File Upload */}
          <Card>
            <CardHeader>
              <CardTitle>เอกสารประกอบ</CardTitle>
              <CardDescription>
                อัปโหลดเอกสารประกอบการสมัคร (PDF หรือ ZIP ขนาดไม่เกิน 10MB)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <input
                  type="file"
                  id="file-upload"
                  className="hidden"
                  accept=".pdf,.zip"
                  multiple
                  onChange={handleFileChange}
                />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer flex flex-col items-center"
                >
                  <Upload className="w-10 h-10 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-600">
                    คลิกเพื่ออัปโหลด หรือลากไฟล์มาวาง
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    รองรับ PDF, ZIP (สูงสุด 10MB)
                  </p>
                </label>
              </div>

              {files.length > 0 && (
                <div className="space-y-2">
                  {files.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-sm font-medium text-gray-700">{file.name}</p>
                          <p className="text-xs text-gray-500">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="p-1 hover:bg-gray-200 rounded"
                      >
                        <X className="w-4 h-4 text-gray-500" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex items-center justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              ยกเลิก
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              disabled={rounds.length === 0}
            >
              บันทึกใบสมัคร
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
