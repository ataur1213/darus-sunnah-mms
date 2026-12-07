'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  CheckCircle2,
  ClipboardEdit,
  FileSpreadsheet,
  Medal,
  Printer,
  Table2,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { evaluateSubjectScore, getExamSubjectConfigs } from '@/lib/exam-grading';
import { formatNum, pickText, UI_LABELS } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ExamStatusBadge } from '@/components/ui/StatusBadge';
import type { ExamSubjectConfig } from '@/types/domain';

type ResultsTab = 'merit' | 'marks_entry' | 'class_sheet';
type MeritScope = 'class' | 'branch';

/** Drafts are scoped per exam + subject + student so they never leak across selections. */
function entryDraftKey(examId: string, subjectId: string, studentId: string): string {
  return `${examId}::${subjectId}::${studentId}`;
}

export default function ResultsPage() {
  const {
    language,
    previewRole,
    previewTeacherId,
    previewGuardianId,
    settings,
    exams,
    examResults,
    students,
    teachers,
    branches,
    classes,
    guardians,
    upsertStudentExamMarks,
  } = useApp();

  const activeTeacher = teachers.find((t) => t.id === previewTeacherId);
  const activeGuardian = guardians.find((g) => g.id === previewGuardianId);

  const [tab, setTab] = useState<ResultsTab>('merit');
  // Tabs other than merit are admin/teacher only — guardians always get the merit view.
  const activeTab: ResultsTab = previewRole === 'guardian' ? 'merit' : tab;
  const [meritScope, setMeritScope] = useState<MeritScope>('class');
  const [examFilter, setExamFilter] = useState<string>(exams[0]?.id ?? 'all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');

  // Marks entry local draft map keyed by `${examId}::${subjectId}::${studentId}`
  const [entryDrafts, setEntryDrafts] = useState<
    Record<string, { obtained: number; isAbsent: boolean }>
  >({});
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [entryFeedback, setEntryFeedback] = useState<string | null>(null);

  const visibleExams = useMemo(() => {
    return exams.filter((ex) => {
      if (previewRole === 'guardian') {
        if (!activeGuardian) return false;
        return ex.status === 'published';
      }
      if (previewRole === 'teacher') {
        if (!activeTeacher) return false;
        return (
          ex.status !== 'archived' &&
          ex.classIds.some((cid) => activeTeacher.assignedClassIds.includes(cid))
        );
      }
      return ex.status !== 'archived';
    });
  }, [activeGuardian, activeTeacher, exams, previewRole]);

  const effectiveExamId =
    examFilter === 'all' || visibleExams.some((e) => e.id === examFilter)
      ? examFilter
      : visibleExams[0]?.id ?? 'all';

  const selectedExam = useMemo(
    () =>
      exams.find((e) => e.id === effectiveExamId) ??
      visibleExams[0],
    [effectiveExamId, exams, visibleExams]
  );

  // Scoped results for Merit List & Class Sheet
  const scopedResults = useMemo(() => {
    const publishedExamIds = new Set(
      exams.filter((e) => e.status === 'published').map((e) => e.id)
    );
    const archivedExamIds = new Set(
      exams.filter((e) => e.status === 'archived').map((e) => e.id)
    );

    let list = examResults;
    if (previewRole === 'guardian') {
      // Guardians only ever receive published, non-draft results of their linked children.
      list = activeGuardian
        ? list.filter(
            (r) =>
              activeGuardian.linkedStudentIds.includes(r.studentId) &&
              publishedExamIds.has(r.examId) &&
              r.submissionStatus !== 'draft'
          )
        : [];
    } else if (previewRole === 'teacher') {
      list = activeTeacher
        ? list.filter((r) => activeTeacher.assignedClassIds.includes(r.classId))
        : [];
    }

    return list
      .filter((r) => {
        if (archivedExamIds.has(r.examId)) return false;
        if (effectiveExamId !== 'all' && r.examId !== effectiveExamId) return false;
        if (branchFilter !== 'all' && r.branchId !== branchFilter) return false;
        if (classFilter !== 'all' && r.classId !== classFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const rankA = meritScope === 'branch' ? (a.branchMeritPosition ?? 0) : a.meritPosition;
        const rankB = meritScope === 'branch' ? (b.branchMeritPosition ?? 0) : b.meritPosition;
        if (rankA > 0 && rankB > 0) return rankA - rankB;
        if (rankA > 0) return -1;
        if (rankB > 0) return 1;
        return b.totalObtained - a.totalObtained;
      });
  }, [
    activeGuardian,
    activeTeacher,
    branchFilter,
    classFilter,
    effectiveExamId,
    examResults,
    exams,
    meritScope,
    previewRole,
  ]);

  // Tie detection map for displayed results
  const rankFrequency = useMemo(() => {
    const counts = new Map<number, number>();
    for (const r of scopedResults) {
      const rank = meritScope === 'branch' ? (r.branchMeritPosition ?? 0) : r.meritPosition;
      if (rank > 0) counts.set(rank, (counts.get(rank) ?? 0) + 1);
    }
    return counts;
  }, [meritScope, scopedResults]);

  // Available classes for selected exam (and scoped to teacher if teacher role)
  const entryClasses = useMemo(() => {
    if (!selectedExam) return [];
    let clsList = classes.filter((c) => selectedExam.classIds.includes(c.id));
    if (previewRole === 'teacher') {
      if (!activeTeacher) return [];
      clsList = clsList.filter((c) => activeTeacher.assignedClassIds.includes(c.id));
    }
    return clsList;
  }, [activeTeacher, classes, previewRole, selectedExam]);

  const effectiveEntryClassId = entryClasses.some((c) => c.id === classFilter)
    ? classFilter
    : entryClasses[0]?.id ?? '';

  // Subjects available for Marks Entry (a teacher only ever sees subjects assigned to them)
  const entrySubjects = useMemo(() => {
    if (!selectedExam) return [];
    const base: ExamSubjectConfig[] = getExamSubjectConfigs(selectedExam);
    if (previewRole === 'teacher') {
      if (!activeTeacher) return [];
      return base.filter(
        (s) => !s.assignedTeacherId || s.assignedTeacherId === activeTeacher.id
      );
    }
    return base;
  }, [activeTeacher, previewRole, selectedExam]);

  const activeSubject =
    entrySubjects.find((s) => s.id === selectedSubjectId) ?? entrySubjects[0];

  const entryStudents = useMemo(
    () =>
      students.filter(
        (s) => s.status === 'active' && s.classId === effectiveEntryClassId
      ),
    [effectiveEntryClassId, students]
  );

  const handleSaveStudentMark = (
    studentId: string,
    submissionStatus: 'draft' | 'submitted'
  ) => {
    if (!selectedExam || !activeSubject) return;
    const existingRes = examResults.find(
      (r) => r.examId === selectedExam.id && r.studentId === studentId
    );
    const existingScore = existingRes?.scores.find(
      (sc) =>
        (activeSubject.id && sc.subjectId === activeSubject.id) ||
        sc.subject.bn === activeSubject.name.bn
    );
    const draft =
      entryDrafts[entryDraftKey(selectedExam.id, activeSubject.id, studentId)];
    const obtained = draft ? draft.obtained : existingScore?.obtained ?? 0;
    const isAbsent = draft ? draft.isAbsent : Boolean(existingScore?.isAbsent);

    upsertStudentExamMarks({
      examId: selectedExam.id,
      studentId,
      subjectScore: {
        subjectId: activeSubject.id,
        subject: activeSubject.name,
        obtained: isAbsent ? 0 : Math.min(activeSubject.fullMarks, Math.max(0, obtained)),
        total: activeSubject.fullMarks,
        passMarks: activeSubject.passMarks,
        isAbsent,
        updatedByTeacherId: previewRole === 'teacher' ? activeTeacher?.id : undefined,
      },
      submissionStatus,
    });

    setEntryFeedback(
      language === 'bn'
        ? submissionStatus === 'submitted'
          ? 'নম্বর দাখিল ও মেধা তালিকা স্বয়ংক্রিয়ভাবে হালনাগাদ হয়েছে।'
          : 'নম্বর খসড়া (Draft) হিসেবে সংরক্ষিত হয়েছে।'
        : submissionStatus === 'submitted'
          ? 'Marks submitted and merit rankings recalculated.'
          : 'Marks saved as draft.'
    );
    setTimeout(() => setEntryFeedback(null), 3000);
  };

  const classSheetResults = useMemo(() => {
    if (!selectedExam || !effectiveEntryClassId) return [];
    return examResults
      .filter(
        (r) => r.examId === selectedExam.id && r.classId === effectiveEntryClassId
      )
      .sort((a, b) => {
        if (a.meritPosition > 0 && b.meritPosition > 0) return a.meritPosition - b.meritPosition;
        if (a.meritPosition > 0) return -1;
        if (b.meritPosition > 0) return 1;
        return b.totalObtained - a.totalObtained;
      });
  }, [effectiveEntryClassId, examResults, selectedExam]);

  // Subject columns for the printable class result sheet (legacy exams fall back to `subjects`)
  const classSheetSubjects = selectedExam ? getExamSubjectConfigs(selectedExam) : [];

  return (
    <div className="space-y-5">
      {/* Print-Only Institution Header for Class Result Sheet */}
      <div className="hidden border-b-2 border-[#0F6E52] pb-3 text-center print:block">
        <h2 className="text-lg font-bold text-[#16211D]">{pickText(settings.name, language)}</h2>
        <p className="text-xs text-[#55665F]">
          {pickText(settings.address, language)} • {settings.phone}
        </p>
        {selectedExam ? (
          <p className="mt-1 text-sm font-bold text-[#0F6E52]">
            {pickText(selectedExam.title, language)} —{' '}
            {activeTab === 'class_sheet'
              ? language === 'bn'
                ? 'শ্রেণি ফলাফল শীট'
                : 'Class Result Sheet'
              : activeTab === 'marks_entry'
                ? language === 'bn'
                  ? 'নম্বর এন্ট্রি তালিকা'
                  : 'Marks Entry Sheet'
                : language === 'bn'
                  ? 'ফলাফল ও মেধা তালিকা'
                  : 'Results & Merit List'}
          </p>
        ) : null}
      </div>

      <PageHeader
        title={language === 'bn' ? 'ফলাফল, নম্বর এন্ট্রি ও মেধা তালিকা' : 'Results, Marks Entry & Merit List'}
        subtitle={
          previewRole === 'guardian'
            ? language === 'bn'
              ? 'শুধুমাত্র প্রকাশিত পরীক্ষার ফলাফল ও আপনার সংযুক্ত সন্তানদের মার্কশিট'
              : 'Published examination results and printable marksheets for linked children'
            : language === 'bn'
              ? 'নম্বর এন্ট্রি, স্বয়ংক্রিয় GPA/Grade হিসাব, শ্রেণি ও বিভাগভিত্তিক মেধা তালিকা এবং প্রিন্টযোগ্য মার্কশিট'
              : 'Marks entry, automatic GPA/Grade calculation, Class/Branch merit lists, and printable marksheets'
        }
        actions={
          activeTab === 'class_sheet' ? (
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 rounded-lg bg-[#0F6E52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5640]"
            >
              <Printer className="h-4 w-4" />
              <span>{language === 'bn' ? 'ফলাফল শীট প্রিন্ট / PDF' : 'Print / Save PDF'}</span>
            </button>
          ) : null
        }
      />

      {/* Tabs (Teacher & Admin get Marks Entry & Class Result Sheet too) */}
      {previewRole !== 'guardian' ? (
        <div className="no-print flex flex-wrap gap-2 rounded-xl border border-[#E2E7E1] bg-white p-2">
          <button
            type="button"
            onClick={() => setTab('merit')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              activeTab === 'merit' ? 'bg-[#0F6E52] text-white' : 'text-[#22332D] hover:bg-[#F7F8F6]'
            }`}
          >
            <Award className="h-4 w-4" />
            <span>{language === 'bn' ? 'ফলাফল ও মেধা তালিকা' : 'Results & Merit List'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('marks_entry')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              activeTab === 'marks_entry' ? 'bg-[#0F6E52] text-white' : 'text-[#22332D] hover:bg-[#F7F8F6]'
            }`}
          >
            <ClipboardEdit className="h-4 w-4" />
            <span>{language === 'bn' ? 'নম্বর এন্ট্রি ও মূল্যায়ন' : 'Marks Entry'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('class_sheet')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              activeTab === 'class_sheet' ? 'bg-[#0F6E52] text-white' : 'text-[#22332D] hover:bg-[#F7F8F6]'
            }`}
          >
            <Table2 className="h-4 w-4" />
            <span>{language === 'bn' ? 'শ্রেণি ফলাফল শীট' : 'Class Result Sheet'}</span>
          </button>
        </div>
      ) : null}

      {/* Filter Bar */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-[#E2E7E1] bg-white p-4 sm:grid-cols-3">
        <select
          value={effectiveExamId}
          onChange={(e) => {
            setExamFilter(e.target.value);
            setSelectedSubjectId('');
          }}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          {activeTab === 'merit' ? (
            <option value="all">{language === 'bn' ? 'সকল পরীক্ষা' : 'All Examinations'}</option>
          ) : null}
          {visibleExams.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {pickText(ex.title, language)}
            </option>
          ))}
        </select>

        {activeTab === 'merit' ? (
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
        ) : null}

        <select
          value={activeTab === 'merit' ? classFilter : effectiveEntryClassId}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          {activeTab === 'merit' ? (
            <option value="all">{pickText(UI_LABELS.allClasses, language)}</option>
          ) : null}
          {(activeTab === 'merit'
            ? classes.filter((c) => branchFilter === 'all' || c.branchId === branchFilter)
            : entryClasses
          ).map((c) => (
            <option key={c.id} value={c.id}>
              {pickText(c.name, language)}
            </option>
          ))}
        </select>
      </div>

      {/* TAB 1: MERIT LIST & RESULTS */}
      {activeTab === 'merit' ? (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-[#D4DDD5] bg-white p-1 text-xs">
              <button
                type="button"
                onClick={() => setMeritScope('class')}
                className={`rounded-md px-3 py-1.5 font-semibold ${
                  meritScope === 'class' ? 'bg-[#0F6E52] text-white' : 'text-[#55665F]'
                }`}
              >
                {language === 'bn' ? 'শ্রেণিভিত্তিক মেধা তালিকা' : 'Class-wise Merit List'}
              </button>
              <button
                type="button"
                onClick={() => setMeritScope('branch')}
                className={`rounded-md px-3 py-1.5 font-semibold ${
                  meritScope === 'branch' ? 'bg-[#0F6E52] text-white' : 'text-[#55665F]'
                }`}
              >
                {language === 'bn' ? 'বিভাগভিত্তিক মেধা তালিকা' : 'Branch-wise Merit List'}
              </button>
            </div>
            {previewRole === 'guardian' ? (
              <span className="text-xs font-medium text-[#0F6E52]">
                {language === 'bn'
                  ? 'শুধুমাত্র প্রকাশিত পরীক্ষার ফলাফল প্রদর্শিত হচ্ছে'
                  : 'Showing published examination results only'}
              </span>
            ) : null}
          </div>

          {scopedResults.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-4">
              {scopedResults.map((res) => {
                const student = students.find((s) => s.id === res.studentId);
                const exam = exams.find((e) => e.id === res.examId);
                const cls = classes.find((c) => c.id === res.classId);
                const branch = branches.find((b) => b.id === res.branchId);
                const rank =
                  meritScope === 'branch'
                    ? (res.branchMeritPosition ?? 0)
                    : res.meritPosition;
                const isTopThree = rank > 0 && rank <= 3;
                const isTied = rank > 0 && (rankFrequency.get(rank) ?? 0) > 1;

                return (
                  <div
                    key={res.id}
                    className="rounded-xl border border-[#E2E7E1] bg-white p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF2EE] pb-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-bold ${
                            isTopThree
                              ? 'bg-amber-100 text-amber-900'
                              : rank > 0
                                ? 'bg-emerald-50 text-[#0F6E52]'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isTopThree ? <Medal className="h-5 w-5" /> : <Award className="h-5 w-5" />}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-base font-bold text-[#16211D]">
                              {student ? pickText(student.name, language) : '-'}
                            </h2>
                            {exam ? <ExamStatusBadge status={exam.status} /> : null}
                          </div>
                          <p className="text-xs text-[#55665F]">
                            {branch ? pickText(branch.name, language) : ''} •{' '}
                            {cls ? pickText(cls.name, language) : ''} •{' '}
                            {exam ? pickText(exam.title, language) : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {rank > 0 ? (
                          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950">
                            {meritScope === 'branch'
                              ? language === 'bn'
                                ? 'বিভাগ মেধা'
                                : 'Branch Rank'
                              : language === 'bn'
                                ? 'শ্রেণি মেধা'
                                : 'Class Rank'}{' '}
                            #{formatNum(rank, language)}
                            {isTied
                              ? language === 'bn'
                                ? ' (যৌথ)'
                                : ' (Tie)'
                              : ''}
                          </span>
                        ) : (
                          <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800">
                            {res.submissionStatus === 'draft'
                              ? language === 'bn'
                                ? 'খসড়া (অপ্রকাশিত)'
                                : 'Draft'
                              : language === 'bn'
                                ? 'অনুপস্থিত/ফেল — র‍্যাংক নেই'
                                : 'Unranked (Absent/Fail)'}
                          </span>
                        )}

                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-[#0F6E52]">
                          {res.grade} • GPA {formatNum((res.gpa ?? 0).toFixed(2), language)} •{' '}
                          {formatNum(res.percentage, language)}%
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {res.scores.map((sc, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between rounded-lg bg-[#FAFBF9] px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-[#22332D]">
                            {pickText(sc.subject, language)}
                          </span>
                          <span
                            className={`font-bold tabular-nums ${
                              sc.isAbsent ? 'text-rose-700' : 'text-[#16211D]'
                            }`}
                          >
                            {sc.isAbsent
                              ? language === 'bn'
                                ? 'অনুপস্থিত'
                                : 'Absent'
                              : `${formatNum(sc.obtained, language)} / ${formatNum(sc.total, language)}`}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#55665F]">
                      <p>{pickText(res.remarks, language)}</p>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[#16211D]">
                          {language === 'bn' ? 'সর্বমোট:' : 'Total:'}{' '}
                          {formatNum(res.totalObtained, language)} /{' '}
                          {formatNum(res.totalPossible, language)}
                        </span>
                        <Link
                          href={`/results/${res.examId}/${res.studentId}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0F6E52]/30 bg-emerald-50/70 px-2.5 py-1 font-semibold text-[#0F6E52] hover:bg-emerald-100"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5" />
                          <span>{language === 'bn' ? 'মার্কশিট ও প্রিন্ট' : 'Marksheet & Print'}</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 2: MARKS ENTRY */}
      {activeTab === 'marks_entry' && previewRole !== 'guardian' ? (
        <div className="space-y-4 rounded-xl border border-[#E2E7E1] bg-white p-5">
          {!selectedExam || !activeSubject ? (
            selectedExam && entrySubjects.length === 0 ? (
              <EmptyState
                title={
                  language === 'bn'
                    ? 'এই পরীক্ষায় আপনার কোনো বিষয় নির্ধারিত হয়নি'
                    : 'No subject assigned to you in this exam'
                }
                description={
                  language === 'bn'
                    ? 'শিক্ষক শুধুমাত্র নিজের নির্ধারিত বিষয়ে নম্বর এন্ট্রি করতে পারবেন। অ্যাডমিন পরীক্ষার বিষয় কনফিগারেশন থেকে শিক্ষক নির্ধারণ করবেন।'
                    : 'Teachers can only enter marks for subjects assigned to them. The admin assigns teachers from the exam subject configuration.'
                }
              />
            ) : (
              <EmptyState />
            )
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2EE] pb-3.5">
                <div>
                  <h2 className="text-base font-bold text-[#16211D]">
                    {pickText(selectedExam.title, language)}
                  </h2>
                  <p className="text-xs text-[#55665F]">
                    {language === 'bn' ? 'বিষয় নির্বাচন:' : 'Subject:'} {pickText(activeSubject.name, language)} •{' '}
                    {language === 'bn' ? 'পূর্ণমান:' : 'Full:'} {formatNum(activeSubject.fullMarks, language)} •{' '}
                    {language === 'bn' ? 'পাস:' : 'Pass:'} {formatNum(activeSubject.passMarks, language)}
                  </p>
                </div>

                <select
                  value={activeSubject.id}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm font-medium"
                >
                  {entrySubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {pickText(s.name, language)} ({formatNum(s.fullMarks, language)})
                    </option>
                  ))}
                </select>
              </div>

              {entryFeedback ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  <span>{entryFeedback}</span>
                </div>
              ) : null}

              {entryClasses.length === 0 ? (
                <EmptyState
                  title={
                    language === 'bn'
                      ? 'আপনার নির্ধারিত শ্রেণি এই পরীক্ষায় অন্তর্ভুক্ত নয়'
                      : 'No assigned class in this exam'
                  }
                  description={
                    language === 'bn'
                      ? 'শিক্ষক শুধুমাত্র নিজের নির্ধারিত শ্রেণির শিক্ষার্থীদের নম্বর এন্ট্রি করবেন।'
                      : 'Teachers can only enter marks for students of their assigned classes.'
                  }
                />
              ) : entryStudents.length === 0 ? (
                <EmptyState />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[740px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E7E1] text-xs font-semibold text-[#55665F]">
                        <th className="py-2.5 pr-3">{language === 'bn' ? 'রোল ও শিক্ষার্থী' : 'Roll & Student'}</th>
                        <th className="py-2.5 pr-3">{language === 'bn' ? 'প্রাপ্ত নম্বর' : 'Obtained Marks'}</th>
                        <th className="py-2.5 pr-3 text-center">{language === 'bn' ? 'অনুপস্থিত' : 'Absent'}</th>
                        <th className="py-2.5 pr-3">{language === 'bn' ? 'স্বয়ংক্রিয় গ্রেড' : 'Auto Grade'}</th>
                        <th className="py-2.5 pr-3">{language === 'bn' ? 'জমার অবস্থা' : 'Status'}</th>
                        <th className="py-2.5 text-right">{language === 'bn' ? 'সংরক্ষণ' : 'Action'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2EE]">
                      {entryStudents.map((st) => {
                        const res = examResults.find(
                          (r) => r.examId === selectedExam.id && r.studentId === st.id
                        );
                        const existing = res?.scores.find(
                          (sc) =>
                            (activeSubject.id && sc.subjectId === activeSubject.id) ||
                            sc.subject.bn === activeSubject.name.bn
                        );
                        const draft =
                          entryDrafts[
                            entryDraftKey(selectedExam.id, activeSubject.id, st.id)
                          ];
                        const obtained = draft ? draft.obtained : existing?.obtained ?? 0;
                        const isAbsent = draft ? draft.isAbsent : Boolean(existing?.isAbsent);

                        const previewEval = evaluateSubjectScore(
                          {
                            subjectId: activeSubject.id,
                            subject: activeSubject.name,
                            obtained,
                            total: activeSubject.fullMarks,
                            passMarks: activeSubject.passMarks,
                            isAbsent,
                          },
                          activeSubject.passMarks,
                          settings.gradeScale
                        );

                        return (
                          <tr key={st.id} className="hover:bg-[#FAFBF9]">
                            <td className="py-3 pr-3">
                              <p className="font-semibold text-[#16211D]">
                                {formatNum(st.rollNumber, language)}. {pickText(st.name, language)}
                              </p>
                              <p className="text-[11px] text-[#55665F]">{st.admissionNo}</p>
                            </td>
                            <td className="py-3 pr-3">
                              <input
                                type="number"
                                min={0}
                                max={activeSubject.fullMarks}
                                disabled={isAbsent}
                                value={isAbsent ? 0 : obtained}
                                onChange={(e) => {
                                  const nextVal = Number(e.target.value) || 0;
                                  setEntryDrafts((prev) => ({
                                    ...prev,
                                    [entryDraftKey(
                                      selectedExam.id,
                                      activeSubject.id,
                                      st.id
                                    )]: { obtained: nextVal, isAbsent },
                                  }));
                                }}
                                className="w-24 rounded-lg border border-[#D4DDD5] px-2.5 py-1.5 text-sm font-semibold tabular-nums disabled:bg-slate-100"
                              />
                            </td>
                            <td className="py-3 pr-3 text-center">
                              <input
                                type="checkbox"
                                checked={isAbsent}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setEntryDrafts((prev) => ({
                                    ...prev,
                                    [entryDraftKey(
                                      selectedExam.id,
                                      activeSubject.id,
                                      st.id
                                    )]: { obtained: checked ? 0 : obtained, isAbsent: checked },
                                  }));
                                }}
                                aria-label={language === 'bn' ? 'অনুপস্থিত' : 'Mark Absent'}
                                className="h-4 w-4 accent-rose-600"
                              />
                            </td>
                            <td className="py-3 pr-3 text-xs font-semibold">
                              <span
                                className={
                                  previewEval.passed ? 'text-[#0F6E52]' : 'text-rose-700'
                                }
                              >
                                {previewEval.grade} (GP {formatNum((previewEval.gradePoint ?? 0).toFixed(1), language)})
                              </span>
                            </td>
                            <td className="py-3 pr-3 text-xs">
                              {existing?.submissionStatus === 'submitted' ? (
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                                  {language === 'bn' ? 'দাখিলকৃত' : 'Submitted'}
                                </span>
                              ) : (
                                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
                                  {language === 'bn' ? 'খসড়া / বাকি' : 'Draft / Pending'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSaveStudentMark(st.id, 'draft')}
                                  className="rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-1 text-xs font-semibold text-[#16211D] hover:bg-slate-50"
                                >
                                  {language === 'bn' ? 'খসড়া' : 'Draft'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveStudentMark(st.id, 'submitted')}
                                  className="rounded-lg bg-[#0F6E52] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0B5640]"
                                >
                                  {language === 'bn' ? 'দাখিল' : 'Submit'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      ) : null}

      {/* TAB 3: CLASS RESULT SHEET */}
      {activeTab === 'class_sheet' && previewRole !== 'guardian' ? (
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          {!selectedExam || classSheetResults.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E2E7E1] text-xs font-semibold text-[#55665F]">
                    <th className="py-2.5 pr-3">{language === 'bn' ? 'রোল' : 'Roll'}</th>
                    <th className="py-2.5 pr-3">{language === 'bn' ? 'শিক্ষার্থীর নাম' : 'Student'}</th>
                    {classSheetSubjects.map((subj) => (
                      <th key={subj.id} className="py-2.5 pr-3 text-center">
                        {pickText(subj.name, language)}
                      </th>
                    ))}
                    <th className="py-2.5 pr-3 text-right">{language === 'bn' ? 'মোট' : 'Total'}</th>
                    <th className="py-2.5 pr-3 text-right">%</th>
                    <th className="py-2.5 pr-3 text-right">GPA</th>
                    <th className="py-2.5 pr-3">{language === 'bn' ? 'গ্রেড' : 'Grade'}</th>
                    <th className="py-2.5 text-right">{language === 'bn' ? 'মেধা' : 'Rank'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EE]">
                  {classSheetResults.map((res) => {
                    const st = students.find((s) => s.id === res.studentId);
                    return (
                      <tr key={res.id} className="hover:bg-[#FAFBF9]">
                        <td className="py-2.5 pr-3 font-medium">
                          {st ? formatNum(st.rollNumber, language) : '-'}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-[#16211D]">
                          <Link
                            href={`/results/${res.examId}/${res.studentId}`}
                            className="hover:text-[#0F6E52] hover:underline"
                          >
                            {st ? pickText(st.name, language) : '-'}
                          </Link>
                        </td>
                        {classSheetSubjects.map((subj) => {
                          const sc = res.scores.find(
                            (x) => x.subjectId === subj.id || x.subject.bn === subj.name.bn
                          );
                          return (
                            <td key={subj.id} className="py-2.5 pr-3 text-center tabular-nums">
                              {!sc
                                ? '—'
                                : sc.isAbsent
                                  ? language === 'bn'
                                    ? 'অনুঃ'
                                    : 'Abs'
                                  : formatNum(sc.obtained, language)}
                            </td>
                          );
                        })}
                        <td className="py-2.5 pr-3 text-right font-bold tabular-nums">
                          {formatNum(res.totalObtained, language)}
                        </td>
                        <td className="py-2.5 pr-3 text-right tabular-nums">
                          {formatNum(res.percentage, language)}%
                        </td>
                        <td className="py-2.5 pr-3 text-right font-bold tabular-nums text-[#0F6E52]">
                          {formatNum((res.gpa ?? 0).toFixed(2), language)}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold">{res.grade}</td>
                        <td className="py-2.5 text-right font-bold text-amber-800">
                          {res.meritPosition > 0
                            ? `#${formatNum(res.meritPosition, language)}`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
