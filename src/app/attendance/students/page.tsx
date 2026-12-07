'use client';

import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import { TODAY_ISO } from '@/data/sample-data';
import { ATTENDANCE_STATUS_LABELS, formatNum, pickText, UI_LABELS } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import type { AttendanceStatus } from '@/types/domain';

const STATUS_ORDER: AttendanceStatus[] = ['present', 'late', 'absent', 'leave'];

export default function StudentAttendancePage() {
  const {
    language,
    previewRole,
    previewTeacherId,
    branches,
    classes,
    students,
    teachers,
    studentAttendance,
    markStudentAttendance,
  } = useApp();

  const canManage = ROLE_DEFINITIONS[previewRole].capabilities.canManageAttendance;
  const activeTeacher = teachers.find((t) => t.id === previewTeacherId);

  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);
  const [branchFilter, setBranchFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [savedToast, setSavedToast] = useState(false);

  const visibleStudents = useMemo(() => {
    return students.filter((s) => {
      if (s.status !== 'active') return false;
      if (previewRole === 'teacher' && activeTeacher) {
        if (!activeTeacher.assignedClassIds.includes(s.classId)) return false;
      }
      if (branchFilter !== 'all' && s.branchId !== branchFilter) return false;
      if (classFilter !== 'all' && s.classId !== classFilter) return false;
      return true;
    });
  }, [activeTeacher, branchFilter, classFilter, previewRole, students]);

  const statusCounts = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = {
      present: 0,
      late: 0,
      absent: 0,
      leave: 0,
    };
    for (const s of visibleStudents) {
      const entry = studentAttendance.find(
        (a) => a.studentId === s.id && a.date === selectedDate
      );
      if (entry) counts[entry.status] += 1;
    }
    return counts;
  }, [selectedDate, studentAttendance, visibleStudents]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    if (!canManage) return;
    markStudentAttendance(studentId, selectedDate, status);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={language === 'bn' ? 'শিক্ষার্থী হাজিরা' : 'Student Attendance'}
        subtitle={
          language === 'bn'
            ? 'দৈনিক শ্রেণিভিত্তিক উপস্থিতি গ্রহণ (অস্থায়ী সেশন প্রিভিউ — ডাটাবেসে সংরক্ষিত হয় না)'
            : 'Daily class-wise attendance register (temporary client-side state only)'
        }
      />

      {/* Filters & Summary */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E7E1] bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label={language === 'bn' ? 'তারিখ' : 'Date'}
            className="w-full rounded-lg border border-[#D4DDD5] py-2 pr-3 pl-9 text-sm"
          />
        </div>
        <select
          value={branchFilter}
          onChange={(e) => {
            setBranchFilter(e.target.value);
            setClassFilter('all');
          }}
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
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          <option value="all">{pickText(UI_LABELS.allClasses, language)}</option>
          {classes
            .filter((c) => branchFilter === 'all' || c.branchId === branchFilter)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {pickText(c.name, language)}
              </option>
            ))}
        </select>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATUS_ORDER.map((status) => (
          <div key={status} className="rounded-xl border border-[#E2E7E1] bg-white p-3.5">
            <p className="text-xs font-medium text-[#55665F]">
              {pickText(ATTENDANCE_STATUS_LABELS[status], language)}
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#16211D]">
              {formatNum(statusCounts[status], language)}
            </p>
          </div>
        ))}
      </div>

      {savedToast ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>
            {language === 'bn'
              ? 'হাজিরা অস্থায়ীভাবে হালনাগাদ হয়েছে (সেশন প্রিভিউ)।'
              : 'Attendance updated in temporary client state.'}
          </span>
        </div>
      ) : null}

      {visibleStudents.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-4 sm:p-5">
          <div className="divide-y divide-[#EEF2EE]">
            {visibleStudents.map((student) => {
              const cls = classes.find((c) => c.id === student.classId);
              const entry = studentAttendance.find(
                (a) => a.studentId === student.id && a.date === selectedDate
              );
              const currentStatus = entry?.status;
              return (
                <div
                  key={student.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-bold text-[#16211D]">
                      {pickText(student.name, language)}
                    </p>
                    <p className="text-xs text-[#55665F]">
                      {cls ? pickText(cls.name, language) : ''} • {language === 'bn' ? 'রোল' : 'Roll'}{' '}
                      {formatNum(student.rollNumber, language)} • {student.admissionNo}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUS_ORDER.map((status) => {
                      const active = currentStatus === status;
                      const activeColors: Record<AttendanceStatus, string> = {
                        present: 'bg-emerald-600 text-white border-emerald-600',
                        late: 'bg-amber-500 text-white border-amber-500',
                        absent: 'bg-rose-600 text-white border-rose-600',
                        leave: 'bg-sky-600 text-white border-sky-600',
                      };
                      return (
                        <button
                          key={status}
                          type="button"
                          disabled={!canManage}
                          onClick={() => handleStatusChange(student.id, status)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                            active
                              ? activeColors[status]
                              : 'border-[#D4DDD5] bg-[#FAFBF9] text-[#22332D] hover:bg-slate-100'
                          }`}
                        >
                          {pickText(ATTENDANCE_STATUS_LABELS[status], language)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
