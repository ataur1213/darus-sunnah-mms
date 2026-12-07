import type { BilingualText, UserRole } from '@/types/domain';

export type NavIconKey =
  | 'layout-dashboard'
  | 'user-check'
  | 'users'
  | 'graduation-cap'
  | 'book-open'
  | 'shield-user'
  | 'building-2'
  | 'layers'
  | 'clipboard-check'
  | 'calendar-check'
  | 'file-text'
  | 'file-spreadsheet'
  | 'award'
  | 'megaphone'
  | 'settings'
  | 'wallet'
  | 'log-in';

export interface NavItem {
  id: string;
  href: string;
  label: BilingualText;
  icon: NavIconKey;
  roles: UserRole[];
}

export interface NavGroup {
  id: string;
  title: BilingualText;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'dashboards',
    title: {
      bn: 'ড্যাশবোর্ড সমূহ',
      en: 'Dashboards',
    },
    items: [
      {
        id: 'admin-dashboard',
        href: '/dashboard/admin',
        label: { bn: 'এডমিন ড্যাশবোর্ড', en: 'Admin Dashboard' },
        icon: 'layout-dashboard',
        roles: ['super_admin'],
      },
      {
        id: 'teacher-dashboard',
        href: '/dashboard/teacher',
        label: { bn: 'শিক্ষক ড্যাশবোর্ড', en: 'Teacher Dashboard' },
        icon: 'book-open',
        roles: ['super_admin', 'teacher'],
      },
      {
        id: 'guardian-dashboard',
        href: '/dashboard/guardian',
        label: { bn: 'অভিভাবক ড্যাশবোর্ড', en: 'Guardian Dashboard' },
        icon: 'shield-user',
        roles: ['super_admin', 'guardian'],
      },
    ],
  },
  {
    id: 'people-structure',
    title: {
      bn: 'মানবসম্পদ ও কাঠামো',
      en: 'People & Structure',
    },
    items: [
      {
        id: 'students',
        href: '/students',
        label: { bn: 'শিক্ষার্থী ব্যবস্থাপনা', en: 'Students' },
        icon: 'graduation-cap',
        roles: ['super_admin', 'teacher', 'guardian'],
      },
      {
        id: 'teachers',
        href: '/teachers',
        label: { bn: 'শিক্ষকবৃন্দ', en: 'Teachers' },
        icon: 'user-check',
        roles: ['super_admin', 'teacher'],
      },
      {
        id: 'guardians',
        href: '/guardians',
        label: { bn: 'অভিভাবকবৃন্দ', en: 'Guardians' },
        icon: 'users',
        roles: ['super_admin'],
      },
      {
        id: 'branches',
        href: '/branches',
        label: { bn: 'বিভাগ সমূহ', en: 'Branches' },
        icon: 'building-2',
        roles: ['super_admin', 'teacher'],
      },
      {
        id: 'classes',
        href: '/classes',
        label: { bn: 'শ্রেণি সমূহ', en: 'Classes' },
        icon: 'layers',
        roles: ['super_admin', 'teacher'],
      },
    ],
  },
  {
    id: 'daily-operations',
    title: {
      bn: 'হাজিরা ও দৈনিক কার্যক্রম',
      en: 'Attendance & Daily Work',
    },
    items: [
      {
        id: 'student-attendance',
        href: '/attendance/students',
        label: { bn: 'শিক্ষার্থী হাজিরা', en: 'Student Attendance' },
        icon: 'clipboard-check',
        roles: ['super_admin', 'teacher'],
      },
      {
        id: 'teacher-attendance',
        href: '/attendance/teachers',
        label: { bn: 'শিক্ষক হাজিরা', en: 'Teacher Attendance' },
        icon: 'calendar-check',
        roles: ['super_admin'],
      },
      {
        id: 'daily-reports',
        href: '/reports/daily',
        label: { bn: 'দৈনিক পাঠ ও বাড়ির কাজ', en: 'Daily Lessons & Homework' },
        icon: 'file-text',
        roles: ['super_admin', 'teacher', 'guardian'],
      },
    ],
  },
  {
    id: 'academics-admin',
    title: {
      bn: 'পরীক্ষা, নোটিশ ও সেটিংস',
      en: 'Exams, Notices & Settings',
    },
    items: [
      {
        id: 'exams',
        href: '/exams',
        label: { bn: 'পরীক্ষা ব্যবস্থাপনা', en: 'Examinations' },
        icon: 'file-spreadsheet',
        roles: ['super_admin', 'teacher', 'guardian'],
      },
      {
        id: 'results',
        href: '/results',
        label: { bn: 'ফলাফল ও মেধা তালিকা', en: 'Results & Merit List' },
        icon: 'award',
        roles: ['super_admin', 'teacher', 'guardian'],
      },
      {
        id: 'notices',
        href: '/notices',
        label: { bn: 'নোটিশ বোর্ড', en: 'Notices' },
        icon: 'megaphone',
        roles: ['super_admin', 'teacher', 'guardian'],
      },
      {
        id: 'settings',
        href: '/settings',
        label: { bn: 'সেটিংস', en: 'Settings' },
        icon: 'settings',
        roles: ['super_admin'],
      },
      {
        id: 'login-ui',
        href: '/login',
        label: { bn: 'লগইন পাতা (প্রিভিউ)', en: 'Login Page (UI)' },
        icon: 'log-in',
        roles: ['super_admin', 'teacher', 'guardian'],
      },
    ],
  },
  {
    id: 'finance',
    title: { bn: 'ফি ও হিসাব', en: 'Fees & Accounts' },
    items: [
      {
        id: 'fees-accounts',
        href: '/fees',
        label: { bn: 'ফি ও হিসাব ব্যবস্থাপনা', en: 'Fee & Accounts Management' },
        icon: 'wallet',
        roles: ['super_admin', 'guardian'],
      },
    ],
  },
];
