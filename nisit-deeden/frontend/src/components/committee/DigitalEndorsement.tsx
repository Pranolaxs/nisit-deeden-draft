'use client';

import React, { useState } from 'react';
import { PenTool, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

interface DigitalEndorsementProps {
  applicationId: string;
  applicantName: string;
  awardType: string;
  onEndorse: (comment?: string) => Promise<void>;
  isEndorsed?: boolean;
  endorsedBy?: {
    name: string;
    date: string;
  };
}

export function DigitalEndorsement({
  applicationId,
  applicantName,
  awardType,
  onEndorse,
  isEndorsed = false,
  endorsedBy,
}: DigitalEndorsementProps) {
  const [showModal, setShowModal] = useState(false);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const handleEndorse = async () => {
    if (!agreed) return;

    try {
      setIsSubmitting(true);
      await onEndorse(comment);
      setShowModal(false);
    } catch (error) {
      console.error('Failed to endorse:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isEndorsed && endorsedBy) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
          <div>
            <h4 className="font-medium text-green-800">ลงนามรับรองแล้ว</h4>
            <p className="text-sm text-green-700 mt-1">
              ลงนามโดย: {endorsedBy.name}
            </p>
            <p className="text-sm text-green-600">
              วันที่: {format(new Date(endorsedBy.date), 'd MMMM yyyy เวลา HH:mm น.', { locale: th })}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="font-medium text-yellow-800">รอการลงนามรับรอง</h4>
            <p className="text-sm text-yellow-700 mt-1">
              ใบสมัครนี้ผ่านการโหวตจากคณะกรรมการแล้ว รอการลงนามรับรองจากประธานคณะกรรมการ
            </p>
            <Button
              className="mt-3"
              onClick={() => setShowModal(true)}
            >
              <PenTool className="w-4 h-4 mr-2" />
              ลงนามรับรอง
            </Button>
          </div>
        </div>
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="ลงนามรับรองนิสิตดีเด่น"
        size="lg"
      >
        <div className="space-y-6">
          {/* Certificate Preview */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
            <div className="text-sm text-gray-500 mb-2">หนังสือรับรอง</div>
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              รางวัลนิสิตดีเด่น มหาวิทยาลัยเกษตรศาสตร์
            </h3>
            <div className="space-y-2 text-gray-700">
              <p>ขอรับรองว่า</p>
              <p className="text-lg font-semibold text-green-700">{applicantName}</p>
              <p>ได้รับการพิจารณาคัดเลือกให้ได้รับรางวัลนิสิตดีเด่น</p>
              <p className="font-medium">{awardType}</p>
            </div>
          </div>

          {/* Comment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ความคิดเห็นเพิ่มเติม (ถ้ามี)
            </label>
            <textarea
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="ระบุความคิดเห็นเพิ่มเติม..."
            />
          </div>

          {/* Agreement */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-1 rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <span className="text-sm text-blue-800">
                ข้าพเจ้าขอรับรองว่าได้ตรวจสอบข้อมูลและผลการโหวตของคณะกรรมการแล้ว
                และยืนยันที่จะลงนามรับรองให้นิสิตท่านนี้ได้รับรางวัลนิสิตดีเด่น
                การลงนามนี้มีผลทางดิจิทัลเทียบเท่าการลงนามด้วยลายมือ
              </span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowModal(false)}>
              ยกเลิก
            </Button>
            <Button
              onClick={handleEndorse}
              isLoading={isSubmitting}
              disabled={!agreed}
            >
              <PenTool className="w-4 h-4 mr-2" />
              ยืนยันลงนามรับรอง
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
