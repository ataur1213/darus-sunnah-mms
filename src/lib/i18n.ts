import type {
  AttendanceStatus,
  BilingualText,
  GuardianApprovalStatus,
  Language,
  NoticeAudience,
  NoticePriority,
  NoticeStatus,
  NoticeType,
  RecordStatus,
} from '@/types/domain';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function pickText(text: BilingualText, lang: Language): string {
  return lang === 'bn' ? text.bn : text.en;
}

export function toBengaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

export function formatNum(value: string | number, lang: Language): string {
  return lang === 'bn' ? toBengaliDigits(value) : String(value);
}

export function formatDateLocalized(isoDate: string, lang: Language): string {
  if (!isoDate) return '';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return formatNum(isoDate, lang);
  }
  try {
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return formatNum(isoDate, lang);
  }
}

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, BilingualText> = {
  present: { bn: 'উপস্থিত', en: 'Present' },
  absent: { bn: 'অনুপস্থিত', en: 'Absent' },
  late: { bn: 'বিলম্বে', en: 'Late' },
  leave: { bn: 'ছুটি', en: 'Leave' },
};

export const RECORD_STATUS_LABELS: Record<RecordStatus, BilingualText> = {
  active: { bn: 'সক্রিয়', en: 'Active' },
  inactive: { bn: 'সংরক্ষিত / নিষ্ক্রিয়', en: 'Archived / Inactive' },
};

export const NOTICE_PRIORITY_LABELS: Record<NoticePriority, BilingualText> = {
  normal: { bn: 'সাধারণ', en: 'Normal' },
  important: { bn: 'গুরুত্বপূর্ণ', en: 'Important' },
  urgent: { bn: 'জরুরি', en: 'Urgent' },
};

export const NOTICE_TYPE_LABELS: Record<NoticeType, BilingualText> = {
  general: { bn: 'সাধারণ', en: 'General' },
  academic: { bn: 'শিক্ষাগত', en: 'Academic' },
  examination: { bn: 'পরীক্ষা', en: 'Examination' },
  holiday: { bn: 'ছুটি', en: 'Holiday' },
  emergency: { bn: 'জরুরি ঘোষণা', en: 'Emergency' },
};

export const NOTICE_STATUS_LABELS: Record<NoticeStatus, BilingualText> = {
  draft: { bn: 'খসড়া', en: 'Draft' },
  published: { bn: 'প্রকাশিত', en: 'Published' },
  archived: { bn: 'সংরক্ষিত', en: 'Archived' },
};

export const NOTICE_AUDIENCE_LABELS: Record<NoticeAudience, BilingualText> = {
  all: { bn: 'সকলের জন্য', en: 'Everyone' },
  teachers: { bn: 'শিক্ষকদের জন্য', en: 'Teachers' },
  guardians: { bn: 'অভিভাবকদের জন্য', en: 'Guardians' },
  branch: { bn: 'বিভাগভিত্তিক', en: 'Branch Specific' },
  class: { bn: 'শ্রেণিভিত্তিক', en: 'Class Specific' },
};

export const GUARDIAN_APPROVAL_LABELS: Record<GuardianApprovalStatus, BilingualText> = {
  pending_approval: { bn: 'অনুমোদন অপেক্ষমাণ', en: 'Pending Approval' },
  approved: { bn: 'অনুমোদিত (সক্রিয়)', en: 'Approved (Active)' },
  rejected: { bn: 'বাতিলকৃত', en: 'Rejected' },
};

export const UI_LABELS = {
  sampleDataBadge: {
    bn: 'নমুনা তথ্য',
    en: 'Sample Data',
  },
  sampleDataBanner: {
    bn: 'প্রথম ধাপ (Phase 01) ইন্টারফেস প্রিভিউ — প্রদর্শিত সকল তথ্য নমুনা তথ্য। অস্থায়ী পরিবর্তনগুলো শুধুমাত্র এই সেশনে সংরক্ষিত থাকবে এবং কোনো ডাটাবেসে সেভ হবে না।',
    en: 'Phase 01 UI Preview — All displayed records are Sample Data. Interactive edits are kept in temporary client state only and are not saved to a live database.',
  },
  resetSampleData: {
    bn: 'নমুনা তথ্য রিসেট',
    en: 'Reset Sample Data',
  },
  searchPlaceholder: {
    bn: 'নাম, কোড বা মোবাইল দিয়ে খুঁজুন...',
    en: 'Search by name, code, or phone...',
  },
  allBranches: {
    bn: 'সকল বিভাগ',
    en: 'All Branches',
  },
  allClasses: {
    bn: 'সকল শ্রেণি',
    en: 'All Classes',
  },
  allStatuses: {
    bn: 'সকল অবস্থা',
    en: 'All Statuses',
  },
  noResultsTitle: {
    bn: 'কোনো তথ্য পাওয়া যায়নি',
    en: 'No matching records found',
  },
  noResultsDesc: {
    bn: 'অনুগ্রহ করে অনুসন্ধান বা ফিল্টার শর্ত পরিবর্তন করে আবার চেষ্টা করুন।',
    en: 'Try adjusting your search query or selected filters.',
  },
  rolePreviewLabel: {
    bn: 'ভূমিকা প্রিভিউ',
    en: 'Role Preview',
  },
  publicSignupDisabled: {
    bn: 'এডমিন/শিক্ষক পাবলিক নিবন্ধন বন্ধ — অভিভাবক নিবন্ধন এডমিন অনুমোদনের পর সক্রিয় হয়',
    en: 'Admin/Teacher public signup disabled — Guardian registration requires Admin approval',
  },
  previous: { bn: 'পূর্ববর্তী', en: 'Previous' },
  next: { bn: 'পরবর্তী', en: 'Next' },
  pageOf: { bn: 'পৃষ্ঠা', en: 'Page' },
  close: { bn: 'বন্ধ করুন', en: 'Close' },
  savePreview: { bn: 'অস্থায়ী সংরক্ষণ', en: 'Save (Preview)' },
  cancel: { bn: 'বাতিল', en: 'Cancel' },
} as const;
