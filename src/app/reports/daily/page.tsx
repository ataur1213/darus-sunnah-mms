'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  MessageSquare,
  Plus,
  Search,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import { TODAY_ISO } from '@/data/sample-data';
import { formatDateLocalized, formatNum, pickText, UI_LABELS } from '@/lib/i18n';
import {
  COMPLETION_STATUS_LABELS,
  EMPTY_TASKS,
  getCompletedTaskCount,
  getCompletionStatus,
  HOMEWORK_TASK_LABELS,
  HOMEWORK_TASK_ORDER,
} from '@/lib/homework';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import type { HomeworkCompletionStatus } from '@/types/domain';

type ReportViewTab = 'lessons' | 'completion_report';

export default function DailyReportsPage() {
  const {
    language,
    previewRole,
    previewTeacherId,
    previewGuardianId,
    branches,
    classes,
    students,
    teachers,
    guardians,
    dailyReports,
    homeworkCompletions,
    addDailyReport,
    toggleHomeworkTask,
    saveParentHomeworkComment,
  } = useApp();

  const canPublish = ROLE_DEFINITIONS[previewRole].capabilities.canSubmitDailyReports;
  const activeTeacher = teachers.find((t) => t.id === previewTeacherId) ?? teachers[0];
  const activeGuardian = guardians.find((g) => g.id === previewGuardianId) ?? guardians[0];

  const [viewTab, setViewTab] = useState<ReportViewTab>(
    previewRole === 'guardian' ? 'lessons' : 'lessons'
  );
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [subjectQuery, setSubjectQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | HomeworkCompletionStatus>('all');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Publish Modal State
  const [open, setOpen] = useState(false);
  const teacherAllowedBranches = useMemo(
    () =>
      previewRole === 'teacher' && activeTeacher
        ? branches.filter((b) => activeTeacher.assignedBranchIds.includes(b.id))
        : branches,
    [activeTeacher, branches, previewRole]
  );

  const [formDate, setFormDate] = useState(TODAY_ISO);
  const [branchId, setBranchId] = useState(
    teacherAllowedBranches[0]?.id ?? branches[0]?.id ?? ''
  );
  const [classId, setClassId] = useState(classes[0]?.id ?? '');
  const [teacherId, setTeacherId] = useState(activeTeacher?.id ?? teachers[0]?.id ?? '');
  const [subjectBn, setSubjectBn] = useState('');
  const [lessonBn, setLessonBn] = useState('');
  const [readingBn, setReadingBn] = useState('');
  const [writingBn, setWritingBn] = useState('');
  const [memorizationBn, setMemorizationBn] = useState('');
  const [homeworkBn, setHomeworkBn] = useState('');
  const [specialInstructionsBn, setSpecialInstructionsBn] = useState('');
  const [hifzSabaqBn, setHifzSabaqBn] = useState('');
  const [hifzSabaqiBn, setHifzSabaqiBn] = useState('');
  const [hifzManzilBn, setHifzManzilBn] = useState('');
  const [hifzTargetBn, setHifzTargetBn] = useState('');
  const [hifzRevisionBn, setHifzRevisionBn] = useState('');
  const [presentCount, setPresentCount] = useState(5);

  const effectiveBranchId = teacherAllowedBranches.some((b) => b.id === branchId)
    ? branchId
    : teacherAllowedBranches[0]?.id ?? '';

  const formClasses = useMemo(() => {
    const byBranch = classes.filter((c) => c.branchId === effectiveBranchId);
    if (previewRole === 'teacher' && activeTeacher) {
      return byBranch.filter((c) => activeTeacher.assignedClassIds.includes(c.id));
    }
    return byBranch;
  }, [activeTeacher, classes, effectiveBranchId, previewRole]);

  const effectiveClassId = formClasses.some((c) => c.id === classId)
    ? classId
    : formClasses[0]?.id ?? '';

  const isHifzSelected = effectiveBranchId === 'branch-hifz';

  // Role-scoped base reports
  const scopedReports = useMemo(() => {
    if (previewRole === 'teacher' && activeTeacher) {
      return dailyReports.filter((r) => activeTeacher.assignedClassIds.includes(r.classId));
    }
    if (previewRole === 'guardian' && activeGuardian) {
      const childClassIds = students
        .filter((s) => activeGuardian.linkedStudentIds.includes(s.id))
        .map((s) => s.classId);
      return dailyReports.filter((r) => childClassIds.includes(r.classId));
    }
    return dailyReports;
  }, [activeGuardian, activeTeacher, dailyReports, previewRole, students]);

  // Role-scoped students for completion tracking & reporting
  const scopedStudents = useMemo(() => {
    const active = students.filter((s) => s.status === 'active');
    if (previewRole === 'teacher' && activeTeacher) {
      return active.filter((s) => activeTeacher.assignedClassIds.includes(s.classId));
    }
    if (previewRole === 'guardian' && activeGuardian) {
      return active.filter((s) => activeGuardian.linkedStudentIds.includes(s.id));
    }
    return active;
  }, [activeGuardian, activeTeacher, previewRole, students]);

  const availableFilterClasses = useMemo(() => {
    let base = branchFilter === 'all' ? classes : classes.filter((c) => c.branchId === branchFilter);
    if (previewRole === 'teacher' && activeTeacher) {
      base = base.filter((c) => activeTeacher.assignedClassIds.includes(c.id));
    }
    if (previewRole === 'guardian' && activeGuardian) {
      const childClassIds = scopedStudents.map((s) => s.classId);
      base = base.filter((c) => childClassIds.includes(c.id));
    }
    return base;
  }, [activeTeacher, activeGuardian, branchFilter, classes, previewRole, scopedStudents]);

  // Filtered reports + matching completion records
  const filteredReports = useMemo(() => {
    const q = subjectQuery.trim().toLowerCase();
    return scopedReports.filter((r) => {
      if (dateFilter !== 'all' && r.date !== dateFilter) return false;
      if (branchFilter !== 'all' && r.branchId !== branchFilter) return false;
      if (classFilter !== 'all' && r.classId !== classFilter) return false;
      if (
        q &&
        !r.subject.bn.toLowerCase().includes(q) &&
        !r.subject.en.toLowerCase().includes(q) &&
        !r.lessonCovered.bn.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter !== 'all') {
        const classStudents = scopedStudents.filter((s) => s.classId === r.classId);
        const hasMatch = classStudents.some((st) => {
          const rec = homeworkCompletions.find(
            (c) => c.reportId === r.id && c.studentId === st.id
          );
          return getCompletionStatus(rec?.tasks) === statusFilter;
        });
        if (!hasMatch) return false;
      }
      return true;
    });
  }, [
    branchFilter,
    classFilter,
    dateFilter,
    homeworkCompletions,
    scopedReports,
    scopedStudents,
    statusFilter,
    subjectQuery,
  ]);

  // Flat rows for Completion Report & Progress Summary
  const completionRows = useMemo(() => {
    const rows = filteredReports.flatMap((report) => {
      const classStudents = scopedStudents.filter((s) => s.classId === report.classId);
      return classStudents.map((student) => {
        const record = homeworkCompletions.find(
          (c) => c.reportId === report.id && c.studentId === student.id
        );
        const tasks = record?.tasks ?? EMPTY_TASKS;
        const status = getCompletionStatus(tasks);
        return {
          key: `${report.id}-${student.id}`,
          report,
          student,
          record,
          tasks,
          status,
        };
      });
    });

    if (statusFilter === 'all') return rows;
    return rows.filter((row) => row.status === statusFilter);
  }, [filteredReports, homeworkCompletions, scopedStudents, statusFilter]);

  const progressSummary = useMemo(() => {
    const total = completionRows.length;
    const completed = completionRows.filter((r) => r.status === 'completed').length;
    const partial = completionRows.filter((r) => r.status === 'partial').length;
    const pending = completionRows.filter((r) => r.status === 'pending').length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, partial, pending, rate };
  }, [completionRows]);

  const handlePublishSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subjectBn.trim() || !lessonBn.trim() || !effectiveClassId) return;
    addDailyReport({
      date: formDate,
      branchId: effectiveBranchId,
      classId: effectiveClassId,
      teacherId: previewRole === 'teacher' && activeTeacher ? activeTeacher.id : teacherId,
      subjectBn,
      subjectEn: subjectBn,
      lessonBn,
      lessonEn: lessonBn,
      readingBn,
      readingEn: readingBn,
      writingBn,
      writingEn: writingBn,
      memorizationBn,
      memorizationEn: memorizationBn,
      homeworkBn: homeworkBn || (language === 'bn' ? 'নিয়মিত পুনরাবৃত্তি' : 'Regular revision'),
      homeworkEn: homeworkBn || 'Regular revision',
      specialInstructionsBn,
      specialInstructionsEn: specialInstructionsBn,
      hifzSabaqBn: isHifzSelected ? hifzSabaqBn : undefined,
      hifzSabaqiBn: isHifzSelected ? hifzSabaqiBn : undefined,
      hifzManzilBn: isHifzSelected ? hifzManzilBn : undefined,
      hifzTargetBn: isHifzSelected ? hifzTargetBn : undefined,
      hifzRevisionBn: isHifzSelected ? hifzRevisionBn : undefined,
      studentsPresentCount: presentCount,
    });
    setSubjectBn('');
    setLessonBn('');
    setReadingBn('');
    setWritingBn('');
    setMemorizationBn('');
    setHomeworkBn('');
    setSpecialInstructionsBn('');
    setHifzSabaqBn('');
    setHifzSabaqiBn('');
    setHifzManzilBn('');
    setHifzTargetBn('');
    setHifzRevisionBn('');
    setOpen(false);
    setSavedNotice(
      language === 'bn'
        ? 'দৈনিক পাঠ ও বাড়ির কাজ প্রকাশিত হয়েছে (অস্থায়ী সেশন প্রিভিউ)।'
        : 'Daily lesson and homework published (temporary preview state).'
    );
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleSaveComment = (reportId: string, studentId: string) => {
    const key = `${reportId}-${studentId}`;
    const existing = homeworkCompletions.find(
      (c) => c.reportId === reportId && c.studentId === studentId
    );
    const value = commentDrafts[key] ?? existing?.parentComment ?? '';
    saveParentHomeworkComment(
      reportId,
      studentId,
      value,
      previewRole === 'guardian' ? activeGuardian?.id : undefined
    );
    setSavedNotice(
      language === 'bn'
        ? 'অভিভাবকের মন্তব্য সংরক্ষিত হয়েছে (অস্থায়ী সেশন)।'
        : 'Parent comment saved in temporary preview state.'
    );
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const statusBadgeClass = (status: HomeworkCompletionStatus) => {
    if (status === 'completed') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (status === 'partial') return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={language === 'bn' ? 'দৈনিক পাঠ ও বাড়ির কাজ' : 'Daily Lessons & Homework'}
        subtitle={
          previewRole === 'guardian'
            ? language === 'bn'
              ? 'সংযুক্ত সন্তানের প্রতিদিনের পড়া, লেখা, মুখস্থ ও বাড়ির কাজ সম্পন্ন/বাকি নির্ধারণ ও মন্তব্য'
              : 'Track your linked children’s daily Reading, Writing, Memorization, and Homework completion'
            : previewRole === 'teacher'
              ? language === 'bn'
                ? 'নির্ধারিত বিভাগ ও শ্রেণির দৈনিক পাঠ প্রকাশ, হিফজ সবক ও বাড়ির কাজ সম্পন্ন প্রতিবেদন'
                : 'Publish daily lessons for assigned classes and monitor student homework completion'
              : language === 'bn'
                ? 'সকল বিভাগ ও শ্রেণির দৈনিক পাঠ্যসূচি এবং শিক্ষার্থীভিত্তিক বাড়ির কাজ সম্পন্ন প্রতিবেদন'
                : 'Institution-wide daily lessons, Hifz targets, and homework completion reports'
        }
        actions={
          canPublish ? (
            <button
              type="button"
              onClick={() => {
                if (previewRole === 'teacher' && activeTeacher) {
                  setBranchId(activeTeacher.assignedBranchIds[0] ?? branches[0]?.id ?? '');
                  setClassId(activeTeacher.assignedClassIds[0] ?? classes[0]?.id ?? '');
                  setTeacherId(activeTeacher.id);
                }
                setOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F6E52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B5640]"
            >
              <Plus className="h-4 w-4" />
              <span>{language === 'bn' ? 'নতুন পাঠ ও বাড়ির কাজ' : 'Publish Daily Lesson'}</span>
            </button>
          ) : null
        }
      />

      {savedNotice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>{savedNotice}</span>
        </div>
      ) : null}

      {/* View Tabs (Teacher & Admin see both Daily Lessons and Completion Report) */}
      {previewRole !== 'guardian' ? (
        <div className="flex flex-wrap gap-2 rounded-xl border border-[#E2E7E1] bg-white p-2">
          <button
            type="button"
            onClick={() => setViewTab('lessons')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              viewTab === 'lessons'
                ? 'bg-[#0F6E52] text-white'
                : 'text-[#22332D] hover:bg-[#F7F8F6]'
            }`}
          >
            <BookOpenCheck className="h-4 w-4" />
            <span>{language === 'bn' ? 'দৈনিক পাঠ্যসূচি ও হিফজ নির্দেশনা' : 'Daily Lessons & Hifz'}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewTab('completion_report')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              viewTab === 'completion_report'
                ? 'bg-[#0F6E52] text-white'
                : 'text-[#22332D] hover:bg-[#F7F8F6]'
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>
              {language === 'bn' ? 'বাড়ির কাজ সম্পন্ন প্রতিবেদন' : 'Homework Completion Report'}
            </span>
          </button>
        </div>
      ) : null}

      {/* Progress Summary Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-3.5">
          <p className="text-xs text-[#55665F]">{language === 'bn' ? 'মোট কাজ (শিক্ষার্থী)' : 'Total Entries'}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#16211D]">
            {formatNum(progressSummary.total, language)}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
          <p className="text-xs text-emerald-800">{language === 'bn' ? 'সম্পূর্ণ সম্পন্ন' : 'Completed'}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-900">
            {formatNum(progressSummary.completed, language)}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
          <p className="text-xs text-amber-800">{language === 'bn' ? 'আংশিক সম্পন্ন' : 'Partial'}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-amber-900">
            {formatNum(progressSummary.partial, language)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-3.5">
          <p className="text-xs text-[#55665F]">{language === 'bn' ? 'বাকি (Pending)' : 'Pending'}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#16211D]">
            {formatNum(progressSummary.pending, language)}
          </p>
        </div>
        <div className="col-span-2 rounded-xl border border-[#E2E7E1] bg-white p-3.5 sm:col-span-1">
          <p className="text-xs text-[#55665F]">{language === 'bn' ? 'সম্পন্নতার হার' : 'Completion Rate'}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#0F6E52]">
            {formatNum(progressSummary.rate, language)}%
          </p>
        </div>
      </section>

      {/* Date, Branch, Class, Subject & Status Filters */}
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E7E1] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label={language === 'bn' ? 'তারিখ ফিল্টার' : 'Filter by date'}
            className="w-full rounded-lg border border-[#D4DDD5] bg-white py-2 pr-3 pl-9 text-sm"
          >
            <option value="all">{language === 'bn' ? 'সকল তারিখ' : 'All Dates'}</option>
            {Array.from(new Set(scopedReports.map((r) => r.date))).map((dt) => (
              <option key={dt} value={dt}>
                {formatDateLocalized(dt, language)}
              </option>
            ))}
          </select>
        </div>

        <select
          value={branchFilter}
          onChange={(e) => {
            setBranchFilter(e.target.value);
            setClassFilter('all');
          }}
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
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          aria-label={pickText(UI_LABELS.allClasses, language)}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          <option value="all">{pickText(UI_LABELS.allClasses, language)}</option>
          {availableFilterClasses.map((c) => (
            <option key={c.id} value={c.id}>
              {pickText(c.name, language)}
            </option>
          ))}
        </select>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
          <input
            type="search"
            value={subjectQuery}
            onChange={(e) => setSubjectQuery(e.target.value)}
            placeholder={language === 'bn' ? 'বিষয় দিয়ে খুঁজুন...' : 'Filter by subject...'}
            className="w-full rounded-lg border border-[#D4DDD5] py-2 pr-3 pl-9 text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | HomeworkCompletionStatus)
          }
          aria-label={pickText(UI_LABELS.allStatuses, language)}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          <option value="all">{pickText(UI_LABELS.allStatuses, language)}</option>
          <option value="completed">{pickText(COMPLETION_STATUS_LABELS.completed, language)}</option>
          <option value="partial">{pickText(COMPLETION_STATUS_LABELS.partial, language)}</option>
          <option value="pending">{pickText(COMPLETION_STATUS_LABELS.pending, language)}</option>
        </select>
      </section>

      {/* Main Content by Tab */}
      {viewTab === 'completion_report' && previewRole !== 'guardian' ? (
        completionRows.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="rounded-xl border border-[#E2E7E1] bg-white p-4 sm:p-5">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E7E1] text-xs font-semibold text-[#55665F]">
                    <th className="py-2.5 pr-3">{language === 'bn' ? 'শিক্ষার্থী' : 'Student'}</th>
                    <th className="py-2.5 pr-3">{language === 'bn' ? 'শ্রেণি ও বিষয়' : 'Class & Subject'}</th>
                    <th className="py-2.5 pr-3">{language === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="py-2.5 pr-3 text-center">{pickText(HOMEWORK_TASK_LABELS.reading, language)}</th>
                    <th className="py-2.5 pr-3 text-center">{pickText(HOMEWORK_TASK_LABELS.writing, language)}</th>
                    <th className="py-2.5 pr-3 text-center">{pickText(HOMEWORK_TASK_LABELS.memorization, language)}</th>
                    <th className="py-2.5 pr-3 text-center">{pickText(HOMEWORK_TASK_LABELS.homework, language)}</th>
                    <th className="py-2.5 pr-3">{language === 'bn' ? 'অবস্থা' : 'Status'}</th>
                    <th className="py-2.5">{language === 'bn' ? 'অভিভাবকের মন্তব্য' : 'Parent Comment'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EE]">
                  {completionRows.map(({ key, report, student, record, tasks, status }) => {
                    const cls = classes.find((c) => c.id === report.classId);
                    return (
                      <tr key={key} className="hover:bg-[#FAFBF9]">
                        <td className="py-3 pr-3 font-semibold text-[#16211D]">
                          <p>{pickText(student.name, language)}</p>
                          <p className="text-[11px] font-normal text-[#55665F]">
                            {student.admissionNo}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-xs">
                          <p className="font-semibold text-[#16211D]">
                            {cls ? pickText(cls.name, language) : '-'}
                          </p>
                          <p className="line-clamp-1 text-[#55665F]">
                            {pickText(report.subject, language)}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-xs text-[#55665F]">
                          {formatDateLocalized(report.date, language)}
                        </td>
                        {HOMEWORK_TASK_ORDER.map((taskKey) => (
                          <td key={taskKey} className="py-3 pr-3 text-center">
                            {tasks[taskKey] ? (
                              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </span>
                            ) : (
                              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                                <Clock className="h-3.5 w-3.5" />
                              </span>
                            )}
                          </td>
                        ))}
                        <td className="py-3 pr-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(
                              status
                            )}`}
                          >
                            {pickText(COMPLETION_STATUS_LABELS[status], language)}
                          </span>
                        </td>
                        <td className="py-3 text-xs text-[#55665F]">
                          {record?.parentComment ? (
                            <span className="line-clamp-2 text-[#16211D]">{record.parentComment}</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredReports.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-4">
          {filteredReports.map((rep) => {
            const br = branches.find((b) => b.id === rep.branchId);
            const cl = classes.find((c) => c.id === rep.classId);
            const tch = teachers.find((t) => t.id === rep.teacherId);
            const classStudents = scopedStudents.filter((s) => s.classId === rep.classId);
            const completedStudents = classStudents.filter((st) => {
              const rec = homeworkCompletions.find(
                (c) => c.reportId === rep.id && c.studentId === st.id
              );
              return getCompletionStatus(rec?.tasks) === 'completed';
            }).length;

            return (
              <article
                key={rep.id}
                className="rounded-xl border border-[#E2E7E1] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EEF2EE] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-[#0F6E52]">
                        <BookOpenCheck className="h-3.5 w-3.5" />
                        {br ? pickText(br.name, language) : ''} • {cl ? pickText(cl.name, language) : ''}
                      </span>
                      <span className="text-xs text-[#55665F]">
                        {formatDateLocalized(rep.date, language)}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-bold text-[#16211D]">
                      {pickText(rep.subject, language)}
                    </h2>
                  </div>
                  <div className="text-right text-xs text-[#55665F]">
                    <p className="font-semibold text-[#16211D]">
                      {tch ? pickText(tch.name, language) : ''}
                    </p>
                    <p>
                      {language === 'bn' ? 'সম্পন্ন:' : 'Completed:'}{' '}
                      <span className="font-bold text-[#0F6E52]">
                        {formatNum(completedStudents, language)} / {formatNum(classStudents.length, language)}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Lesson Covered & 4 Core Task Blocks */}
                <div className="mt-3 space-y-3">
                  <div className="rounded-lg border border-[#EEF2EE] bg-[#FAFBF9] p-3 text-xs">
                    <p className="font-bold text-[#55665F]">
                      {language === 'bn' ? 'আজকের পাঠ্যসূচি ও আলোচনা' : 'Daily Curriculum / Lesson Covered'}
                    </p>
                    <p className="mt-1 leading-relaxed text-[#16211D]">
                      {pickText(rep.lessonCovered, language)}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg bg-[#FAFBF9] p-3">
                      <p className="font-bold text-[#0F6E52]">
                        {pickText(HOMEWORK_TASK_LABELS.reading, language)}
                      </p>
                      <p className="mt-1 leading-relaxed text-[#16211D]">
                        {rep.readingTask
                          ? pickText(rep.readingTask, language)
                          : pickText(rep.lessonCovered, language)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#FAFBF9] p-3">
                      <p className="font-bold text-[#0F6E52]">
                        {pickText(HOMEWORK_TASK_LABELS.writing, language)}
                      </p>
                      <p className="mt-1 leading-relaxed text-[#16211D]">
                        {rep.writingTask
                          ? pickText(rep.writingTask, language)
                          : language === 'bn'
                            ? 'পাঠ অনুযায়ী অনুশীলন লেখা'
                            : 'Practice writing per lesson'}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#FAFBF9] p-3">
                      <p className="font-bold text-[#0F6E52]">
                        {pickText(HOMEWORK_TASK_LABELS.memorization, language)}
                      </p>
                      <p className="mt-1 leading-relaxed text-[#16211D]">
                        {rep.memorizationTask
                          ? pickText(rep.memorizationTask, language)
                          : language === 'bn'
                            ? 'মূল অংশ মুখস্থ করা'
                            : 'Memorize key portion'}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#FAFBF9] p-3">
                      <p className="font-bold text-[#0F6E52]">
                        {pickText(HOMEWORK_TASK_LABELS.homework, language)}
                      </p>
                      <p className="mt-1 leading-relaxed text-[#16211D]">
                        {pickText(rep.homework, language)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Hifz Specific Section */}
                {rep.hifzDetails ? (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs">
                    <p className="font-bold text-amber-950">
                      {language === 'bn'
                        ? 'হিফজ বিভাগীয় নির্দেশনা (সবক, সাতসবক, আমুখতা ও লক্ষ্য)'
                        : 'Hifz Department Details (Sabaq, Sabaqi, Manzil & Targets)'}
                    </p>
                    <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <dt className="font-semibold text-amber-900">
                          {language === 'bn' ? 'সবক (Sabaq):' : 'Sabaq:'}
                        </dt>
                        <dd className="text-amber-950">{pickText(rep.hifzDetails.sabaq, language)}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-amber-900">
                          {language === 'bn' ? 'সাতসবক (Sabaqi):' : 'Sabaqi:'}
                        </dt>
                        <dd className="text-amber-950">{pickText(rep.hifzDetails.sabaqi, language)}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-amber-900">
                          {language === 'bn' ? 'আমুখতা (Manzil):' : 'Manzil:'}
                        </dt>
                        <dd className="text-amber-950">{pickText(rep.hifzDetails.manzil, language)}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-amber-900">
                          {language === 'bn' ? 'মুখস্থের লক্ষ্য:' : 'Memorization Target:'}
                        </dt>
                        <dd className="text-amber-950">
                          {pickText(rep.hifzDetails.memorizationTarget, language)}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="font-semibold text-amber-900">
                          {language === 'bn' ? 'পুনরাবৃত্তির নির্দেশনা:' : 'Revision Instructions:'}
                        </dt>
                        <dd className="text-amber-950">
                          {pickText(rep.hifzDetails.revisionInstructions, language)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ) : null}

                {rep.specialInstructions ? (
                  <p className="mt-3 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs text-sky-950">
                    <span className="font-bold">
                      {language === 'bn' ? 'বিশেষ নির্দেশনা:' : 'Special Instructions:'}
                    </span>{' '}
                    {pickText(rep.specialInstructions, language)}
                  </p>
                ) : null}

                {/* Guardian Interactive Homework Completion & Comment Section */}
                {previewRole === 'guardian' && classStudents.length > 0 ? (
                  <div className="mt-4 space-y-3 border-t border-[#E2E7E1] pt-4">
                    <p className="text-xs font-bold text-[#16211D]">
                      {language === 'bn'
                        ? 'আপনার সন্তানের আজকের কাজের অবস্থা হালনাগাদ করুন:'
                        : 'Update Homework Completion for Your Child:'}
                    </p>
                    {classStudents.map((child) => {
                      const rec = homeworkCompletions.find(
                        (c) => c.reportId === rep.id && c.studentId === child.id
                      );
                      const tasks = rec?.tasks ?? EMPTY_TASKS;
                      const status = getCompletionStatus(tasks);
                      const doneCount = getCompletedTaskCount(tasks);
                      const key = `${rep.id}-${child.id}`;
                      const commentVal = commentDrafts[key] ?? rec?.parentComment ?? '';

                      return (
                        <div
                          key={child.id}
                          className="rounded-xl border border-[#DCE5DD] bg-[#FAFBF9] p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-[#16211D]">
                                {pickText(child.name, language)}
                              </p>
                              <p className="text-[11px] text-[#55665F]">
                                {formatNum(doneCount, language)} / {formatNum(4, language)}{' '}
                                {language === 'bn' ? 'টি অংশ সম্পন্ন' : 'tasks completed'}
                              </p>
                            </div>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                                status
                              )}`}
                            >
                              {pickText(COMPLETION_STATUS_LABELS[status], language)}
                            </span>
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {HOMEWORK_TASK_ORDER.map((taskKey) => {
                              const done = tasks[taskKey];
                              return (
                                <button
                                  key={taskKey}
                                  type="button"
                                  onClick={() =>
                                    toggleHomeworkTask(
                                      rep.id,
                                      child.id,
                                      taskKey,
                                      activeGuardian?.id
                                    )
                                  }
                                  aria-pressed={done}
                                  className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                                    done
                                      ? 'border-emerald-600 bg-emerald-600 text-white'
                                      : 'border-[#D4DDD5] bg-white text-[#22332D] hover:bg-slate-50'
                                  }`}
                                >
                                  <span>{pickText(HOMEWORK_TASK_LABELS[taskKey], language)}</span>
                                  <span className="text-[10px]">
                                    {done
                                      ? language === 'bn'
                                        ? '✓ সম্পন্ন'
                                        : '✓ Done'
                                      : language === 'bn'
                                        ? 'বাকি'
                                        : 'Pending'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                            <div className="relative flex-1">
                              <MessageSquare className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64756E]" />
                              <input
                                type="text"
                                value={commentVal}
                                onChange={(e) =>
                                  setCommentDrafts((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }))
                                }
                                placeholder={
                                  language === 'bn'
                                    ? 'অভিভাবকের মন্তব্য লিখুন (যেমন: পড়া ও মুখস্থ শেষ হয়েছে)...'
                                    : 'Add parent comment (e.g., Reading and memorization completed)...'
                                }
                                className="w-full rounded-lg border border-[#D4DDD5] bg-white py-1.5 pr-3 pl-8 text-xs"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSaveComment(rep.id, child.id)}
                              className="shrink-0 rounded-lg bg-[#0F6E52] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B5640]"
                            >
                              {language === 'bn' ? 'মন্তব্য সংরক্ষণ' : 'Save Comment'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {/* Publish Daily Lesson & Homework Modal */}
      <ModalDrawer
        open={open}
        onClose={() => setOpen(false)}
        title={language === 'bn' ? 'নতুন দৈনিক পাঠ ও বাড়ির কাজ প্রকাশ' : 'Publish Daily Lesson & Homework'}
        subtitle={
          language === 'bn'
            ? 'শিক্ষক শুধুমাত্র নির্ধারিত বিভাগ ও শ্রেণিতে প্রকাশ করতে পারবেন'
            : 'Teachers publish strictly to assigned branches and classes'
        }
      >
        <form onSubmit={handlePublishSubmit} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'তারিখ' : 'Date'}
              </label>
              <input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'বিভাগ' : 'Branch'}
              </label>
              <select
                value={effectiveBranchId}
                onChange={(e) => {
                  const next = e.target.value;
                  setBranchId(next);
                  const first = classes.find((c) => c.branchId === next);
                  if (first) setClassId(first.id);
                }}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {teacherAllowedBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {pickText(b.name, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শ্রেণি' : 'Class'}
              </label>
              <select
                value={effectiveClassId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {formClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pickText(c.name, language)}
                  </option>
                ))}
              </select>
            </div>
            {previewRole === 'super_admin' ? (
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {language === 'bn' ? 'শিক্ষক' : 'Teacher'}
                </label>
                <select
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {pickText(t.name, language)}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {language === 'bn' ? 'উপস্থিত শিক্ষার্থী' : 'Students Present'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={presentCount}
                  onChange={(e) => setPresentCount(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'বিষয় / কিতাব' : 'Subject / Kitab'} *
            </label>
            <input
              type="text"
              required
              value={subjectBn}
              onChange={(e) => setSubjectBn(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'দৈনিক পাঠ্যসূচি (পড়ানো পাঠ)' : 'Daily Curriculum / Lesson Covered'} *
            </label>
            <textarea
              rows={2}
              required
              value={lessonBn}
              onChange={(e) => setLessonBn(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'পড়া (Reading)' : 'Reading'}
              </label>
              <input
                type="text"
                value={readingBn}
                onChange={(e) => setReadingBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'লেখা (Writing)' : 'Writing'}
              </label>
              <input
                type="text"
                value={writingBn}
                onChange={(e) => setWritingBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'মুখস্থ (Memorization)' : 'Memorization'}
              </label>
              <input
                type="text"
                value={memorizationBn}
                onChange={(e) => setMemorizationBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'বাড়ির কাজ (Homework)' : 'Homework'} *
              </label>
              <input
                type="text"
                required
                value={homeworkBn}
                onChange={(e) => setHomeworkBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'বিশেষ নির্দেশনা' : 'Special Instructions'}
            </label>
            <input
              type="text"
              value={specialInstructionsBn}
              onChange={(e) => setSpecialInstructionsBn(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>

          {isHifzSelected ? (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
              <p className="text-xs font-bold text-amber-950">
                {language === 'bn'
                  ? 'হিফজ বিভাগীয় তথ্য (Sabaq, Sabaqi, Manzil & Revision)'
                  : 'Hifz Department Fields'}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  value={hifzSabaqBn}
                  onChange={(e) => setHifzSabaqBn(e.target.value)}
                  placeholder={language === 'bn' ? 'সবক (Sabaq)' : 'Sabaq'}
                  className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={hifzSabaqiBn}
                  onChange={(e) => setHifzSabaqiBn(e.target.value)}
                  placeholder={language === 'bn' ? 'সাতসবক (Sabaqi)' : 'Sabaqi'}
                  className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={hifzManzilBn}
                  onChange={(e) => setHifzManzilBn(e.target.value)}
                  placeholder={language === 'bn' ? 'আমুখতা (Manzil)' : 'Manzil'}
                  className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={hifzTargetBn}
                  onChange={(e) => setHifzTargetBn(e.target.value)}
                  placeholder={language === 'bn' ? 'মুখস্থের লক্ষ্য (Memorization Target)' : 'Memorization Target'}
                  className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={hifzRevisionBn}
                  onChange={(e) => setHifzRevisionBn(e.target.value)}
                  placeholder={language === 'bn' ? 'পুনরাবৃত্তির নির্দেশনা (Revision)' : 'Revision Instructions'}
                  className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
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
    </div>
  );
}
