'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpenCheck,
  CalendarCheck,
  GraduationCap,
  MapPin,
  Megaphone,
  MessageSquare,
  Phone,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatDateLocalized, formatNum, pickText } from '@/lib/i18n';
import {
  COMPLETION_STATUS_LABELS,
  EMPTY_TASKS,
  getCompletionStatus,
  HOMEWORK_TASK_LABELS,
  HOMEWORK_TASK_ORDER,
} from '@/lib/homework';
import { getVisibleNotices } from '@/lib/notice';
import { NoticeTicker } from '@/components/features/notices/NoticeTicker';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { AttendanceBadge, PriorityBadge, RecordStatusBadge } from '@/components/ui/StatusBadge';
import { getRecordPaidPoisha } from '@/lib/finance';

export function GuardianDashboardView() {
  const {
    language,
    guardians,
    students,
    branches,
    classes,
    studentAttendance,
    dailyReports,
    homeworkCompletions,
    examResults,
    exams,
    notices,
    previewRole,
    previewGuardianId,
    setPreviewGuardianId,
    toggleHomeworkTask,
    saveParentHomeworkComment,
    finance,
  } = useApp();

  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentSavedId, setCommentSavedId] = useState<string | null>(null);

  const currentGuardian = guardians.find((g) => g.id === previewGuardianId) ?? guardians[0] ?? null;
  const linkedChildren = currentGuardian ? students.filter((s) =>
    currentGuardian.linkedStudentIds.includes(s.id)
  ) : [];

  const [selectedChildId, setSelectedChildId] = useState<string>(
    linkedChildren[0]?.id ?? ''
  );

  const activeChild =
    linkedChildren.find((c) => c.id === selectedChildId) ?? linkedChildren[0];

  const childBranch = activeChild
    ? branches.find((b) => b.id === activeChild.branchId)
    : undefined;
  const childClass = activeChild
    ? classes.find((c) => c.id === activeChild.classId)
    : undefined;

  const childAttendance = activeChild
    ? studentAttendance.filter((a) => a.studentId === activeChild.id)
    : [];
  const presentDays = childAttendance.filter(
    (a) => a.status === 'present' || a.status === 'late'
  ).length;
  const attendancePct = childAttendance.length
    ? Math.round((presentDays / childAttendance.length) * 100)
    : 0;

  const publishedExamIds = new Set(
    exams.filter((e) => e.status === 'published').map((e) => e.id)
  );
  const childResults = examResults.filter(
    (r) =>
      linkedChildren.some((c) => c.id === r.studentId) &&
      publishedExamIds.has(r.examId) &&
      r.submissionStatus !== 'draft'
  );

  const guardianNotices = getVisibleNotices(notices, {
    role: previewRole,
    linkedStudents: linkedChildren,
  });

  const activeChildReports = activeChild
    ? dailyReports.filter((r) => r.classId === activeChild.classId)
    : [];
  const childFeeRecords = finance.feeRecords.filter((record) => linkedChildren.some((child) => child.id === record.studentId));
  const childFeeDue = childFeeRecords.reduce((sum, record) => sum + Math.max(record.totalPoisha - getRecordPaidPoisha(record.id, finance.feePayments), 0), 0);

  if (previewRole !== 'guardian') {
    return (
      <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
        {language === 'bn' ? 'এই ড্যাশবোর্ডটি শুধু অনুমোদিত অভিভাবক account-এর জন্য। অভিভাবক account দিয়ে লগইন করুন।' : 'This dashboard is for an approved guardian account. Sign in with a guardian account to continue.'}
      </div>
    );
  }
  if (!currentGuardian) {
    return (
      <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
        {language === 'bn' ? 'আপনার account-এর সঙ্গে অভিভাবক profile যুক্ত নেই। Admin-কে account অনুমোদন করে profile যুক্ত করতে বলুন।' : 'No guardian profile is linked to this account. Ask the Admin to approve and link your profile.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={language === 'bn' ? 'অভিভাবক ড্যাশবোর্ড' : 'Guardian Dashboard'}
        subtitle={
          language === 'bn'
            ? 'একজন অভিভাবকের অধীনে সংযুক্ত সকল সন্তানের প্রোফাইল, হাজিরা, ফলাফল ও নোটিশ'
            : 'Scoped read-only portal for linked children profiles, attendance, exam results, and notices'
        }
        actions={
          <div className="flex items-center gap-2">
            <label htmlFor="preview-guardian-select" className="text-xs font-medium text-[#55665F]">
              {language === 'bn' ? 'অভিভাবক নির্বাচন:' : 'Preview Guardian:'}
            </label>
            <select
              id="preview-guardian-select"
              value={currentGuardian.id}
              onChange={(e) => setPreviewGuardianId(e.target.value)}
              className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-1.5 text-sm font-medium text-[#16211D]"
            >
              {guardians.map((g) => (
                <option key={g.id} value={g.id}>
                  {pickText(g.name, language)} ({formatNum(g.linkedStudentIds.length, language)})
                </option>
              ))}
            </select>
          </div>
        }
      />

      <NoticeTicker notices={guardianNotices} />

      <section className="rounded-xl border border-[#E2E7E1] bg-white p-4 sm:flex sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#55665F]">{language === 'bn' ? 'সংযুক্ত সন্তানের মোট ফি বকেয়া' : 'Linked children fee balance due'}</p>
          <p className="mt-1 text-xl font-bold text-[#16211D]">{(childFeeDue / 100).toLocaleString(language === 'bn' ? 'bn-BD' : 'en-BD', { minimumFractionDigits: 2 })} ৳</p>
        </div>
        <Link href="/fees" className="mt-3 inline-flex rounded-lg bg-[#0F6E52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B5640] sm:mt-0">{language === 'bn' ? 'ফি বিস্তারিত ও রসিদ' : 'Fee details & receipts'}</Link>
      </section>

      {/* Guardian Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title={language === 'bn' ? 'সংযুক্ত সন্তান সংখ্যা' : 'Linked Children'}
          value={formatNum(linkedChildren.length, language)}
          subtitle={`${pickText(currentGuardian.name, language)} (${pickText(currentGuardian.relation, language)})`}
          icon={Users}
          tone="emerald"
        />
        <StatCard
          title={language === 'bn' ? 'নির্বাচিত সন্তানের উপস্থিতি' : 'Selected Child Attendance'}
          value={`${formatNum(attendancePct, language)}%`}
          subtitle={
            activeChild
              ? pickText(activeChild.name, language)
              : language === 'bn'
                ? 'কোনো সন্তান নির্বাচিত নয়'
                : 'No child selected'
          }
          icon={CalendarCheck}
          tone="blue"
        />
        <StatCard
          title={language === 'bn' ? 'প্রকাশিত পরীক্ষার ফলাফল' : 'Published Exam Results'}
          value={formatNum(childResults.length, language)}
          subtitle={
            language === 'bn' ? 'সকল সংযুক্ত সন্তানের জন্য' : 'Across all linked children'
          }
          icon={Award}
          tone="amber"
        />
      </section>

      {/* Linked Children Switcher */}
      <section className="rounded-xl border border-[#E2E7E1] bg-white p-5">
        <h2 className="mb-3 text-base font-bold text-[#16211D]">
          {language === 'bn' ? 'সংযুক্ত সন্তানগণ (এক ক্লিকে বিস্তারিত দেখুন)' : 'Linked Children'}
        </h2>
        {linkedChildren.length === 0 ? (
          <p className="rounded-xl bg-[#FAFBF9] p-4 text-sm text-[#55665F]">
            {language === 'bn'
              ? 'আপনার অভিভাবক অ্যাকাউন্টটি সক্রিয় আছে। এখনো কোনো সন্তান সংযুক্ত করা হয়নি — এডমিন পরবর্তীতে সন্তান সংযুক্ত করবেন।'
              : 'Your guardian account is active. No children are linked yet — Admin will manage child linking later.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {linkedChildren.map((child) => {
              const br = branches.find((b) => b.id === child.branchId);
              const cl = classes.find((c) => c.id === child.classId);
              const isSelected = activeChild?.id === child.id;
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => setSelectedChildId(child.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#0F6E52] bg-emerald-50/70 ring-1 ring-[#0F6E52]'
                      : 'border-[#E2E7E1] bg-[#FAFBF9] hover:border-[#BFD1C4]'
                  }`}
                >
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                    style={{ backgroundColor: child.avatarColor }}
                  >
                    {child.avatarInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#16211D]">
                      {pickText(child.name, language)}
                    </p>
                    <p className="truncate text-xs text-[#55665F]">
                      {br ? pickText(br.name, language) : ''} • {cl ? pickText(cl.name, language) : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#0F6E52]">
                      {child.admissionNo}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Selected Student Profile Summary & Attendance Overview */}
      {activeChild ? (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E7E1] pb-4">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full text-base font-bold text-white"
                  style={{ backgroundColor: activeChild.avatarColor }}
                >
                  {activeChild.avatarInitials}
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#16211D]">
                    {pickText(activeChild.name, language)}
                  </h2>
                  <p className="text-xs text-[#55665F]">
                    {childBranch ? pickText(childBranch.name, language) : ''} •{' '}
                    {childClass ? pickText(childClass.name, language) : ''} •{' '}
                    {language === 'bn' ? 'রোল' : 'Roll'} {formatNum(activeChild.rollNumber, language)}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <RecordStatusBadge status={activeChild.status} />
                <Link
                  href={`/students/${activeChild.id}`}
                  className="text-xs font-semibold text-[#0F6E52] hover:underline"
                >
                  {language === 'bn' ? 'পূর্ণাঙ্গ প্রোফাইল →' : 'Full Profile →'}
                </Link>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'ভর্তি নম্বর' : 'Admission No'}</dt>
                <dd className="font-semibold text-[#16211D]">{activeChild.admissionNo}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'ভর্তির তারিখ' : 'Admission Date'}</dt>
                <dd className="font-semibold text-[#16211D]">
                  {formatDateLocalized(activeChild.admissionDate, language)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'পিতার নাম' : "Father's Name"}</dt>
                <dd className="font-medium text-[#16211D]">{pickText(activeChild.fatherName, language)}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'মাতার নাম' : "Mother's Name"}</dt>
                <dd className="font-medium text-[#16211D]">{pickText(activeChild.motherName, language)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{language === 'bn' ? 'ঠিকানা' : 'Address'}</span>
                </dt>
                <dd className="mt-0.5 font-medium text-[#16211D]">{pickText(activeChild.address, language)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                  <Phone className="h-3.5 w-3.5" />
                  <span>{language === 'bn' ? 'অভিভাবকের যোগাযোগ নম্বর' : 'Guardian Contact'}</span>
                </dt>
                <dd className="mt-0.5 font-medium text-[#16211D]">{activeChild.guardianContact}</dd>
              </div>
            </dl>
          </div>

          {/* Child Attendance History */}
          <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-[#0F6E52]" />
                <h2 className="text-base font-bold text-[#16211D]">
                  {language === 'bn' ? 'সাম্প্রতিক হাজিরা বিবরণী' : 'Recent Attendance Overview'}
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#0F6E52]">
                {formatNum(attendancePct, language)}% {language === 'bn' ? 'উপস্থিতি' : 'Attendance'}
              </span>
            </div>

            <div className="divide-y divide-[#EEF2EE] rounded-xl border border-[#E2E7E1]">
              {childAttendance.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                >
                  <span className="font-medium text-[#22332D]">
                    {formatDateLocalized(entry.date, language)}
                  </span>
                  <AttendanceBadge status={entry.status} />
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Selected Child Daily Lessons & Homework Completion */}
      {activeChild ? (
        <section className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpenCheck className="h-5 w-5 text-[#0F6E52]" />
              <h2 className="text-base font-bold text-[#16211D]">
                {language === 'bn'
                  ? `দৈনিক পাঠ ও বাড়ির কাজ — ${pickText(activeChild.name, language)}`
                  : `Daily Lessons & Homework — ${pickText(activeChild.name, language)}`}
              </h2>
            </div>
            <Link
              href="/reports/daily"
              className="text-xs font-semibold text-[#0F6E52] hover:underline"
            >
              {language === 'bn' ? 'সকল পাঠ ও ফিল্টার দেখুন →' : 'View All Lessons →'}
            </Link>
          </div>

          {activeChildReports.length === 0 ? (
            <p className="rounded-xl bg-[#FAFBF9] p-4 text-sm text-[#55665F]">
              {language === 'bn'
                ? 'এই শ্রেণির জন্য এখনো দৈনিক পাঠ ও বাড়ির কাজ প্রকাশিত হয়নি।'
                : 'No daily lessons or homework published for this class yet.'}
            </p>
          ) : (
            <div className="space-y-4">
              {activeChildReports.slice(0, 2).map((rep) => {
                const rec = homeworkCompletions.find(
                  (c) => c.reportId === rep.id && c.studentId === activeChild.id
                );
                const tasks = rec?.tasks ?? EMPTY_TASKS;
                const status = getCompletionStatus(tasks);
                const key = `${rep.id}-${activeChild.id}`;
                const commentVal = commentDrafts[key] ?? rec?.parentComment ?? '';

                return (
                  <div
                    key={rep.id}
                    className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#16211D]">
                          {pickText(rep.subject, language)}
                        </h3>
                        <p className="text-xs text-[#55665F]">
                          {formatDateLocalized(rep.date, language)} • {pickText(rep.homework, language)}
                        </p>
                      </div>
                      <span className="rounded-full border border-[#D4DDD5] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#0F6E52]">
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
                                activeChild.id,
                                taskKey,
                                currentGuardian.id
                              )
                            }
                            aria-pressed={done}
                            className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                              done
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-[#D4DDD5] bg-white text-[#22332D]'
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
                              ? 'অভিভাবকের মন্তব্য লিখুন...'
                              : 'Add parent comment...'
                          }
                          className="w-full rounded-lg border border-[#D4DDD5] bg-white py-1.5 pr-3 pl-8 text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          saveParentHomeworkComment(
                            rep.id,
                            activeChild.id,
                            commentVal,
                            currentGuardian.id
                          );
                          setCommentSavedId(key);
                          setTimeout(() => setCommentSavedId(null), 2500);
                        }}
                        className="shrink-0 rounded-lg bg-[#0F6E52] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B5640]"
                      >
                        {commentSavedId === key
                          ? language === 'bn'
                            ? 'সংরক্ষিত ✓'
                            : 'Saved ✓'
                          : language === 'bn'
                            ? 'মন্তব্য সংরক্ষণ'
                            : 'Save Comment'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* Recent Examination Results & Notices */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <Award className="h-5 w-5 text-[#0F6E52]" />
            <h2 className="text-base font-bold text-[#16211D]">
              {language === 'bn' ? 'সাম্প্রতিক পরীক্ষার ফলাফল' : 'Recent Examination Results'}
            </h2>
          </div>

          {childResults.length === 0 ? (
            <p className="rounded-xl bg-[#FAFBF9] p-4 text-sm text-[#55665F]">
              {language === 'bn'
                ? 'সংযুক্ত সন্তানের প্রকাশিত পরীক্ষার ফলাফল এখানে প্রদর্শিত হবে।'
                : 'Published examination results for linked children will appear here.'}
            </p>
          ) : (
            <div className="space-y-3">
              {childResults.map((res) => {
                const st = students.find((s) => s.id === res.studentId);
                const ex = exams.find((e) => e.id === res.examId);
                return (
                  <div
                    key={res.id}
                    className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#16211D]">
                        {st ? pickText(st.name, language) : ''}
                      </p>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-[#0F6E52]">
                        {language === 'bn' ? 'মেধাক্রম' : 'Merit'}{' '}
                        {res.meritPosition > 0
                          ? `#${formatNum(res.meritPosition, language)}`
                          : '—'}{' '}
                        • {res.grade}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#55665F]">
                      {ex ? pickText(ex.title, language) : ''}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#16211D]">
                        {language === 'bn' ? 'মোট নম্বর:' : 'Total Marks:'}{' '}
                        {formatNum(res.totalObtained, language)} / {formatNum(res.totalPossible, language)} (
                        {formatNum(res.percentage, language)}%)
                      </span>
                      <Link
                        href={`/results/${res.examId}/${res.studentId}`}
                        className="font-semibold text-[#0F6E52] hover:underline"
                      >
                        {language === 'bn' ? 'মার্কশিট →' : 'Marksheet →'}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-[#0F6E52]" />
            <h2 className="text-base font-bold text-[#16211D]">
              {language === 'bn' ? 'অভিভাবকদের জন্য নোটিশ' : 'Notices for Guardians'}
            </h2>
          </div>
          <div className="space-y-3">
            {guardianNotices.map((notice) => (
              <div
                key={notice.id}
                className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <PriorityBadge priority={notice.priority} />
                  <span className="text-xs text-[#55665F]">
                    {formatDateLocalized(notice.publishedDate, language)}
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-bold text-[#16211D]">
                  {pickText(notice.title, language)}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#55665F]">
                  {pickText(notice.body, language)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
