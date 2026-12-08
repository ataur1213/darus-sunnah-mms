'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Megaphone,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { TODAY_ISO } from '@/data/sample-data';
import { formatDateLocalized, formatNum, pickText } from '@/lib/i18n';
import { getVisibleNotices } from '@/lib/notice';
import { NoticeTicker } from '@/components/features/notices/NoticeTicker';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { AttendanceBadge, PriorityBadge } from '@/components/ui/StatusBadge';
import { TeacherSelfAttendancePanel } from '@/components/features/attendance/TeacherSelfAttendancePanel';

export function TeacherDashboardView() {
  const {
    language,
    teachers,
    branches,
    classes,
    students,
    studentAttendance,
    dailyReports,
    notices,
    previewRole,
    previewTeacherId,
    setPreviewTeacherId,
    addDailyReport,
  } = useApp();

  const currentTeacher = teachers.find((t) => t.id === previewTeacherId) ?? teachers[0] ?? null;

  const assignedBranches = currentTeacher ? branches.filter((b) =>
    currentTeacher.assignedBranchIds.includes(b.id)
  ) : [];
  const assignedClasses = currentTeacher ? classes.filter((c) =>
    currentTeacher.assignedClassIds.includes(c.id)
  ) : [];
  const assignedStudents = students.filter(
    (s) => s.status === 'active' && currentTeacher?.assignedClassIds.includes(s.classId)
  );
  const assignedAttendance = studentAttendance.filter(
    (a) =>
      a.date === TODAY_ISO && currentTeacher?.assignedClassIds.includes(a.classId)
  );
  const presentToday = assignedAttendance.filter(
    (a) => a.status === 'present' || a.status === 'late'
  ).length;

  const teacherReports = currentTeacher ? dailyReports.filter((r) => r.teacherId === currentTeacher.id) : [];
  const teacherNotices = currentTeacher ? getVisibleNotices(notices, {
    role: previewRole,
    teacher: currentTeacher,
    linkedStudents: [],
  }) : [];

  // Quick Daily Report form state
  const [selectedClassId, setSelectedClassId] = useState<string>(
    assignedClasses[0]?.id ?? ''
  );
  const [subjectBn, setSubjectBn] = useState('');
  const [lessonBn, setLessonBn] = useState('');
  const [homeworkBn, setHomeworkBn] = useState('');
  const [reportSavedMsg, setReportSavedMsg] = useState(false);

  const effectiveClassId = assignedClasses.some((c) => c.id === selectedClassId)
    ? selectedClassId
    : assignedClasses[0]?.id ?? '';

  const handleQuickReport = (e: FormEvent) => {
    e.preventDefault();
    if (!currentTeacher || !effectiveClassId || !subjectBn.trim() || !lessonBn.trim()) return;
    const cls = classes.find((c) => c.id === effectiveClassId);
    if (!cls) return;
    addDailyReport({
      date: TODAY_ISO,
      branchId: cls.branchId,
      classId: cls.id,
      teacherId: currentTeacher.id,
      subjectBn,
      subjectEn: subjectBn,
      lessonBn,
      lessonEn: lessonBn,
      homeworkBn: homeworkBn || (language === 'bn' ? 'নিয়মিত পুনরাবৃত্তি' : 'Regular revision'),
      homeworkEn: homeworkBn || 'Regular revision',
      studentsPresentCount: presentToday,
    });
    setSubjectBn('');
    setLessonBn('');
    setHomeworkBn('');
    setReportSavedMsg(true);
    setTimeout(() => setReportSavedMsg(false), 3500);
  };

  if (previewRole !== 'teacher') {
    return (
      <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
        {language === 'bn' ? 'এই ড্যাশবোর্ডটি শুধু অনুমোদিত শিক্ষক account-এর জন্য। শিক্ষক account দিয়ে লগইন করুন।' : 'This dashboard is for an approved teacher account. Sign in with a teacher account to continue.'}
      </div>
    );
  }
  if (!currentTeacher) {
    return (
      <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
        {language === 'bn' ? 'আপনার account-এর সঙ্গে শিক্ষক profile যুক্ত নেই। Admin-কে account অনুমোদন করে profile যুক্ত করতে বলুন।' : 'No teacher profile is linked to this account. Ask the Admin to approve and link your profile.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={language === 'bn' ? 'শিক্ষক ড্যাশবোর্ড' : 'Teacher Dashboard'}
        subtitle={
          language === 'bn'
            ? 'নির্ধারিত বিভাগ ও শ্রেণির হাজিরা, শিক্ষার্থী তালিকা এবং দৈনিক পাঠ প্রতিবেদন'
            : 'Scoped view for assigned branches, classes, daily attendance, and work reports'
        }
        actions={
          <div className="flex items-center gap-2">
            <label htmlFor="preview-teacher-select" className="text-xs font-medium text-[#55665F]">
              {language === 'bn' ? 'শিক্ষক নির্বাচন:' : 'Preview Teacher:'}
            </label>
            <select
              id="preview-teacher-select"
              value={currentTeacher.id}
              onChange={(e) => setPreviewTeacherId(e.target.value)}
              className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-1.5 text-sm font-medium text-[#16211D]"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {pickText(t.name, language)}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <NoticeTicker notices={teacherNotices} />

      {/* Teacher Scoped KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={language === 'bn' ? 'নির্ধারিত বিভাগ' : 'Assigned Branches'}
          value={formatNum(assignedBranches.length, language)}
          subtitle={assignedBranches.map((b) => pickText(b.name, language)).join(', ')}
          icon={Building2}
          tone="emerald"
        />
        <StatCard
          title={language === 'bn' ? 'নির্ধারিত শ্রেণি' : 'Assigned Classes'}
          value={formatNum(assignedClasses.length, language)}
          subtitle={assignedClasses.map((c) => pickText(c.name, language)).join(', ')}
          icon={BookOpen}
          tone="blue"
        />
        <StatCard
          title={language === 'bn' ? 'নির্ধারিত শিক্ষার্থী' : 'Assigned Students'}
          value={formatNum(assignedStudents.length, language)}
          subtitle={
            language === 'bn' ? 'শুধুমাত্র নিজস্ব শ্রেণির তালিকা' : 'Strictly assigned class roster'
          }
          icon={GraduationCap}
          tone="amber"
        />
        <StatCard
          title={language === 'bn' ? 'আজকের শ্রেণি উপস্থিতি' : "Today's Class Attendance"}
          value={`${formatNum(presentToday, language)} / ${formatNum(assignedStudents.length, language)}`}
          subtitle={formatDateLocalized(TODAY_ISO, language)}
          icon={ClipboardCheck}
          tone="emerald"
        />
      </section>

      {/* Teacher Self Attendance with GPS Geofencing */}
      <TeacherSelfAttendancePanel teacherId={currentTeacher.id} />

      {/* Assigned Classes & Students */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#16211D]">
              {language === 'bn' ? 'নির্ধারিত শ্রেণি ও আজকের হাজিরা' : 'Assigned Classes & Attendance'}
            </h2>
            <Link
              href="/attendance/students"
              className="text-xs font-semibold text-[#0F6E52] hover:underline"
            >
              {language === 'bn' ? 'হাজিরা হালনাগাদ' : 'Mark Attendance'}
            </Link>
          </div>

          <div className="space-y-3">
            {assignedClasses.map((cls) => {
              const branch = branches.find((b) => b.id === cls.branchId);
              const clsStudents = assignedStudents.filter((s) => s.classId === cls.id);
              const clsPresent = assignedAttendance.filter(
                (a) => a.classId === cls.id && (a.status === 'present' || a.status === 'late')
              ).length;
              return (
                <div
                  key={cls.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-[#16211D]">
                      {pickText(cls.name, language)}
                    </p>
                    <p className="text-xs text-[#55665F]">
                      {branch ? pickText(branch.name, language) : ''} • {cls.roomNumber}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#0F6E52]">
                      {formatNum(clsPresent, language)} / {formatNum(clsStudents.length, language)}
                    </p>
                    <p className="text-[11px] text-[#55665F]">
                      {language === 'bn' ? 'উপস্থিত' : 'Present'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <h3 className="mt-5 mb-2.5 text-sm font-bold text-[#16211D]">
            {language === 'bn' ? 'নির্ধারিত শিক্ষার্থীবৃন্দ' : 'Assigned Students'}
          </h3>
          <div className="divide-y divide-[#EEF2EE] rounded-xl border border-[#E2E7E1]">
            {assignedStudents.map((student) => {
              const cls = classes.find((c) => c.id === student.classId);
              const att = assignedAttendance.find((a) => a.studentId === student.id);
              return (
                <div
                  key={student.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/students/${student.id}`}
                      className="block truncate font-semibold text-[#16211D] hover:text-[#0F6E52] hover:underline"
                    >
                      {pickText(student.name, language)}
                    </Link>
                    <p className="text-xs text-[#55665F]">
                      {cls ? pickText(cls.name, language) : ''} •{' '}
                      {language === 'bn' ? 'রোল' : 'Roll'} {formatNum(student.rollNumber, language)}
                    </p>
                  </div>
                  {att ? <AttendanceBadge status={att.status} /> : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily Work Report Submission & Recent Reports */}
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#0F6E52]" />
                <h2 className="text-base font-bold text-[#16211D]">
                  {language === 'bn' ? 'দৈনিক পাঠ প্রতিবেদন যুক্ত করুন' : 'Submit Daily Work Report'}
                </h2>
              </div>
              <Link
                href="/reports/daily"
                className="text-xs font-semibold text-[#0F6E52] hover:underline"
              >
                {language === 'bn' ? 'সকল প্রতিবেদন' : 'All Reports'}
              </Link>
            </div>

            {reportSavedMsg ? (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                <span>
                  {language === 'bn'
                    ? 'দৈনিক পাঠ প্রতিবেদন অস্থায়ীভাবে সংরক্ষিত হয়েছে (নমুনা সেশন)।'
                    : 'Daily work report added to temporary preview state.'}
                </span>
              </div>
            ) : null}

            <form onSubmit={handleQuickReport} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#22332D]">
                  {language === 'bn' ? 'শ্রেণি' : 'Class'}
                </label>
                <select
                  value={effectiveClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
                >
                  {assignedClasses.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {pickText(cls.name, language)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#22332D]">
                  {language === 'bn' ? 'বিষয় / কিতাব / সবক' : 'Subject / Sabaq'} *
                </label>
                <input
                  type="text"
                  required
                  value={subjectBn}
                  onChange={(e) => setSubjectBn(e.target.value)}
                  placeholder={
                    language === 'bn'
                      ? 'যেমন: হিফজ সবক ও আমুখতা / নূরানী কায়দা'
                      : 'e.g., Hifz Sabaq & Manzil'
                  }
                  className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#22332D]">
                  {language === 'bn' ? 'আজকের পড়ানো পাঠ' : 'Lesson Covered'} *
                </label>
                <textarea
                  rows={2}
                  required
                  value={lessonBn}
                  onChange={(e) => setLessonBn(e.target.value)}
                  placeholder={
                    language === 'bn'
                      ? 'আজকের ক্লাসে যে পাঠ পড়ানো হয়েছে তা লিখুন...'
                      : 'Describe today’s completed lesson...'
                  }
                  className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#22332D]">
                  {language === 'bn' ? 'বাড়ির কাজ / অনুশীলন' : 'Homework / Practice'}
                </label>
                <input
                  type="text"
                  value={homeworkBn}
                  onChange={(e) => setHomeworkBn(e.target.value)}
                  placeholder={
                    language === 'bn' ? 'যেমন: ২ পৃষ্ঠা ইয়াদ করা' : 'e.g., Revise 2 pages'
                  }
                  className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#0F6E52] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B5640]"
              >
                {language === 'bn' ? 'প্রতিবেদন সংরক্ষণ করুন (প্রিভিউ)' : 'Save Report (Preview)'}
              </button>
            </form>

            {teacherReports.length > 0 ? (
              <div className="mt-4 space-y-2.5 border-t border-[#E2E7E1] pt-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#55665F]">
                    {language === 'bn' ? 'আপনার সাম্প্রতিক প্রতিবেদন' : 'Your Recent Reports'}
                  </p>
                  <Link
                    href="/reports/daily"
                    className="text-xs font-semibold text-[#0F6E52] hover:underline"
                  >
                    {language === 'bn' ? 'বাড়ির কাজ সম্পন্ন প্রতিবেদন →' : 'Completion Report →'}
                  </Link>
                </div>
                {teacherReports.slice(0, 2).map((rep) => (
                  <div key={rep.id} className="rounded-lg bg-[#FAFBF9] p-3 text-xs">
                    <div className="flex items-center justify-between font-semibold text-[#16211D]">
                      <span>{pickText(rep.subject, language)}</span>
                      <span className="text-[#55665F]">
                        {formatDateLocalized(rep.date, language)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#55665F]">{pickText(rep.lessonCovered, language)}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Recent Notices for Teachers */}
          <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#0F6E52]" />
              <h2 className="text-base font-bold text-[#16211D]">
                {language === 'bn' ? 'শিক্ষকদের জন্য নোটিশ' : 'Notices for Teachers'}
              </h2>
            </div>
            <div className="space-y-2.5">
              {teacherNotices.slice(0, 3).map((notice) => (
                <div
                  key={notice.id}
                  className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <PriorityBadge priority={notice.priority} />
                    <span className="text-xs text-[#55665F]">
                      {formatDateLocalized(notice.publishedDate, language)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-[#16211D]">
                    {pickText(notice.title, language)}
                  </p>
                  <p className="mt-1 text-xs text-[#55665F]">{pickText(notice.body, language)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
