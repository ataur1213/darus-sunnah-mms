'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Clock,
  Edit3,
  History,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import { TODAY_ISO } from '@/data/sample-data';
import {
  ATTENDANCE_STATUS_LABELS,
  formatDateLocalized,
  formatNum,
  pickText,
  UI_LABELS,
} from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import { AttendanceBadge } from '@/components/ui/StatusBadge';
import type {
  AttendanceStatus,
  GpsValidationStatus,
  TeacherAttendanceEntry,
} from '@/types/domain';

const STATUS_OPTIONS: AttendanceStatus[] = ['present', 'late', 'absent', 'leave'];

export default function TeacherAttendancePage() {
  const {
    language,
    previewRole,
    teachers,
    branches,
    teacherAttendance,
    adminManualTeacherAttendance,
  } = useApp();

  const isAdmin = previewRole === 'super_admin';

  // Filters: Date ('all' or YYYY-MM-DD), Teacher, Branch, Status
  const [dateFilter, setDateFilter] = useState<string>(TODAY_ISO);
  const [teacherFilter, setTeacherFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');

  // Manual Override Modal state
  const [manualOpen, setManualOpen] = useState(false);
  const [manualTeacherId, setManualTeacherId] = useState<string>('');
  const [manualDate, setManualDate] = useState<string>(TODAY_ISO);
  const [manualStatus, setManualStatus] = useState<AttendanceStatus>('present');
  const [manualCheckIn, setManualCheckIn] = useState<string>('08:00');
  const [manualCheckOut, setManualCheckOut] = useState<string>('');
  const [manualReason, setManualReason] = useState<string>('');
  const [manualError, setManualError] = useState<string | null>(null);

  // Audit History Drawer state
  const [auditEntry, setAuditEntry] = useState<TeacherAttendanceEntry | null>(null);

  const availableDates = useMemo(() => {
    const dates = new Set<string>([TODAY_ISO]);
    for (const entry of teacherAttendance) {
      dates.add(entry.date);
    }
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  }, [teacherAttendance]);

  // Build rows: when viewing a specific date, list matching teachers (including unmarked teachers);
  // when viewing 'all' dates, list all matching historical records.
  const rows = useMemo(() => {
    const matchingTeachers = teachers.filter((t) => {
      if (teacherFilter !== 'all' && t.id !== teacherFilter) return false;
      if (branchFilter !== 'all' && !t.assignedBranchIds.includes(branchFilter)) {
        return false;
      }
      return true;
    });

    if (dateFilter !== 'all') {
      return matchingTeachers
        .map((teacher) => {
          const entry = teacherAttendance.find(
            (a) => a.teacherId === teacher.id && a.date === dateFilter
          );
          return {
            key: `${dateFilter}-${teacher.id}`,
            date: dateFilter,
            teacher,
            entry,
          };
        })
        .filter((row) => {
          if (statusFilter === 'all') return true;
          return row.entry?.status === statusFilter;
        });
    }

    return teacherAttendance
      .filter((entry) => {
        const teacher = matchingTeachers.find((t) => t.id === entry.teacherId);
        if (!teacher) return false;
        if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((entry) => ({
        key: entry.id,
        date: entry.date,
        teacher: teachers.find((t) => t.id === entry.teacherId)!,
        entry,
      }));
  }, [branchFilter, dateFilter, statusFilter, teacherAttendance, teacherFilter, teachers]);

  const summaryCounts = useMemo(() => {
    const present = rows.filter((r) => r.entry?.status === 'present').length;
    const late = rows.filter((r) => r.entry?.status === 'late').length;
    const absent = rows.filter((r) => r.entry?.status === 'absent').length;
    const leave = rows.filter((r) => r.entry?.status === 'leave').length;
    const gpsVerified = rows.filter(
      (r) => r.entry?.validationStatus === 'verified_inside'
    ).length;
    return { present, late, absent, leave, gpsVerified };
  }, [rows]);

  const openManualModal = (teacherId: string, date: string, existing?: TeacherAttendanceEntry) => {
    setManualError(null);
    setManualTeacherId(teacherId);
    setManualDate(date);
    setManualStatus(existing?.status ?? 'present');
    setManualCheckIn(existing?.checkInTime ?? '08:00');
    setManualCheckOut(existing?.checkOutTime ?? '');
    setManualReason('');
    setManualOpen(true);
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!manualTeacherId || !manualDate || !manualReason.trim()) {
      setManualError(
        language === 'bn'
          ? 'ম্যানুয়াল হাজিরা বা সংশোধনের জন্য কারণ উল্লেখ করা বাধ্যতামূলক।'
          : 'A reason is required for manual attendance or override.'
      );
      return;
    }
    adminManualTeacherAttendance({
      teacherId: manualTeacherId,
      date: manualDate,
      status: manualStatus,
      reason: manualReason,
      checkInTime: manualCheckIn,
      checkOutTime: manualCheckOut,
    });
    setManualOpen(false);
  };

  const validationBadge = (status?: GpsValidationStatus) => {
    if (status === 'verified_inside') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
          {language === 'bn' ? 'GPS যাচাইকৃত' : 'GPS Verified'}
        </span>
      );
    }
    if (status === 'manual_override') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          {language === 'bn' ? 'এডমিন ম্যানুয়াল' : 'Manual Override'}
        </span>
      );
    }
    if (status === 'rejected_outside') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
          {language === 'bn' ? 'সীমার বাইরে' : 'Outside Radius'}
        </span>
      );
    }
    return null;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={language === 'bn' ? 'শিক্ষক হাজিরা ও GPS তদারকি' : 'Teacher Attendance & GPS Control'}
        subtitle={
          language === 'bn'
            ? 'শিক্ষকদের GPS যাচাইকৃত Check-in/Check-out, এডমিন ম্যানুয়াল সংশোধন ও অডিট ইতিহাস'
            : 'GPS-verified teacher check-ins, Admin manual overrides, and audit history'
        }
        actions={
          isAdmin ? (
            <button
              type="button"
              onClick={() =>
                openManualModal(
                  teacherFilter !== 'all' ? teacherFilter : teachers[0]?.id ?? '',
                  dateFilter !== 'all' ? dateFilter : TODAY_ISO
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6E52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5640]"
            >
              <Edit3 className="h-4 w-4" />
              <span>{language === 'bn' ? 'ম্যানুয়াল হাজিরা দিন' : 'Manual Attendance'}</span>
            </button>
          ) : null
        }
      />

      {!isAdmin ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
          {language === 'bn'
            ? `বর্তমান ভূমিকা (${pickText(ROLE_DEFINITIONS[previewRole].label, language)}) — শুধুমাত্র সুপার এডমিন ম্যানুয়াল হাজিরা সংশোধন করতে পারবেন। শিক্ষকগণ নিজস্ব ড্যাশবোর্ড থেকে GPS হাজিরা দেবেন।`
            : `Current role preview (${pickText(ROLE_DEFINITIONS[previewRole].label, language)}) — only Super Admin can apply manual overrides. Teachers submit self GPS check-in from Teacher Dashboard.`}
        </div>
      ) : null}

      {/* Security Limitation Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          {language === 'bn'
            ? 'নিরাপত্তা সীমাবদ্ধতা: শুধুমাত্র ব্রাউজার GPS দিয়ে শতভাগ Fake GPS প্রতিরোধ সম্ভব নয়; ভবিষ্যৎ Phase 02 ব্যাকএন্ডে সার্ভার-সাইড রেডিয়াস, টাইমস্ট্যাম্প ও অ্যানোমালি যাচাই যুক্ত করা হবে।'
            : 'Security limitation: Browser GPS alone cannot 100% prevent fake GPS spoofing; server-side coordinate, timestamp, and anomaly validation will be enforced in Phase 02+ backend.'}
        </p>
      </div>

      {/* Filters: Date, Teacher, Branch, Status */}
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E7E1] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label={language === 'bn' ? 'তারিখ' : 'Date'}
            className="w-full rounded-lg border border-[#D4DDD5] bg-white py-2 pr-3 pl-9 text-sm"
          >
            <option value="all">{language === 'bn' ? 'সকল তারিখ (ইতিহাস)' : 'All Dates (History)'}</option>
            {availableDates.map((dt) => (
              <option key={dt} value={dt}>
                {formatDateLocalized(dt, language)}
              </option>
            ))}
          </select>
        </div>

        <select
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
          aria-label={language === 'bn' ? 'শিক্ষক' : 'Teacher'}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          <option value="all">{language === 'bn' ? 'সকল শিক্ষক' : 'All Teachers'}</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {pickText(t.name, language)}
            </option>
          ))}
        </select>

        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          aria-label={pickText(UI_LABELS.allBranches, language)}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          <option value="all">{pickText(UI_LABELS.allBranches, language)}</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {pickText(b.name, language)}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | AttendanceStatus)}
          aria-label={pickText(UI_LABELS.allStatuses, language)}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          <option value="all">{pickText(UI_LABELS.allStatuses, language)}</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {pickText(ATTENDANCE_STATUS_LABELS[st], language)}
            </option>
          ))}
        </select>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-3.5">
          <p className="text-xs text-[#55665F]">{language === 'bn' ? 'উপস্থিত' : 'Present'}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700">
            {formatNum(summaryCounts.present, language)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-3.5">
          <p className="text-xs text-[#55665F]">{language === 'bn' ? 'বিলম্বে' : 'Late'}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-amber-700">
            {formatNum(summaryCounts.late, language)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-3.5">
          <p className="text-xs text-[#55665F]">{language === 'bn' ? 'অনুপস্থিত' : 'Absent'}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-rose-700">
            {formatNum(summaryCounts.absent, language)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-3.5">
          <p className="text-xs text-[#55665F]">{language === 'bn' ? 'ছুটি' : 'Leave'}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-sky-700">
            {formatNum(summaryCounts.leave, language)}
          </p>
        </div>
        <div className="col-span-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 sm:col-span-1">
          <p className="text-xs text-emerald-800">{language === 'bn' ? 'GPS যাচাইকৃত' : 'GPS Verified'}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#0F6E52]">
            {formatNum(summaryCounts.gpsVerified, language)}
          </p>
        </div>
      </section>

      {/* Attendance Rows */}
      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-4 sm:p-5">
          <div className="divide-y divide-[#EEF2EE]">
            {rows.map(({ key, date, teacher, entry }) => {
              const tBranches = branches
                .filter((b) => teacher.assignedBranchIds.includes(b.id))
                .map((b) => pickText(b.name, language))
                .join(', ');

              return (
                <div
                  key={key}
                  className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#16211D]">
                        {pickText(teacher.name, language)}
                      </p>
                      {entry ? (
                        <AttendanceBadge status={entry.status} />
                      ) : (
                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {language === 'bn' ? 'চিহ্নিত হয়নি' : 'Not Marked'}
                        </span>
                      )}
                      {entry ? validationBadge(entry.validationStatus) : null}
                    </div>

                    <p className="text-xs text-[#55665F]">
                      {teacher.employeeCode} • {tBranches} • {formatDateLocalized(date, language)}
                    </p>

                    {entry?.checkInTime ? (
                      <p className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#0F6E52]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {language === 'bn' ? 'আগমন:' : 'In:'} {formatNum(entry.checkInTime, language)}
                          {entry.checkOutTime
                            ? ` • ${language === 'bn' ? 'প্রস্থান:' : 'Out:'} ${formatNum(entry.checkOutTime, language)}`
                            : ''}
                        </span>
                        {entry.checkInGps ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-normal text-[#55665F]">
                            <MapPin className="h-3.5 w-3.5 text-[#0F6E52]" />
                            {entry.checkInGps.latitude}, {entry.checkInGps.longitude} (±
                            {formatNum(entry.checkInGps.accuracyMeters, language)}m,{' '}
                            {formatNum(entry.checkInGps.distanceMeters, language)}m)
                          </span>
                        ) : null}
                      </p>
                    ) : null}

                    {entry?.manualReason ? (
                      <p className="text-xs text-amber-900">
                        <span className="font-semibold">
                          {language === 'bn' ? 'ম্যানুয়াল কারণ:' : 'Manual reason:'}
                        </span>{' '}
                        {entry.manualReason}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {entry?.auditHistory && entry.auditHistory.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setAuditEntry(entry)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-[#FAFBF9] px-3 py-1.5 text-xs font-semibold text-[#16211D] hover:border-[#0F6E52]"
                      >
                        <History className="h-3.5 w-3.5 text-[#0F6E52]" />
                        <span>
                          {language === 'bn' ? 'অডিট ইতিহাস' : 'Audit History'} (
                          {formatNum(entry.auditHistory.length, language)})
                        </span>
                      </button>
                    ) : null}

                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => openManualModal(teacher.id, date, entry)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F6E52]/30 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-[#0F6E52] hover:bg-emerald-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>
                          {entry
                            ? language === 'bn'
                              ? 'সংশোধন (Manual)'
                              : 'Override'
                            : language === 'bn'
                              ? 'ম্যানুয়াল হাজিরা'
                              : 'Mark Manual'}
                        </span>
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Admin Manual Attendance / Override Modal */}
      <ModalDrawer
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title={language === 'bn' ? 'এডমিন ম্যানুয়াল হাজিরা ও সংশোধন' : 'Admin Manual Attendance / Override'}
        subtitle={
          language === 'bn'
            ? 'ম্যানুয়াল পরিবর্তনের কারণ বাধ্যতামূলকভাবে অডিট ইতিহাসে সংরক্ষিত হবে'
            : 'Reason is mandatory and permanently logged in the audit history'
        }
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleManualSubmit} className="space-y-3.5 text-sm">
          {manualError ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {manualError}
            </p>
          ) : null}
          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'শিক্ষক' : 'Teacher'} *
            </label>
            <select
              value={manualTeacherId}
              onChange={(e) => setManualTeacherId(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {pickText(t.name, language)} ({t.employeeCode})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'তারিখ' : 'Date'} *
              </label>
              <input
                type="date"
                required
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'অবস্থা (Status)' : 'Status'} *
              </label>
              <select
                value={manualStatus}
                onChange={(e) => setManualStatus(e.target.value as AttendanceStatus)}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {pickText(ATTENDANCE_STATUS_LABELS[st], language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'Check-in সময়' : 'Check-in Time'}
              </label>
              <input
                type="time"
                value={manualCheckIn}
                onChange={(e) => setManualCheckIn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'Check-out সময়' : 'Check-out Time'}
              </label>
              <input
                type="time"
                value={manualCheckOut}
                onChange={(e) => setManualCheckOut(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'ম্যানুয়াল পরিবর্তনের কারণ' : 'Reason for Manual Entry / Override'} *
            </label>
            <textarea
              rows={2}
              required
              value={manualReason}
              onChange={(e) => setManualReason(e.target.value)}
              placeholder={
                language === 'bn'
                  ? 'যেমন: জরুরি অফিসিয়াল কাজে বাইরে ছিলেন / ডিভাইস সমস্যা...'
                  : 'e.g., Official external duty / device GPS unavailable...'
              }
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setManualOpen(false)}
              className="rounded-lg border border-[#D4DDD5] px-4 py-2 text-xs font-semibold text-[#55665F]"
            >
              {pickText(UI_LABELS.cancel, language)}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0F6E52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5640]"
            >
              {pickText(UI_LABELS.savePreview, language)}
            </button>
          </div>
        </form>
      </ModalDrawer>

      {/* Audit History Modal */}
      <ModalDrawer
        open={Boolean(auditEntry)}
        onClose={() => setAuditEntry(null)}
        title={language === 'bn' ? 'হাজিরা অডিট ইতিহাস' : 'Attendance Audit History'}
        subtitle={
          auditEntry
            ? `${pickText(
                teachers.find((t) => t.id === auditEntry.teacherId)?.name ?? { bn: '', en: '' },
                language
              )} • ${formatDateLocalized(auditEntry.date, language)}`
            : undefined
        }
        maxWidthClass="max-w-lg"
      >
        {auditEntry?.auditHistory ? (
          <ul className="space-y-2.5 text-xs">
            {auditEntry.auditHistory.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-[#16211D]">
                  <span>{pickText(item.actorName, language)}</span>
                  <span className="text-[#55665F]">{item.timestamp}</span>
                </div>
                <p className="mt-1 text-[#0F6E52]">
                  {item.previousStatus
                    ? `${pickText(ATTENDANCE_STATUS_LABELS[item.previousStatus], language)} → `
                    : ''}
                  {pickText(ATTENDANCE_STATUS_LABELS[item.newStatus], language)}
                </p>
                <p className="mt-1 text-[#55665F]">{item.reason}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </ModalDrawer>
    </div>
  );
}
