'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  Archive,
  CalendarDays,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { EXAM_TYPE_LABELS, getExamSubjectConfigs } from '@/lib/exam-grading';
import { formatDateLocalized, formatNum, pickText, UI_LABELS } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ExamStatusBadge } from '@/components/ui/StatusBadge';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import type { Exam, ExamStatus, ExamSubjectConfig, ExamType } from '@/types/domain';

const EXAM_TYPES: ExamType[] = ['first_term', 'second_term', 'annual', 'monthly', 'special'];

function getDefaultSubjectsForBranch(branchId: string, teachers: { id: string }[]): ExamSubjectConfig[] {
  if (branchId === 'branch-hifz') {
    const hifzTeacher = teachers[0]?.id;
    return [
      { id: 's-1', name: { bn: 'সবক (Sabaq)', en: 'Sabaq' }, fullMarks: 100, passMarks: 40, assignedTeacherId: hifzTeacher, isHifzComponent: true },
      { id: 's-2', name: { bn: 'সাতসবক (Sabaqi)', en: 'Sabaqi' }, fullMarks: 100, passMarks: 40, assignedTeacherId: hifzTeacher, isHifzComponent: true },
      { id: 's-3', name: { bn: 'আমুখতা (Manzil)', en: 'Manzil' }, fullMarks: 100, passMarks: 40, assignedTeacherId: hifzTeacher, isHifzComponent: true },
      { id: 's-4', name: { bn: 'তাজবিদ ও মাখরাজ', en: 'Tajweed & Makhraj' }, fullMarks: 100, passMarks: 40, assignedTeacherId: hifzTeacher, isHifzComponent: true },
    ];
  }
  if (branchId === 'branch-noorani') {
    return [
      { id: 's-1', name: { bn: 'কুরআন ও তাজবিদ', en: 'Quran & Tajweed' }, fullMarks: 100, passMarks: 33, assignedTeacherId: teachers[1]?.id },
      { id: 's-2', name: { bn: 'দোয়া ও মাসআলা', en: 'Dua & Masael' }, fullMarks: 100, passMarks: 33, assignedTeacherId: teachers[2]?.id },
      { id: 's-3', name: { bn: 'বাংলা ও ইংরেজি', en: 'Bangla & English' }, fullMarks: 100, passMarks: 33, assignedTeacherId: teachers[1]?.id },
    ];
  }
  return [
    { id: 's-1', name: { bn: 'তাফসির ও হাদিস', en: 'Tafsir & Hadith' }, fullMarks: 100, passMarks: 33, assignedTeacherId: teachers[5]?.id },
    { id: 's-2', name: { bn: 'ফিকহ ও আরবি', en: 'Fiqh & Arabic' }, fullMarks: 100, passMarks: 33, assignedTeacherId: teachers[4]?.id },
    { id: 's-3', name: { bn: 'বাংলা, ইংরেজি ও গণিত', en: 'Bangla, English & Math' }, fullMarks: 100, passMarks: 33, assignedTeacherId: teachers[6]?.id },
  ];
}

