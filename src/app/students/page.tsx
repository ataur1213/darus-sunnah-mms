'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  Archive,
  Award,
  CalendarCheck,
  ExternalLink,
  Eye,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  UserPlus,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import { formatDateLocalized, formatNum, pickText, UI_LABELS } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import { AttendanceBadge, RecordStatusBadge } from '@/components/ui/StatusBadge';
import type { Student } from '@/types/domain';

const PAGE_SIZE = 8;

export default function StudentsPage() {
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
    studentAttendance,
    examResults,
    exams,
    admitStudent,
    toggleArchiveStudent,
  } = useApp();

  const canAdmit = ROLE_DEFINITIONS[previewRole].capabilities.canAdmitStudents;
  const canArchive = ROLE_DEFINITIONS[previewRole].capabilities.canArchiveStudents;

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [admitOpen, setAdmitOpen] = useState(false);

  // Admit Student Form State
  const [formBranchId, setFormBranchId] = useState(branches[0]?.id ?? '');
  const [formClassId, setFormClassId] = useState(classes[0]?.id ?? '');
  const [formNameBn, setFormNameBn] = useState('');
  const [formNameEn, setFormNameEn] = useState('');
  const [formFatherBn, setFormFatherBn] = useState('');
  const [formMotherBn, setFormMotherBn] = useState('');
  const [formGuardianId, setFormGuardianId] = useState(guardians[0]?.id ?? '');
  const [formContact, setFormContact] = useState('');
  const [formAddressBn, setFormAddressBn] = useState('');
  const [formDob, setFormDob] = useState('2018-01-01');
  const [formResidential, setFormResidential] = useState(false);
  const [formOrphan, setFormOrphan] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const scopedStudents = useMemo(() => {
    if (previewRole === 'teacher') {
      const t = teachers.find((x) => x.id === previewTeacherId);
      if (t) {
        return students.filter((s) => t.assignedClassIds.includes(s.classId));
      }
    }
    if (previewRole === 'guardian') {
      const g = guardians.find((x) => x.id === previewGuardianId);
      if (g) {
        return students.filter((s) => g.linkedStudentIds.includes(s.id));
      }
    }
    return students;
  }, [guardians, previewGuardianId, previewRole, previewTeacherId, students, teachers]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedStudents.filter((s) => {
      if (branchFilter !== 'all' && s.branchId !== branchFilter) return false;
      if (classFilter !== 'all' && s.classId !== classFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.bn.toLowerCase().includes(q) ||
        s.name.en.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.guardianContact.toLowerCase().includes(q)
      );
    });
  }, [branchFilter, classFilter, scopedStudents, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedStudents = filteredStudents.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const availableClassesForFilter = useMemo(
    () =>
      branchFilter === 'all'
        ? classes
        : classes.filter((c) => c.branchId === branchFilter),
    [branchFilter, classes]
  );

  const formBranchClasses = useMemo(
    () => classes.filter((c) => c.branchId === formBranchId),
    [classes, formBranchId]
  );

  const handleAdmitSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!formNameBn.trim() || !formFatherBn.trim() || !formContact.trim() || !formAddressBn.trim()) {
      setFormError(
        language === 'bn'
          ? 'অনুগ্রহ করে শিক্ষার্থীর নাম, পিতার নাম, যোগাযোগ নম্বর ও ঠিকানা পূরণ করুন।'
          : 'Please complete student name, father name, contact number, and address.'
      );
      return;
    }
    const targetClassId = formBranchClasses.some((c) => c.id === formClassId)
      ? formClassId
      : formBranchClasses[0]?.id ?? '';
    admitStudent({
      nameBn: formNameBn,
      nameEn: formNameEn || formNameBn,
      branchId: formBranchId,
      classId: targetClassId,
      fatherNameBn: formFatherBn,
      fatherNameEn: formFatherBn,
      motherNameBn: formMotherBn || (language === 'bn' ? 'তথ্য সংরক্ষিত' : 'On Record'),
      motherNameEn: formMotherBn || 'On Record',
      guardianId: formGuardianId,
      guardianContact: formContact,
      addressBn: formAddressBn,
      addressEn: formAddressBn,
      dateOfBirth: formDob,
      isResidential: formResidential,
      isOrphanSupported: formOrphan,
    });
    setFormNameBn('');
    setFormNameEn('');
    setFormFatherBn('');
    setFormMotherBn('');
    setFormContact('');
    setFormAddressBn('');
    setFormError(null);
    setAdmitOpen(false);
  };

  // Profile modal derived data
  const profileStudent = selectedStudent
    ? students.find((s) => s.id === selectedStudent.id) ?? selectedStudent
    : null;
  const profileBranch = profileStudent
    ? branches.find((b) => b.id === profileStudent.branchId)
    : undefined;
  const profileClass = profileStudent
    ? classes.find((c) => c.id === profileStudent.classId)
    : undefined;
  const profileGuardian = profileStudent
    ? guardians.find((g) => g.id === profileStudent.guardianId)
    : undefined;
  const profileAttendance = profileStudent
    ? studentAttendance.filter((a) => a.studentId === profileStudent.id)
    : [];
  const publishedExamIds = new Set(
    exams.filter((e) => e.status === 'published').map((e) => e.id)
  );
  const profileResults = profileStudent
    ? examResults.filter(
        (r) =>
          r.studentId === profileStudent.id &&
          (previewRole !== 'guardian' ||
            (publishedExamIds.has(r.examId) && r.submissionStatus !== 'draft'))
      )
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title={language === 'bn' ? 'শিক্ষার্থী ব্যবস্থাপনা' : 'Student Management'}
        subtitle={
          previewRole === 'super_admin'
            ? language === 'bn'
              ? 'সকল বিভাগের সক্রিয় ও সংরক্ষিত (আর্কাইভ) শিক্ষার্থীদের তালিকা, প্রোফাইল ও ভর্তি'
              : 'All active and archived students across branches with full profile history'
            : ROLE_DEFINITIONS[previewRole].capabilities.scopeNote[language]
        }
        actions={
          canAdmit ? (
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setAdmitOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F6E52] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B5640]"
            >
              <UserPlus className="h-4 w-4" />
              <span>{language === 'bn' ? 'নতুন শিক্ষার্থী ভর্তি' : 'Admit Student'}</span>
            </button>
          ) : (
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
              {language === 'bn'
                ? 'শুধুমাত্র সুপার এডমিন নতুন শিক্ষার্থী ভর্তি করতে পারবেন'
                : 'Only Super Admin can admit students'}
            </span>
          )
        }
      />

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E7E1] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={pickText(UI_LABELS.searchPlaceholder, language)}
            className="w-full rounded-lg border border-[#D4DDD5] py-2 pr-3 pl-9 text-sm focus:border-[#0F6E52] focus:outline-none"
          />
        </div>

        <select
          value={branchFilter}
          onChange={(e) => {
            setBranchFilter(e.target.value);
            setClassFilter('all');
            setPage(1);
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
          onChange={(e) => {
            setClassFilter(e.target.value);
            setPage(1);
          }}
          aria-label={pickText(UI_LABELS.allClasses, language)}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          <option value="all">{pickText(UI_LABELS.allClasses, language)}</option>
          {availableClassesForFilter.map((c) => (
            <option key={c.id} value={c.id}>
              {pickText(c.name, language)}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'all' | 'active' | 'inactive');
            setPage(1);
          }}
          aria-label={pickText(UI_LABELS.allStatuses, language)}
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          <option value="all">{pickText(UI_LABELS.allStatuses, language)}</option>
          <option value="active">{language === 'bn' ? 'সক্রিয়' : 'Active'}</option>
          <option value="inactive">{language === 'bn' ? 'সংরক্ষিত (আর্কাইভ)' : 'Archived / Inactive'}</option>
        </select>
      </div>

      {/* Students Table */}
      {pagedStudents.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-4 sm:p-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E7E1] text-xs font-semibold text-[#55665F]">
                  <th className="py-2.5 pr-4">{language === 'bn' ? 'শিক্ষার্থী' : 'Student'}</th>
                  <th className="py-2.5 pr-4">{language === 'bn' ? 'বিভাগ ও শ্রেণি' : 'Branch & Class'}</th>
                  <th className="py-2.5 pr-4">{language === 'bn' ? 'অভিভাবকের নম্বর' : 'Guardian Phone'}</th>
                  <th className="py-2.5 pr-4">{language === 'bn' ? 'ভর্তির তারিখ' : 'Admission Date'}</th>
                  <th className="py-2.5 pr-4">{language === 'bn' ? 'অবস্থা' : 'Status'}</th>
                  <th className="py-2.5 text-right">{language === 'bn' ? 'কার্যক্রম' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EE]">
                {pagedStudents.map((student) => {
                  const branch = branches.find((b) => b.id === student.branchId);
                  const cls = classes.find((c) => c.id === student.classId);
                  return (
                    <tr key={student.id} className="hover:bg-[#FAFBF9]">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          {student.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={student.photoUrl}
                              alt={pickText(student.name, language)}
                              className="h-9 w-9 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <div
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                              style={{ backgroundColor: student.avatarColor }}
                            >
                              {student.avatarInitials}
                            </div>
                          )}
                          <div>
                            <Link
                              href={`/students/${student.id}`}
                              className="font-semibold text-[#16211D] hover:text-[#0F6E52] hover:underline"
                            >
                              {pickText(student.name, language)}
                            </Link>
                            <p className="text-xs text-[#55665F]">
                              {student.studentCode ?? student.id.toUpperCase()} • {student.admissionNo} •{' '}
                              {language === 'bn' ? 'রোল' : 'Roll'} {formatNum(student.rollNumber, language)}
                              {student.isOrphanSupported ? (
                                <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                                  {language === 'bn' ? 'এতিম তহবিল' : 'Orphan Care'}
                                </span>
                              ) : null}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[#16211D]">
                          {cls ? pickText(cls.name, language) : '-'}
                        </p>
                        <p className="text-xs text-[#55665F]">
                          {branch ? pickText(branch.name, language) : '-'}
                        </p>
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-[#22332D]">
                        {student.guardianContact}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#55665F]">
                        {formatDateLocalized(student.admissionDate, language)}
                      </td>
                      <td className="py-3 pr-4">
                        <RecordStatusBadge status={student.status} />
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/students/${student.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#0F6E52]/30 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-semibold text-[#0F6E52] hover:bg-emerald-100"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>{language === 'bn' ? 'পূর্ণ প্রোফাইল' : 'Full Profile'}</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setSelectedStudent(student)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#16211D] hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#0F6E52]" />
                            <span>{language === 'bn' ? 'সংক্ষিপ্ত' : 'Quick'}</span>
                          </button>
                          {canArchive ? (
                            <button
                              type="button"
                              onClick={() => toggleArchiveStudent(student.id)}
                              title={
                                student.status === 'active'
                                  ? language === 'bn'
                                    ? 'ইতিহাস সংরক্ষণসহ নিষ্ক্রিয় করুন'
                                    : 'Archive student (preserve history)'
                                  : language === 'bn'
                                    ? 'পুনরায় সক্রিয় করুন'
                                    : 'Restore student'
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              {student.status === 'active' ? (
                                <>
                                  <Archive className="h-3.5 w-3.5" />
                                  <span>{language === 'bn' ? 'আর্কাইভ' : 'Archive'}</span>
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>{language === 'bn' ? 'সক্রিয়' : 'Restore'}</span>
                                </>
                              )}
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <PaginationBar
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredStudents.length}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Full Student Profile Modal */}
      <ModalDrawer
        open={Boolean(profileStudent)}
        onClose={() => setSelectedStudent(null)}
        title={
          profileStudent
            ? pickText(profileStudent.name, language)
            : ''
        }
        subtitle={
          profileStudent
            ? `${profileStudent.admissionNo} • ${profileBranch ? pickText(profileBranch.name, language) : ''} • ${profileClass ? pickText(profileClass.name, language) : ''}`
            : undefined
        }
      >
        {profileStudent ? (
          <div className="space-y-5">
            {/* Header Info */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white"
                  style={{ backgroundColor: profileStudent.avatarColor }}
                >
                  {profileStudent.avatarInitials}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#16211D]">
                    {pickText(profileStudent.name, language)}
                  </h3>
                  <p className="text-xs text-[#55665F]">
                    {language === 'bn' ? 'রোল' : 'Roll'}: {formatNum(profileStudent.rollNumber, language)} •{' '}
                    {profileStudent.isResidential
                      ? language === 'bn'
                        ? 'আবাসিক'
                        : 'Residential'
                      : language === 'bn'
                        ? 'অনাবাসিক'
                        : 'Day Scholar'}
                  </p>
                </div>
              </div>
              <RecordStatusBadge status={profileStudent.status} />
            </div>

            {profileStudent.status === 'inactive' && profileStudent.archivedReason ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                <p className="font-semibold">
                  {language === 'bn' ? 'আর্কাইভ তথ্য (ইতিহাস সংরক্ষিত):' : 'Archive Record (History Preserved):'}
                </p>
                <p className="mt-0.5">{pickText(profileStudent.archivedReason, language)}</p>
              </div>
            ) : null}

            {/* Personal, Parent, Guardian & Admission Info */}
            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E7E1] p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'পিতার নাম' : "Father's Name"}</dt>
                <dd className="font-medium text-[#16211D]">{pickText(profileStudent.fatherName, language)}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'মাতার নাম' : "Mother's Name"}</dt>
                <dd className="font-medium text-[#16211D]">{pickText(profileStudent.motherName, language)}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'অভিভাবক' : 'Guardian'}</dt>
                <dd className="font-medium text-[#16211D]">
                  {profileGuardian ? pickText(profileGuardian.name, language) : '-'}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                  <Phone className="h-3 w-3" />
                  <span>{language === 'bn' ? 'অভিভাবকের মোবাইল' : 'Guardian Contact'}</span>
                </dt>
                <dd className="font-semibold text-[#0F6E52]">{profileStudent.guardianContact}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'ভর্তির তারিখ' : 'Admission Date'}</dt>
                <dd className="font-medium text-[#16211D]">
                  {formatDateLocalized(profileStudent.admissionDate, language)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'জন্ম তারিখ' : 'Date of Birth'}</dt>
                <dd className="font-medium text-[#16211D]">
                  {formatDateLocalized(profileStudent.dateOfBirth, language)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                  <MapPin className="h-3 w-3" />
                  <span>{language === 'bn' ? 'ঠিকানা' : 'Address'}</span>
                </dt>
                <dd className="font-medium text-[#16211D]">{pickText(profileStudent.address, language)}</dd>
              </div>
            </dl>

            {/* Attendance History */}
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#16211D]">
                <CalendarCheck className="h-4 w-4 text-[#0F6E52]" />
                <span>{language === 'bn' ? 'হাজিরার ইতিহাস' : 'Attendance History'}</span>
              </h4>
              {profileAttendance.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-3 text-xs text-[#55665F]">
                  {language === 'bn' ? 'সাম্প্রতিক হাজিরার তথ্য নেই।' : 'No recent attendance records.'}
                </p>
              ) : (
                <div className="divide-y divide-[#EEF2EE] rounded-xl border border-[#E2E7E1]">
                  {profileAttendance.slice(0, 5).map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between px-3.5 py-2 text-xs">
                      <span className="font-medium text-[#22332D]">
                        {formatDateLocalized(entry.date, language)}
                      </span>
                      <AttendanceBadge status={entry.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Examination Results */}
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#16211D]">
                <Award className="h-4 w-4 text-[#0F6E52]" />
                <span>{language === 'bn' ? 'পরীক্ষার ফলাফল' : 'Examination Results'}</span>
              </h4>
              {profileResults.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-3 text-xs text-[#55665F]">
                  {language === 'bn'
                    ? 'এই শিক্ষার্থীর প্রকাশিত পরীক্ষার ফলাফল এখনো যুক্ত হয়নি।'
                    : 'No published examination results for this student yet.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {profileResults.map((res) => {
                    const ex = exams.find((e) => e.id === res.examId);
                    return (
                      <div key={res.id} className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#16211D]">
                          <span>{ex ? pickText(ex.title, language) : ''}</span>
                          <span className="text-[#0F6E52]">
                            {res.grade} •{' '}
                            {res.meritPosition > 0
                              ? `#${formatNum(res.meritPosition, language)}`
                              : '—'}
                          </span>
                        </div>
                        <p className="mt-1 text-[#55665F]">
                          {language === 'bn' ? 'প্রাপ্ত নম্বর:' : 'Marks:'}{' '}
                          {formatNum(res.totalObtained, language)} / {formatNum(res.totalPossible, language)} (
                          {formatNum(res.percentage, language)}%)
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </ModalDrawer>

      {/* Admit Student Modal (Admin only) */}
      <ModalDrawer
        open={admitOpen}
        onClose={() => setAdmitOpen(false)}
        title={language === 'bn' ? 'নতুন শিক্ষার্থী ভর্তি ফরম' : 'New Student Admission Form'}
        subtitle={
          language === 'bn'
            ? 'অস্থায়ী সেশন প্রিভিউ — কোনো ডাটাবেসে সেভ হবে না'
            : 'Temporary client-side preview — not saved to a database'
        }
      >
        <form onSubmit={handleAdmitSubmit} className="space-y-3.5 text-sm">
          {formError ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শিক্ষার্থীর নাম (বাংলা)' : 'Student Name (Bengali)'} *
              </label>
              <input
                type="text"
                required
                value={formNameBn}
                onChange={(e) => setFormNameBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'নাম (ইংরেজি)' : 'Student Name (English)'}
              </label>
              <input
                type="text"
                value={formNameEn}
                onChange={(e) => setFormNameEn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'বিভাগ' : 'Branch'} *
              </label>
              <select
                value={formBranchId}
                onChange={(e) => {
                  const nextBr = e.target.value;
                  setFormBranchId(nextBr);
                  const firstCls = classes.find((c) => c.branchId === nextBr);
                  if (firstCls) setFormClassId(firstCls.id);
                }}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {pickText(b.name, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শ্রেণি' : 'Class'} *
              </label>
              <select
                value={formClassId}
                onChange={(e) => setFormClassId(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {formBranchClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pickText(c.name, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'পিতার নাম' : "Father's Name"} *
              </label>
              <input
                type="text"
                required
                value={formFatherBn}
                onChange={(e) => setFormFatherBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'মাতার নাম' : "Mother's Name"}
              </label>
              <input
                type="text"
                value={formMotherBn}
                onChange={(e) => setFormMotherBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'অভিভাবক নির্বাচন' : 'Link Guardian'}
              </label>
              <select
                value={formGuardianId}
                onChange={(e) => setFormGuardianId(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {guardians.map((g) => (
                  <option key={g.id} value={g.id}>
                    {pickText(g.name, language)} ({g.phone})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'অভিভাবকের মোবাইল' : 'Guardian Contact'} *
              </label>
              <input
                type="tel"
                required
                value={formContact}
                onChange={(e) => setFormContact(e.target.value)}
                placeholder="017XX-XXXXXX"
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'জন্ম তারিখ' : 'Date of Birth'}
              </label>
              <input
                type="date"
                value={formDob}
                onChange={(e) => setFormDob(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'ঠিকানা' : 'Address'} *
              </label>
              <input
                type="text"
                required
                value={formAddressBn}
                onChange={(e) => setFormAddressBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={formResidential}
                onChange={(e) => setFormResidential(e.target.checked)}
                className="h-4 w-4 accent-[#0F6E52]"
              />
              <span>{language === 'bn' ? 'আবাসিক শিক্ষার্থী' : 'Residential Student'}</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={formOrphan}
                onChange={(e) => setFormOrphan(e.target.checked)}
                className="h-4 w-4 accent-[#0F6E52]"
              />
              <span>{language === 'bn' ? 'এতিমখানা সহায়তাভুক্ত' : 'Orphan Support Program'}</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAdmitOpen(false)}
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
