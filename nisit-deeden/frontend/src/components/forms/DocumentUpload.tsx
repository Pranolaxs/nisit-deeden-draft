'use client';

import React, { useState, useRef } from 'react';
import { Upload, File, X, Download, Eye } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ApplicationDocument } from '@/types';

interface DocumentUploadProps {
  documents: ApplicationDocument[];
  requiredDocuments: string[];
  onUpload: (file: File, documentType: string) => Promise<void>;
  onDelete: (documentId: string) => Promise<void>;
  disabled?: boolean;
}

export function DocumentUpload({
  documents,
  requiredDocuments,
  onUpload,
  onDelete,
  disabled = false,
}: DocumentUploadProps) {
  const [uploading, setUploading] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleFileSelect = async (documentType: string, file: File) => {
    try {
      setUploading(documentType);
      await onUpload(file, documentType);
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploading(null);
    }
  };

  const handleDelete = async (documentId: string) => {
    if (!confirm('คุณต้องการลบเอกสารนี้หรือไม่?')) return;

    try {
      setDeleting(documentId);
      await onDelete(documentId);
    } catch (error) {
      console.error('Delete failed:', error);
    } finally {
      setDeleting(null);
    }
  };

  const getDocumentByType = (type: string) => {
    return documents.find((doc) => doc.documentType === type);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-4">
      <h3 className="font-medium text-gray-900">เอกสารประกอบ</h3>

      {/* Required Documents */}
      {requiredDocuments.map((docType) => {
        const existingDoc = getDocumentByType(docType);
        const isUploading = uploading === docType;

        return (
          <div
            key={docType}
            className={`border rounded-lg p-4 ${
              existingDoc ? 'border-green-200 bg-green-50' : 'border-gray-200'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900">{docType}</span>
                  <span className="text-xs text-red-500">*จำเป็น</span>
                </div>

                {existingDoc ? (
                  <div className="mt-2 flex items-center gap-3">
                    <File className="w-5 h-5 text-green-600" />
                    <div className="flex-1">
                      <p className="text-sm text-gray-700">{existingDoc.fileName}</p>
                      <p className="text-xs text-gray-500">{formatFileSize(existingDoc.fileSize)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(existingDoc.filePath, '_blank')}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {!disabled && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(existingDoc.id)}
                          isLoading={deleting === existingDoc.id}
                        >
                          <X className="w-4 h-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-2">
                    <input
                      ref={(el) => { fileInputRefs.current[docType] = el; }}
                      type="file"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(docType, file);
                      }}
                      className="hidden"
                      disabled={disabled}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRefs.current[docType]?.click()}
                      isLoading={isUploading}
                      disabled={disabled}
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      อัปโหลดเอกสาร
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Additional Documents */}
      <div className="border border-dashed border-gray-300 rounded-lg p-4">
        <div className="text-center">
          <Upload className="w-8 h-8 text-gray-400 mx-auto" />
          <p className="mt-2 text-sm text-gray-600">เอกสารเพิ่มเติม (ถ้ามี)</p>
          <input
            ref={(el) => { fileInputRefs.current['additional'] = el; }}
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelect('supporting_document', file);
            }}
            className="hidden"
            disabled={disabled}
          />
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => fileInputRefs.current['additional']?.click()}
            isLoading={uploading === 'supporting_document'}
            disabled={disabled}
          >
            เลือกไฟล์
          </Button>
          <p className="mt-2 text-xs text-gray-500">
            รองรับไฟล์ PDF, DOC, DOCX, JPG, PNG ขนาดไม่เกิน 10MB
          </p>
        </div>
      </div>

      {/* Additional uploaded documents */}
      {documents
        .filter((doc) => !requiredDocuments.includes(doc.documentType))
        .map((doc) => (
          <div key={doc.id} className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <File className="w-5 h-5 text-gray-400" />
              <div className="flex-1">
                <p className="text-sm text-gray-700">{doc.fileName}</p>
                <p className="text-xs text-gray-500">
                  {doc.documentType} • {formatFileSize(doc.fileSize)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => window.open(doc.filePath, '_blank')}
                >
                  <Eye className="w-4 h-4" />
                </Button>
                {!disabled && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(doc.id)}
                    isLoading={deleting === doc.id}
                  >
                    <X className="w-4 h-4 text-red-500" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
    </div>
  );
}
