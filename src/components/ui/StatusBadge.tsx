'use client';

import { useApp } from '@/context/AppContext';
import {
  ATTENDANCE_STATUS_LABELS,
  NOTICE_PRIORITY_LABELS,
  pickText,
  RECORD_STATUS_LABELS,
} from '@/lib/i18n';
import {
  NOTICE_STATUS_LABELS,
  NOTICE_TYPE_LABELS,
} from '@/lib/i18n';
import type {
  AttendanceStatus,
  ExamStatus,
  NoticePriority,
  NoticeStatus,
  NoticeType,
  RecordStatus,
} from '@/types/domain';

export function AttendanceBadge({ status }: { status: AttendanceStatus }) {
  const { language } = useApp();
  const styles: Record<AttendanceStatus, string> = {
    present: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    absent: 'bg-rose-50 text-rose-800 border-rose-200',
    late: 'bg-amber-50 text-amber-800 border-amber-200',
    leave: 'bg-sky-50 text-sky-800 border-sky-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {pickText(ATTENDANCE_STATUS_LABELS[status], language)}
    </span>
  );
}

export function RecordStatusBadge({ status }: { status: RecordStatus }) {
  const { language } = useApp();
  const style =
    status === 'active'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {pickText(RECORD_STATUS_LABELS[status], language)}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: NoticePriority }) {
  const { language } = useApp();
  const styles: Record<NoticePriority, string> = {
    normal: 'bg-slate-100 text-slate-700 border-slate-200',
    important: 'bg-amber-50 text-amber-800 border-amber-200',
    urgent: 'bg-rose-50 text-rose-800 border-rose-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[priority]}`}>
      {pickText(NOTICE_PRIORITY_LABELS[priority], language)}
    </span>
  );
}

export function NoticeStatusBadge({ status }: { status: NoticeStatus }) {
  const { language } = useApp();
  const styles: Record<NoticeStatus, string> = {
    draft: 'bg-sky-50 text-sky-800 border-sky-200',
    published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    archived: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}
    >
      {pickText(NOTICE_STATUS_LABELS[status], language)}
    </span>
  );
}

export function NoticeTypeBadge({ type }: { type: NoticeType }) {
  const { language } = useApp();
  const styles: Record<NoticeType, string> = {
    general: 'bg-slate-100 text-slate-700 border-slate-200',
    academic: 'bg-sky-50 text-sky-800 border-sky-200',
    examination: 'bg-violet-50 text-violet-800 border-violet-200',
    holiday: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    emergency: 'bg-rose-50 text-rose-800 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[type]}`}
    >
      {pickText(NOTICE_TYPE_LABELS[type], language)}
    </span>
  );
}

export function ExamStatusBadge({ status }: { status: ExamStatus }) {
  const { language } = useApp();
  const labels: Record<ExamStatus, { bn: string; en: string }> = {
    upcoming: { bn: 'আসন্ন', en: 'Upcoming' },
    ongoing: { bn: 'চলমান', en: 'Ongoing' },
    published: { bn: 'ফলাফল প্রকাশিত', en: 'Published' },
    archived: { bn: 'সংরক্ষিত (Archive)', en: 'Archived' },
  };
  const styles: Record<ExamStatus, string> = {
    upcoming: 'bg-sky-50 text-sky-800 border-sky-200',
    ongoing: 'bg-amber-50 text-amber-800 border-amber-200',
    published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    archived: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {pickText(labels[status], language)}
    </span>
  );
}