export default function ExamsPage() {
  const {
    language,
    previewRole,
    previewTeacherId,
    settings,
    branches,
    classes,
    teachers,
    exams,
    addExam,
    updateExam,
    setExamStatus,
  } = useApp();

  const isAdmin = previewRole === 'super_admin';
  const activeTeacher = teachers.find((t) => t.id === previewTeacherId);

  const [branchFilter, setBranchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ExamStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);

  // Create / Edit Form state
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [examType, setExamType] = useState<ExamType>('first_term');
  const [academicYear, setAcademicYear] = useState(settings.academicYear);
  const [branchId, setBranchId] = useState(branches[0]?.id ?? '');
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('2026-12-20');
  const [endDate, setEndDate] = useState('2026-12-26');
  const [subjectConfigs, setSubjectConfigs] = useState<ExamSubjectConfig[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const visibleExams = useMemo(() => {
    return exams.filter((ex) => {
      if (previewRole === 'guardian' && ex.status !== 'published') return false;
      if (previewRole === 'teacher' && activeTeacher) {
        const teachesAnyClass = ex.classIds.some((cid) =>
          activeTeacher.assignedClassIds.includes(cid)
        );
        if (!teachesAnyClass) return false;
      }
      if (branchFilter !== 'all' && ex.branchId !== branchFilter) return false;
      if (statusFilter !== 'all' && ex.status !== statusFilter) return false;
      return true;
    });
  }, [activeTeacher, branchFilter, exams, previewRole, statusFilter]);

  const branchClasses = useMemo(
    () => classes.filter((c) => c.branchId === branchId),
    [branchId, classes]
  );

  const openCreateModal = () => {
    const defBranch = branches[0]?.id ?? 'branch-noorani';
    const defClasses = classes.filter((c) => c.branchId === defBranch).map((c) => c.id);
    setEditingExam(null);
    setFormError(null);
    setTitleBn('');
    setTitleEn('');
    setExamType('first_term');
    setAcademicYear(settings.academicYear);
    setBranchId(defBranch);
    setSelectedClassIds(defClasses);
    setStartDate('2026-12-20');
    setEndDate('2026-12-26');
    setSubjectConfigs(getDefaultSubjectsForBranch(defBranch, teachers));
    setModalOpen(true);
  };

  const openEditModal = (exam: Exam) => {
    setEditingExam(exam);
    setFormError(null);
    setTitleBn(exam.title.bn);
    setTitleEn(exam.title.en);
    setExamType(exam.examType ?? 'annual');
    setAcademicYear(exam.academicYear);
    setBranchId(exam.branchId);
    setSelectedClassIds(exam.classIds);
    setStartDate(exam.startDate);
    setEndDate(exam.endDate);
    setSubjectConfigs(getExamSubjectConfigs(exam));
    setModalOpen(true);
  };

  const handleBranchSwitch = (nextBranch: string) => {
    setBranchId(nextBranch);
    const nextCls = classes.filter((c) => c.branchId === nextBranch).map((c) => c.id);
    setSelectedClassIds(nextCls);
    if (!editingExam) {
      setSubjectConfigs(getDefaultSubjectsForBranch(nextBranch, teachers));
    }
  };

  const handleToggleClass = (cid: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(cid) ? prev.filter((x) => x !== cid) : [...prev, cid]
    );
  };

  const handleAddSubjectRow = () => {
    setSubjectConfigs((prev) => [
      ...prev,
      {
        id: `subj-${Date.now()}`,
        name: { bn: '', en: '' },
        fullMarks: 100,
        passMarks: branchId === 'branch-hifz' ? 40 : 33,
        assignedTeacherId: teachers[0]?.id,
      },
    ]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedSubjects = subjectConfigs.filter((s) => s.name.bn.trim());
    if (!titleBn.trim() || selectedClassIds.length === 0 || cleanedSubjects.length === 0) {
      setFormError(
        language === 'bn'
          ? 'পরীক্ষার শিরোনাম, অন্তত একটি শ্রেণি এবং অন্তত একটি বিষয় নির্ধারণ করা আবশ্যক।'
          : 'Exam title, at least one class, and at least one subject are required.'
      );
      return;
    }

    const typeLabel = EXAM_TYPE_LABELS[examType];
    const normalizedSubjects = cleanedSubjects.map((s) => {
      const fullMarks = Math.max(10, Number(s.fullMarks) || 100);
      // Pass marks can never exceed the full marks of the same subject.
      const passMarks = Math.min(Math.max(1, Number(s.passMarks) || 33), fullMarks);
      return {
        ...s,
        name: {
          bn: s.name.bn.trim(),
          en: s.name.en.trim() || s.name.bn.trim(),
        },
        fullMarks,
        passMarks,
      };
    });

    if (editingExam) {
      updateExam(editingExam.id, {
        title: { bn: titleBn.trim(), en: titleEn.trim() || titleBn.trim() },
        term: typeLabel,
        examType,
        academicYear: academicYear.trim() || settings.academicYear,
        branchId,
        classIds: selectedClassIds,
        startDate,
        endDate,
        totalMarksPerSubject: normalizedSubjects[0].fullMarks,
        passMarks: normalizedSubjects[0].passMarks,
        subjectConfigs: normalizedSubjects,
      });
    } else {
      addExam({
        titleBn: titleBn.trim(),
        titleEn: titleEn.trim() || titleBn.trim(),
        termBn: typeLabel.bn,
        termEn: typeLabel.en,
        examType,
        academicYear: academicYear.trim() || settings.academicYear,
        branchId,
        classIds: selectedClassIds,
        startDate,
        endDate,
        totalMarksPerSubject: normalizedSubjects[0].fullMarks,
        passMarks: normalizedSubjects[0].passMarks,
        subjectConfigs: normalizedSubjects,
      });
    }

    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={language === 'bn' ? 'পরীক্ষা ও বিষয় ব্যবস্থাপনা' : 'Examinations & Subjects'}
        subtitle={
          language === 'bn'
            ? 'পরীক্ষা তৈরি, সম্পাদনা, প্রকাশ/আর্কাইভ এবং বিষয়ভিত্তিক পূর্ণমান ও পাস নম্বর নির্ধারণ'
            : 'Create, edit, publish, or archive exams with per-subject full marks and pass marks'
        }
        actions={
          isAdmin ? (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F6E52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B5640]"
            >
              <Plus className="h-4 w-4" />
              <span>{language === 'bn' ? 'নতুন পরীক্ষা তৈরি' : 'Create Exam'}</span>
            </button>
          ) : null
        }
      />

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E7E1] bg-white p-4 sm:grid-cols-2">
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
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
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ExamStatus)}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          <option value="all">{pickText(UI_LABELS.allStatuses, language)}</option>
          <option value="upcoming">{language === 'bn' ? 'আসন্ন' : 'Upcoming'}</option>
          <option value="ongoing">{language === 'bn' ? 'চলমান' : 'Ongoing'}</option>
          <option value="published">{language === 'bn' ? 'ফলাফল প্রকাশিত' : 'Published'}</option>
          {previewRole !== 'guardian' ? (
            <option value="archived">{language === 'bn' ? 'সংরক্ষিত (Archived)' : 'Archived'}</option>
          ) : null}
        </select>
      </div>

      {visibleExams.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleExams.map((exam) => {
            const branch = branches.find((b) => b.id === exam.branchId);
            const examClasses = classes.filter((c) => exam.classIds.includes(c.id));
            const subjects = getExamSubjectConfigs(exam);

            return (
              <div
                key={exam.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E7E1] bg-white p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#0F6E52]">
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      {branch ? pickText(branch.name, language) : ''} • {formatNum(exam.academicYear, language)}
                    </span>
                    <ExamStatusBadge status={exam.status} />
                  </div>

                  <h2 className="mt-3 text-base font-bold text-[#16211D]">
                    {pickText(exam.title, language)}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#55665F]">
                    <span className="font-semibold text-[#0F6E52]">
                      {exam.examType
                        ? pickText(EXAM_TYPE_LABELS[exam.examType], language)
                        : pickText(exam.term, language)}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatDateLocalized(exam.startDate, language)} –{' '}
                      {formatDateLocalized(exam.endDate, language)}
                    </span>
                  </p>

                  <div className="mt-3">
                    <p className="text-xs font-semibold text-[#55665F]">
                      {language === 'bn' ? 'অন্তর্ভুক্ত শ্রেণি:' : 'Classes:'}{' '}
                      <span className="font-normal text-[#16211D]">
                        {examClasses.map((c) => pickText(c.name, language)).join(', ')}
                      </span>
                    </p>
                  </div>

                  <div className="mt-3 space-y-1.5 rounded-xl bg-[#FAFBF9] p-3 text-xs">
                    <p className="font-bold text-[#55665F]">
                      {language === 'bn' ? 'বিষয়সমূহ (পূর্ণমান / পাস):' : 'Subjects (Full / Pass):'}
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {subjects.map((subj) => (
                        <div
                          key={subj.id}
                          className="flex items-center justify-between rounded-lg border border-[#E2E7E1] bg-white px-2.5 py-1.5"
                        >
                          <span className="truncate font-medium text-[#16211D]">
                            {pickText(subj.name, language)}
                          </span>
                          <span className="shrink-0 font-bold text-[#0F6E52]">
                            {formatNum(subj.fullMarks, language)} / {formatNum(subj.passMarks, language)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2EE] pt-3 text-xs">
                  {isAdmin ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(exam)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-1 font-semibold text-[#16211D] hover:bg-slate-50"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[#0F6E52]" />
                        <span>{language === 'bn' ? 'সম্পাদনা' : 'Edit'}</span>
                      </button>
                      {exam.status !== 'published' ? (
                        <button
                          type="button"
                          onClick={() => setExamStatus(exam.id, 'published')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0F6E52] px-2.5 py-1 font-semibold text-white hover:bg-[#0B5640]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{language === 'bn' ? 'প্রকাশ করুন' : 'Publish'}</span>
                        </button>
                      ) : null}
                      {exam.status !== 'archived' ? (
                        <button
                          type="button"
                          onClick={() => setExamStatus(exam.id, 'archived')}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          <span>{language === 'bn' ? 'আর্কাইভ' : 'Archive'}</span>
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-[#55665F]">
                      {language === 'bn' ? 'অবস্থা:' : 'Status:'} {exam.status}
                    </span>
                  )}

                  <Link
                    href="/results"
                    className="shrink-0 font-semibold text-[#0F6E52] hover:underline"
                  >
                    {language === 'bn' ? 'ফলাফল ও মেধা তালিকা →' : 'Results & Merit →'}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Exam Modal (Admin) */}
      <ModalDrawer
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingExam
            ? language === 'bn'
              ? 'পরীক্ষা ও বিষয় সম্পাদনা'
              : 'Edit Exam & Subjects'
            : language === 'bn'
              ? 'নতুন পরীক্ষা তৈরি করুন'
              : 'Create Examination'
        }
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          {formError ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'পরীক্ষার নাম (বাংলা)' : 'Exam Title (Bengali)'} *
              </label>
              <input
                type="text"
                required
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
                placeholder={
                  language === 'bn'
                    ? 'যেমন: প্রথম সাময়িক পরীক্ষা ২০২৭ — নূরানী'
                    : 'e.g., First Term Exam 2027'
                }
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'পরীক্ষার নাম (ইংরেজি)' : 'Exam Title (English)'}
              </label>
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'পরীক্ষার ধরন' : 'Exam Type'} *
              </label>
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value as ExamType)}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {EXAM_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {pickText(EXAM_TYPE_LABELS[et], language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শিক্ষাবর্ষ' : 'Academic Year'} *
              </label>
              <input
                type="text"
                required
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'বিভাগ (Branch)' : 'Branch'} *
              </label>
              <select
                value={branchId}
                onChange={(e) => handleBranchSwitch(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {pickText(b.name, language)}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {language === 'bn' ? 'শুরুর তারিখ' : 'Start Date'}
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-[#D4DDD5] px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {language === 'bn' ? 'শেষ তারিখ' : 'End Date'}
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-lg border border-[#D4DDD5] px-2.5 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Class Selection */}
          <div className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3 text-xs">
            <p className="mb-2 font-bold text-[#16211D]">
              {language === 'bn' ? 'অন্তর্ভুক্ত শ্রেণিসমূহ নির্বাচন করুন *' : 'Select Classes *'}
            </p>
            <div className="flex flex-wrap gap-3">
              {branchClasses.map((c) => (
                <label key={c.id} className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={selectedClassIds.includes(c.id)}
                    onChange={() => handleToggleClass(c.id)}
                    className="accent-[#0F6E52]"
                  />
                  <span>{pickText(c.name, language)}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Subject & Marks Configuration */}
          <div className="space-y-2.5 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3 text-xs">
            <div className="flex items-center justify-between">
              <p className="font-bold text-[#16211D]">
                {language === 'bn'
                  ? 'বিষয়, পূর্ণমান, পাস নম্বর ও শিক্ষক নির্ধারণ'
                  : 'Subjects, Full Marks, Pass Marks & Assigned Teacher'}
              </p>
              <button
                type="button"
                onClick={handleAddSubjectRow}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-[#0F6E52] ring-1 ring-[#D4DDD5] hover:bg-emerald-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{language === 'bn' ? 'বিষয় যোগ' : 'Add Subject'}</span>
              </button>
            </div>

            {subjectConfigs.map((sc, idx) => (
              <div
                key={sc.id}
                className="grid grid-cols-1 gap-2 rounded-lg border border-[#E2E7E1] bg-white p-2.5 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={sc.name.bn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSubjectConfigs((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, name: { ...item.name, bn: val } } : item
                      )
                    );
                  }}
                  placeholder={language === 'bn' ? 'বিষয়ের নাম (বাংলা)' : 'Subject (BN)'}
                  className="rounded border border-[#D4DDD5] px-2 py-1.5 sm:col-span-4"
                />
                <input
                  type="number"
                  min={10}
                  value={sc.fullMarks}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 100;
                    setSubjectConfigs((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, fullMarks: val } : item))
                    );
                  }}
                  placeholder={language === 'bn' ? 'পূর্ণমান' : 'Full'}
                  className="rounded border border-[#D4DDD5] px-2 py-1.5 sm:col-span-2"
                />
                <input
                  type="number"
                  min={1}
                  value={sc.passMarks}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 33;
                    setSubjectConfigs((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, passMarks: val } : item))
                    );
                  }}
                  placeholder={language === 'bn' ? 'পাস' : 'Pass'}
                  className="rounded border border-[#D4DDD5] px-2 py-1.5 sm:col-span-2"
                />
                <select
                  value={sc.assignedTeacherId ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSubjectConfigs((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, assignedTeacherId: val || undefined } : item
                      )
                    );
                  }}
                  className="rounded border border-[#D4DDD5] bg-white px-2 py-1.5 sm:col-span-3"
                >
                  <option value="">{language === 'bn' ? 'শিক্ষক নির্বাচন' : 'Any Teacher'}</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {pickText(t.name, language)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={subjectConfigs.length <= 1}
                  onClick={() =>
                    setSubjectConfigs((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="flex items-center justify-center rounded border border-rose-200 bg-rose-50 px-2 py-1 text-rose-700 disabled:opacity-40 sm:col-span-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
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
