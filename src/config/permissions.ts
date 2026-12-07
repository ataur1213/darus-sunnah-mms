import type { BilingualText, UserRole } from '@/types/domain';

export interface RoleDefinition {
  id: UserRole;
  label: BilingualText;
  description: BilingualText;
  dashboardPath: string;
  capabilities: {
    canAdmitStudents: boolean;
    canArchiveStudents: boolean;
    canManageTeachers: boolean;
    canManageBranchesAndClasses: boolean;
    canManageAttendance: boolean;
    canSubmitDailyReports: boolean;
    canPublishNotices: boolean;
    canManageExamsAndResults: boolean;
    canEditSettings: boolean;
    canManageFeesAccounts: boolean;
    scopeNote: BilingualText;
  };
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  super_admin: {
    id: 'super_admin',
    label: {
      bn: 'সুপার এডমিন (মুহতামিম)',
      en: 'Super Admin',
    },
    description: {
      bn: 'প্রতিষ্ঠানের সম্পূর্ণ প্রশাসনিক নিয়ন্ত্রণ, শিক্ষার্থী ভর্তি ও শাখা ব্যবস্থাপনা',
      en: 'Full institutional control, student admission, and branch configuration',
    },
    dashboardPath: '/dashboard/admin',
    capabilities: {
      canAdmitStudents: true,
      canArchiveStudents: true,
      canManageTeachers: true,
      canManageBranchesAndClasses: true,
      canManageAttendance: true,
      canSubmitDailyReports: true,
      canPublishNotices: true,
      canManageExamsAndResults: true,
      canEditSettings: true,
      canManageFeesAccounts: true,
      scopeNote: {
        bn: 'সকল বিভাগ, শ্রেণি ও ব্যবহারকারীর তথ্যে পূর্ণ প্রবেশাধিকার',
        en: 'Full access across all branches, classes, and users',
      },
    },
  },
  teacher: {
    id: 'teacher',
    label: {
      bn: 'শিক্ষক (উস্তাদ)',
      en: 'Teacher',
    },
    description: {
      bn: 'নির্ধারিত বিভাগ ও শ্রেণির হাজিরা, দৈনিক পাঠ প্রতিবেদন এবং পরীক্ষা মূল্যায়ন',
      en: 'Attendance, daily work reports, and exams for assigned branches and classes',
    },
    dashboardPath: '/dashboard/teacher',
    capabilities: {
      canAdmitStudents: false,
      canArchiveStudents: false,
      canManageTeachers: false,
      canManageBranchesAndClasses: false,
      canManageAttendance: true,
      canSubmitDailyReports: true,
      canPublishNotices: false,
      canManageExamsAndResults: true,
      canEditSettings: false,
      canManageFeesAccounts: false,
      scopeNote: {
        bn: 'শুধুমাত্র নির্ধারিত বিভাগ ও শ্রেণির শিক্ষার্থীদের তথ্য দেখতে ও হালনাগাদ করতে পারবেন',
        en: 'Scoped strictly to assigned branches and classes',
      },
    },
  },
  guardian: {
    id: 'guardian',
    label: {
      bn: 'অভিভাবক',
      en: 'Guardian',
    },
    description: {
      bn: 'সংযুক্ত সন্তানদের প্রোফাইল, হাজিরা, ফলাফল ও প্রতিষ্ঠানের নোটিশ পর্যবেক্ষণ',
      en: 'View linked children profiles, attendance, exam results, and notices',
    },
    dashboardPath: '/dashboard/guardian',
    capabilities: {
      canAdmitStudents: false,
      canArchiveStudents: false,
      canManageTeachers: false,
      canManageBranchesAndClasses: false,
      canManageAttendance: false,
      canSubmitDailyReports: false,
      canPublishNotices: false,
      canManageExamsAndResults: false,
      canEditSettings: false,
      canManageFeesAccounts: false,
      scopeNote: {
        bn: 'একজন অভিভাবক একাধিক সংযুক্ত সন্তানের তথ্য কেবল পঠনযোগ্যভাবে দেখতে পারবেন',
        en: 'Read-only access scoped strictly to linked children (supports multiple children)',
      },
    },
  },
};
