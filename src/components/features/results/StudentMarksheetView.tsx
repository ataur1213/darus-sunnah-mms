'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Award, BookOpen, Printer, ShieldAlert } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { EXAM_TYPE_LABELS } from '@/lib/exam-grading';
import { formatNum, pickText } from '@/lib/i18n';

export function StudentMarksheetView() {
  const params = useParams<{ examId: string; studentId: string }>();
  const examId = params?.examId ?? '';
  const studentId = params?.studentId ?? '';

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
    guardians,
    branches,
    classes,
  } = useApp();

  const exam = exams.find((e) => e.id === examId);
  const student = students.find((s) => s.id === studentId);
  const result = examResults.find(
    (r) => r.examId === examId && r.studentId === studentId
  );

  const isAdmin = previewRole === 'super_admin';
  const activeTeacher = teachers.find((t) => t.id === previewTeacherId);
  const activeGuardian = guardians.find((g) => g.id === previewGuardianId);

  if (!exam || !student || !result) {
    return (
      <div className="space-y-4">
        <Link
          href="/results"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6E52] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{language === 'bn' ? 'ফলাফলে ফিরুন' : 'Back to Results'}</span>
        </Link>
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-8 text-center">
          <p className="text-base font-bold text-[#16211D]">
            {language === 'bn' ? 'মার্কশিট পাওয়া যায়নি' : 'Marksheet record not found'}
          </p>
        </div>
      </div>
    );
  }

  // Enforce Role & Publish Access Control
  const guardianAllowed =
    previewRole === 'guardian' &&
    Boolean(activeGuardian?.linkedStudentIds.includes(student.id)) &&
    exam.status === 'published' &&
    result.submissionStatus !== 'draft';
  const teacherAllowed =
    previewRole === 'teacher' &&
    Boolean(activeTeacher?.assignedClassIds.includes(student.classId));

  if (!isAdmin && !guardianAllowed && !teacherAllowed) {
    return (
      <div className="space-y-4">
        <Link
          href="/results"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6E52] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{language === 'bn' ? 'ফলাফলে ফিরুন' : 'Back to Results'}</span>
        </Link>
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
          <div>
            <p className="font-bold">
              {language === 'bn' ? 'ফলাফল দেখার অনুমতি নেই' : 'Access Restricted'}
            </p>
            <p className="mt-1 text-xs">
              {previewRole === 'guardian' &&
              (exam.status !== 'published' || result.submissionStatus === 'draft')
                ? language === 'bn'
                  ? 'এই পরীক্ষার ফলাফল এখনো আনুষ্ঠানিকভাবে প্রকাশিত হয়নি। প্রকাশিত হওয়ার পর অভিভাবক দেখতে পারবেন।'
                  : 'This examination result has not been published yet. Guardians can only view published results.'
                : language === 'bn'
                  ? 'আপনি শুধুমাত্র অনুমোদিত শ্রেণি বা সংযুক্ত সন্তানের ফলাফল দেখতে পারবেন।'
                  : 'You can only view marksheets within your authorized class or linked children.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const branch = branches.find((b) => b.id === student.branchId);
  const cls = classes.find((c) => c.id === student.classId);
  const isPassed = result.isPassed ?? !result.grade.startsWith('F');

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/results"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6E52] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{language === 'bn' ? 'ফলাফল ও মেধা তালিকায় ফিরুন' : 'Back to Results'}</span>
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F6E52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5640]"
        >
          <Printer className="h-4 w-4" />
          <span>{language === 'bn' ? 'মার্কশিট প্রিন্ট / PDF সংরক্ষণ' : 'Print / Save Marksheet PDF'}</span>
        </button>
      </div>

      {/* Printable Marksheet Document */}
      <article className="mx-auto max-w-4xl rounded-2xl border-2 border-[#0F6E52]/30 bg-white p-6 shadow-xs sm:p-8">
        {/* Institution Header */}
        <header className="flex flex-col items-center border-b-2 border-[#0F6E52] pb-5 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F6E52] text-[#FDE68A]">
            <BookOpen className="h-7 w-7" />
          </div>
          <h1 className="mt-3 text-xl font-bold text-[#16211D] sm:text-2xl">
            {pickText(settings.name, language)}
          </h1>
          <p className="mt-0.5 text-xs text-[#55665F]">
            {pickText(settings.address, language)} • {settings.phone}
          </p>
          <div className="mt-3 rounded-full bg-emerald-50 px-4 py-1 text-xs font-bold text-[#0F6E52]">
            {language === 'bn' ? 'একাডেমিক ফলাফল ও মার্কশিট' : 'OFFICIAL ACADEMIC MARKSHEET'}
          </div>
          <p className="mt-2 text-sm font-bold text-[#16211D]">{pickText(exam.title, language)}</p>
          <p className="text-xs text-[#55665F]">
            {exam.examType ? pickText(EXAM_TYPE_LABELS[exam.examType], language) : pickText(exam.term, language)} •{' '}
            {language === 'bn' ? 'শিক্ষাবর্ষ:' : 'Academic Year:'} {formatNum(exam.academicYear, language)}
          </p>
        </header>

        {/* Student Bio Box */}
        <section className="mt-5 flex flex-col gap-4 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-4 sm:flex-row sm:items-center">
          {student.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={student.photoUrl}
              alt={pickText(student.name, language)}
              className="h-20 w-20 shrink-0 rounded-xl border border-[#D4DDD5] object-cover"
            />
          ) : (
            <div
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl text-xl font-bold text-white"
              style={{ backgroundColor: student.avatarColor }}
            >
              {student.avatarInitials}
            </div>
          )}

          <dl className="grid flex-1 grid-cols-1 gap-2.5 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-[#55665F]">{language === 'bn' ? 'শিক্ষার্থীর নাম' : 'Student Name'}</dt>
              <dd className="text-sm font-bold text-[#16211D]">{pickText(student.name, language)}</dd>
            </div>
            <div>
              <dt className="text-[#55665F]">Student ID / {language === 'bn' ? 'ভর্তি নং' : 'Admission No'}</dt>
              <dd className="font-semibold text-[#16211D]">
                {student.studentCode ?? student.id.toUpperCase()} ({student.admissionNo})
              </dd>
            </div>
            <div>
              <dt className="text-[#55665F]">{language === 'bn' ? 'রোল নম্বর' : 'Roll Number'}</dt>
              <dd className="font-bold text-[#16211D]">{formatNum(student.rollNumber, language)}</dd>
            </div>
            <div>
              <dt className="text-[#55665F]">{language === 'bn' ? 'শাখা / বিভাগ' : 'Branch'}</dt>
              <dd className="font-semibold text-[#16211D]">{branch ? pickText(branch.name, language) : '-'}</dd>
            </div>
            <div>
              <dt className="text-[#55665F]">{language === 'bn' ? 'শ্রেণি' : 'Class'}</dt>
              <dd className="font-semibold text-[#0F6E52]">{cls ? pickText(cls.name, language) : '-'}</dd>
            </div>
            <div>
              <dt className="text-[#55665F]">{language === 'bn' ? 'পিতার নাম' : "Father's Name"}</dt>
              <dd className="font-medium text-[#16211D]">{pickText(student.fatherName, language)}</dd>
            </div>
          </dl>
        </section>

        {/* Subject-wise Marks Table */}
        <section className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b-2 border-[#0F6E52]/30 bg-[#F7F8F6] text-[#16211D]">
                <th className="px-3 py-2.5">{language === 'bn' ? 'বিষয় / মূল্যায়ন অংশ' : 'Subject / Component'}</th>
                <th className="px-3 py-2.5 text-right">{language === 'bn' ? 'পূর্ণমান' : 'Full Marks'}</th>
                <th className="px-3 py-2.5 text-right">{language === 'bn' ? 'পাস নম্বর' : 'Pass Marks'}</th>
                <th className="px-3 py-2.5 text-right">{language === 'bn' ? 'প্রাপ্ত নম্বর' : 'Obtained'}</th>
                <th className="px-3 py-2.5 text-center">{language === 'bn' ? 'গ্রেড' : 'Grade'}</th>
                <th className="px-3 py-2.5 text-right">GP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E7E1]">
              {result.scores.map((sc, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-2.5 font-medium text-[#16211D]">
                    {pickText(sc.subject, language)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {formatNum(sc.total, language)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-[#55665F]">
                    {formatNum(sc.passMarks ?? exam.passMarks, language)}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-bold tabular-nums ${
                      sc.isAbsent ? 'text-rose-700' : 'text-[#16211D]'
                    }`}
                  >
                    {sc.isAbsent
                      ? language === 'bn'
                        ? 'অনুপস্থিত'
                        : 'Absent'
                      : formatNum(sc.obtained, language)}
                  </td>
                  <td className="px-3 py-2.5 text-center font-semibold">{sc.grade ?? '—'}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {formatNum((sc.gradePoint ?? 0).toFixed(2), language)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Summary Cards */}
        <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3 text-center">
            <p className="text-[11px] text-[#55665F]">{language === 'bn' ? 'মোট নম্বর' : 'Total Marks'}</p>
            <p className="mt-1 text-base font-bold text-[#16211D]">
              {formatNum(result.totalObtained, language)} / {formatNum(result.totalPossible, language)}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3 text-center">
            <p className="text-[11px] text-[#55665F]">{language === 'bn' ? 'শতকরা হার' : 'Percentage'}</p>
            <p className="mt-1 text-base font-bold text-[#16211D]">
              {formatNum(result.percentage, language)}%
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-center">
            <p className="text-[11px] text-[#0F6E52]">GPA / {language === 'bn' ? 'গ্রেড' : 'Grade'}</p>
            <p className="mt-1 text-base font-bold text-[#0F6E52]">
              {formatNum((result.gpa ?? 0).toFixed(2), language)} • {result.grade}
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3 text-center">
            <p className="text-[11px] text-[#55665F]">{language === 'bn' ? 'শ্রেণি মেধা স্থান' : 'Class Position'}</p>
            <p className="mt-1 text-base font-bold text-amber-800">
              {result.meritPosition > 0 ? `#${formatNum(result.meritPosition, language)}` : '—'}
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3 text-center sm:col-span-1">
            <p className="text-[11px] text-[#55665F]">{language === 'bn' ? 'চূড়ান্ত ফলাফল' : 'Final Result'}</p>
            <p
              className={`mt-1 inline-flex items-center gap-1 text-sm font-bold ${
                isPassed ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              <Award className="h-4 w-4" />
              <span>
                {isPassed
                  ? language === 'bn'
                    ? 'উত্তীর্ণ (Pass)'
                    : 'Passed'
                  : language === 'bn'
                    ? 'অকৃতকার্য'
                    : 'Failed / Incomplete'}
              </span>
            </p>
          </div>
        </section>

        <p className="mt-4 rounded-lg bg-[#FAFBF9] px-3.5 py-2 text-xs text-[#55665F]">
          <strong className="text-[#16211D]">{language === 'bn' ? 'মন্তব্য:' : 'Remarks:'}</strong>{' '}
          {pickText(result.remarks, language)}
        </p>

        {/* Signature Footer */}
        <footer className="mt-10 grid grid-cols-2 gap-8 pt-6 text-center text-xs text-[#55665F]">
          <div className="border-t border-[#CBD5CE] pt-2">
            {language === 'bn' ? 'শ্রেণি শিক্ষকের স্বাক্ষর' : 'Class Teacher Signature'}
          </div>
          <div className="border-t border-[#CBD5CE] pt-2">
            {language === 'bn' ? 'মুহতামিম / সুপার এডমিন স্বাক্ষর' : 'Principal / Super Admin Signature'}
          </div>
        </footer>
      </article>
    </div>
  );
}
