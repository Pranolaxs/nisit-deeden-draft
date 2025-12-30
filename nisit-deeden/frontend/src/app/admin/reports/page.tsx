'use client';

import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  PieChart,
  Download,
  Calendar,
  Users,
  Award,
  TrendingUp,
  FileText,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import adminApi from '@/lib/api/admin';

interface ReportStats {
  totalApplications: number;
  approvedApplications: number;
  rejectedApplications: number;
  pendingApplications: number;
  byAwardType: { type: string; count: number }[];
  byCampus: { campus: string; count: number }[];
  byFaculty: { faculty: string; count: number }[];
  byMonth: { month: string; count: number }[];
}

export default function AdminReportsPage() {
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear() + 543);
  const [selectedCampus, setSelectedCampus] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    loadStats();
  }, [selectedYear, selectedCampus]);

  const loadStats = async () => {
    try {
      setIsLoading(true);
      const data = await adminApi.getReportStats({
        year: selectedYear,
        campusId: selectedCampus,
      });
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async (format: 'excel' | 'pdf') => {
    try {
      setIsExporting(true);
      const blob = await adminApi.exportReport({
        year: selectedYear,
        campusId: selectedCampus,
        format,
      });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${selectedYear}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to export:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() + 543 - i);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">รายงานและสถิติ</h1>
            <p className="text-gray-500 mt-1">ดูสถิติและส่งออกรายงานนิสิตดีเด่น</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => handleExport('excel')} isLoading={isExporting}>
              <Download className="w-4 h-4 mr-2" />
              Excel
            </Button>
            <Button variant="outline" onClick={() => handleExport('pdf')} isLoading={isExporting}>
              <FileText className="w-4 h-4 mr-2" />
              PDF
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-4">
              <div className="w-48">
                <Select
                  label="ปีการศึกษา"
                  value={selectedYear.toString()}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  options={years.map((y) => ({ value: y.toString(), label: `${y}` }))}
                />
              </div>
              <div className="w-48">
                <Select
                  label="วิทยาเขต"
                  value={selectedCampus}
                  onChange={(e) => setSelectedCampus(e.target.value)}
                  options={[
                    { value: '', label: 'ทุกวิทยาเขต' },
                    { value: 'bangkhen', label: 'บางเขน' },
                    { value: 'kamphaengsaen', label: 'กำแพงแสน' },
                    { value: 'sriracha', label: 'ศรีราชา' },
                    { value: 'sakon', label: 'สกลนคร' },
                  ]}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="text-center py-12 text-gray-500">กำลังโหลดข้อมูล...</div>
        ) : stats ? (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">ใบสมัครทั้งหมด</p>
                      <p className="text-3xl font-bold text-gray-900 mt-1">
                        {stats.totalApplications}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <FileText className="w-6 h-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">ได้รับรางวัล</p>
                      <p className="text-3xl font-bold text-green-600 mt-1">
                        {stats.approvedApplications}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <Award className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">รอพิจารณา</p>
                      <p className="text-3xl font-bold text-yellow-600 mt-1">
                        {stats.pendingApplications}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-yellow-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">อัตราผ่าน</p>
                      <p className="text-3xl font-bold text-purple-600 mt-1">
                        {stats.totalApplications > 0
                          ? ((stats.approvedApplications / stats.totalApplications) * 100).toFixed(1)
                          : 0}
                        %
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* By Award Type */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="w-5 h-5" />
                    จำแนกตามประเภทรางวัล
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats.byAwardType.map((item, index) => {
                      const colors = ['bg-green-500', 'bg-blue-500', 'bg-purple-500'];
                      const percentage =
                        stats.totalApplications > 0
                          ? (item.count / stats.totalApplications) * 100
                          : 0;
                      return (
                        <div key={item.type}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600">{item.type}</span>
                            <span className="font-medium">
                              {item.count} ({percentage.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${colors[index % colors.length]} transition-all duration-300`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* By Campus */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    จำแนกตามวิทยาเขต
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats.byCampus.map((item) => {
                      const percentage =
                        stats.totalApplications > 0
                          ? (item.count / stats.totalApplications) * 100
                          : 0;
                      return (
                        <div key={item.campus}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600">{item.campus}</span>
                            <span className="font-medium">
                              {item.count} ({percentage.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-green-500 transition-all duration-300"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* By Faculty */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    จำแนกตามคณะ (Top 10)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {stats.byFaculty.slice(0, 10).map((item) => {
                      const maxCount = Math.max(...stats.byFaculty.map((f) => f.count));
                      const percentage = maxCount > 0 ? (item.count / maxCount) * 100 : 0;
                      return (
                        <div key={item.faculty}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600 truncate max-w-[200px]">
                              {item.faculty}
                            </span>
                            <span className="font-medium">{item.count}</span>
                          </div>
                          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 transition-all duration-300"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Monthly Trend */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    แนวโน้มรายเดือน
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-end gap-2">
                    {stats.byMonth.map((item) => {
                      const maxCount = Math.max(...stats.byMonth.map((m) => m.count));
                      const height = maxCount > 0 ? (item.count / maxCount) * 100 : 0;
                      return (
                        <div key={item.month} className="flex-1 flex flex-col items-center">
                          <div
                            className="w-full bg-green-500 rounded-t transition-all duration-300"
                            style={{ height: `${height}%`, minHeight: item.count > 0 ? '4px' : '0' }}
                          />
                          <span className="text-xs text-gray-500 mt-2">{item.month}</span>
                          <span className="text-xs font-medium">{item.count}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        ) : (
          <div className="text-center py-12 text-gray-500">ไม่พบข้อมูล</div>
        )}
      </div>
    </DashboardLayout>
  );
}
