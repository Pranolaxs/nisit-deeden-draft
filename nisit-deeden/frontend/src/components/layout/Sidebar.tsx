'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  FileText,
  CheckSquare,
  Users,
  Vote,
  BarChart3,
  Settings,
  Building2,
  Award,
  Bell,
} from 'lucide-react';
import { useAuthStore } from '@/lib/stores/authStore';
import { RoleCode } from '@/types';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles?: RoleCode[];
}

const navItems: NavItem[] = [
  {
    label: 'หน้าหลัก',
    href: '/dashboard',
    icon: <Home className="w-5 h-5" />,
  },
  {
    label: 'ใบสมัครของฉัน',
    href: '/applications',
    icon: <FileText className="w-5 h-5" />,
    roles: ['student'],
  },
  {
    label: 'รอการอนุมัติ',
    href: '/approvals',
    icon: <CheckSquare className="w-5 h-5" />,
    roles: ['department_head', 'vice_dean', 'dean', 'student_affairs'],
  },
  {
    label: 'คณะกรรมการ',
    href: '/committee',
    icon: <Vote className="w-5 h-5" />,
    roles: ['committee', 'committee_chair'],
  },
  {
    label: 'ลงนามอนุมัติ',
    href: '/president',
    icon: <Award className="w-5 h-5" />,
    roles: ['president'],
  },
  {
    label: 'รายงาน',
    href: '/reports',
    icon: <BarChart3 className="w-5 h-5" />,
    roles: ['student_affairs', 'admin'],
  },
  {
    label: 'จัดการผู้ใช้',
    href: '/admin/users',
    icon: <Users className="w-5 h-5" />,
    roles: ['admin'],
  },
  {
    label: 'จัดการองค์กร',
    href: '/admin/organization',
    icon: <Building2 className="w-5 h-5" />,
    roles: ['admin'],
  },
  {
    label: 'ตั้งค่าระบบ',
    href: '/admin/settings',
    icon: <Settings className="w-5 h-5" />,
    roles: ['admin'],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, hasAnyRole } = useAuthStore();

  const filteredNavItems = navItems.filter((item) => {
    if (!item.roles) return true;
    return hasAnyRole(item.roles);
  });

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200 z-40">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Award className="w-8 h-8 text-green-600" />
          <span className="text-xl font-bold text-gray-900">Nisit Deeden</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="p-4 space-y-1">
        {filteredNavItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
                flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
                ${
                  isActive
                    ? 'bg-green-50 text-green-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }
              `}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Info */}
      {user && (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
              <span className="text-green-700 font-medium">
                {user.firstName.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs text-gray-500 truncate">{user.email}</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;
