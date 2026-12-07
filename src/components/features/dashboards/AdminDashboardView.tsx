'use client';

import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Building2,
  ClipboardCheck,
  GraduationCap,
  Layers,
  Megaphone,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { TODAY_ISO } from '@/data/sample-data';
import { formatDateLocalized, formatNum, pickText } from '@/lib/i18n';
import { getVisibleNotices } from '@/lib/notice';
import { NoticeTicker } from '@/components/features/notices/NoticeTicker';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { PriorityBadge } from '@/components/ui/StatusBadge';
import { getRecordPaidPoisha } from '@/lib/finance';

export function AdminDashboardView() {
  const {
    language,
    branches,
    classes,
    students,
    teachers,
    guardians,
    guardianRequests,
    studentAttendance,
    notices,
    activities,
    previewRole,
    finance,
  } = useApp();

  const activeStudents = students.filter((s) => s.status === 'active');
  const archivedStudents = students.filter((s) => s.status === 'inactive');
  const activeTeachers = teachers.filter((t) => t.employmentStatus === 'active');
  const pendingGuardianCount = guardianRequests.filter(
    (r) => r.status === 'pending_approval'
  ).length;
  const todayAttendance = studentAttendance.filter((a) => a.date === TODAY_ISO);
  const feeDuePoisha = finance.feeRecords.reduce((sum, record) => sum + Math.max(record.totalPoisha - getRecordPaidPoisha(record.id, finance.feePayments), 0), 0);
  const feeCollectedPoisha = finance.feePayments.filter((payment) => !payment.voidedAt).reduce((sum, payment) => sum + payment.amountPoisha, 0);
  const feeAssignedPoisha = finance.feeRecords.reduce((sum, record) => sum + record.totalPoisha, 0);
  const currentMonthCollectionPoisha = finance.feePayments.filter((payment) => !payment.voidedAt && payment.paidAt.slice(0, 7) === new Date().toISOString().slice(0, 7)).reduce((sum, payment) => sum + payment.amountPoisha, 0);
  const accountIncomePoisha = feeCollectedPoisha + finance.accountTransactions.filter((entry) => entry.type === 'income').reduce((sum, entry) => sum + entry.amountPoisha, 0);
  const accountExpensePoisha = finance.accountTransactions.filter((entry) => entry.type === 'expense').reduce((sum, entry) => sum + entry.amountPoisha, 0);

  const presentCount = todayAttendance.filter((a) => a.status === 'present').length;
  const lateCount = todayAttendance.filter((a) => a.status === 'late').length;
  const absentCount = todayAttendance.filter((a) => a.status === 'absent').length;
  const leaveCount = todayAttendance.filter((a) => a.status === 'leave').length;
  const totalMarked = todayAttendance.length || 1;
  const attendanceRate = Math.round(((presentCount + lateCount) / totalMarked) * 100);

  const adminNotices = getVisibleNotices(notices, {
    role: previewRole,
    linkedStudents: [],
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={language === 'bn' ? 'সুপার এডমিন ড্যাশবোর্ড' : 'Super Admin Dashboard'}
        subtitle={
          language === 'bn'
            ? 'প্রতিষ্ঠানের সামগ্রিক পরিসংখ্যান, বিভাগ, শ্রেণি ও আজকের হাজিরার সারসংক্ষেপ'
            : 'Institution-wide summary of students, teachers, guardians, branches, and daily operations'
        }
        actions={
          <Link
            href="/students"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F6E52] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0B5640]"
          >
            <GraduationCap className="h-4 w-4" />
            <span>{language === 'bn' ? 'শিক্ষার্থী তালিকা ও ভর্তি' : 'Students & Admission'}</span>
          </Link>
        }
      />

      <NoticeTicker notices={adminNotices} />

      {previewRole === 'super_admin' && <Link href="/fees" className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E7E1] bg-white p-4 transition-colors hover:border-[#BFD1C4] sm:grid-cols-4">
        {[[language === 'bn' ? 'মোট নির্ধারিত ফি' : 'Assigned fees', feeAssignedPoisha], [language === 'bn' ? 'মোট ফি আদায়' : 'Fee collection', feeCollectedPoisha], [language === 'bn' ? 'মোট বকেয়া' : 'Outstanding fees', feeDuePoisha], [language === 'bn' ? 'চলতি মাসের আদায়' : 'This month collection', currentMonthCollectionPoisha], [language === 'bn' ? 'মোট আয়' : 'Total income', accountIncomePoisha], [language === 'bn' ? 'মোট ব্যয়' : 'Total expenses', accountExpensePoisha], [language === 'bn' ? 'বর্তমান ব্যালেন্স' : 'Current balance', accountIncomePoisha - accountExpensePoisha]].map(([title, amount]) => <div key={String(title)}><p className="text-xs text-[#55665F]">{title}</p><p className="mt-1 text-base font-bold text-[#16211D]">{(Number(amount) / 100).toLocaleString(language === 'bn' ? 'bn-BD' : 'en-BD', { minimumFractionDigits: 2 })} ৳</p></div>)}
      </Link>}

      {/* Top KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={language === 'bn' ? 'মোট সক্রিয় শিক্ষার্থী' : 'Total Active Students'}
          value={formatNum(activeStudents.length, language)}
          subtitle={
            language === 'bn'
              ? `সংরক্ষিত (আর্কাইভ): ${formatNum(archivedStudents.length, language)} জন`
              : `Archived (preserved): ${archivedStudents.length}`
          }
          icon={GraduationCap}
          tone="emerald"
        />
        <StatCard
          title={language === 'bn' ? 'মোট শিক্ষক' : 'Total Teachers'}
          value={formatNum(teachers.length, language)}
          subtitle={
            language === 'bn'
              ? `কর্মরত: ${formatNum(activeTeachers.length, language)} জন`
              : `Active on duty: ${activeTeachers.length}`
          }
          icon={UserCheck}
          tone="blue"
        />
        <StatCard
          title={language === 'bn' ? 'নিবন্ধিত অভিভাবক' : 'Total Guardians'}
          value={formatNum(guardians.length, language)}
          subtitle={
            pendingGuardianCount > 0
              ? language === 'bn'
                ? `অনুমোদন অপেক্ষমাণ: ${formatNum(pendingGuardianCount, language)} জন`
                : `Pending approval: ${pendingGuardianCount}`
              : language === 'bn'
                ? 'সকল আবেদন অনুমোদিত'
                : 'All requests reviewed'
          }
          icon={Users}
          tone="amber"
        />
        <StatCard
          title={language === 'bn' ? 'আজকের উপস্থিতির হার' : "Today's Attendance"}
          value={`${formatNum(attendanceRate, language)}%`}
          subtitle={
            language === 'bn'
              ? `উপস্থিত ${formatNum(presentCount, language)} • বিলম্বে ${formatNum(lateCount, language)} • অনুপস্থিত ${formatNum(absentCount, language)}`
              : `Present ${presentCount} • Late ${lateCount} • Absent ${absentCount}`
          }
          icon={ClipboardCheck}
          tone="emerald"
        />
      </section>

      {/* Branch Summary & Today's Attendance */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#0F6E52]" />
              <h2 className="text-base font-bold text-[#16211D]">
                {language === 'bn' ? 'বিভাগভিত্তিক সারসংক্ষেপ' : 'Branch Summary'}
              </h2>
            </div>
            <Link
              href="/branches"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6E52] hover:underline"
            >
              <span>{language === 'bn' ? 'সকল বিভাগ' : 'Manage Branches'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {branches.map((branch) => {
              const branchClasses = classes.filter((c) => c.branchId === branch.id);
              const branchStudents = activeStudents.filter((s) => s.branchId === branch.id);
              const head = teachers.find((t) => t.id === branch.headTeacherId);
              return (
                <div
                  key={branch.id}
                  className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-4 transition-colors hover:border-[#BFD1C4]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-[#0F6E52]">
                      {branch.code}
                    </span>
                    <span className="text-xs font-medium text-[#55665F]">
                      {formatNum(branchClasses.length, language)}{' '}
                      {language === 'bn' ? 'টি শ্রেণি' : 'classes'}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-[#16211D]">
                    {pickText(branch.name, language)}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#55665F]">
                    {pickText(branch.description, language)}
                  </p>
                  <div className="mt-3 border-t border-[#E2E7E1] pt-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#55665F]">
                        {language === 'bn' ? 'শিক্ষার্থী' : 'Students'}
                      </span>
                      <span className="font-bold text-[#16211D]">
                        {formatNum(branchStudents.length, language)}
                      </span>
                    </div>
                    {head ? (
                      <p className="mt-1 truncate text-[11px] text-[#55665F]">
                        {language === 'bn' ? 'প্রধান:' : 'Head:'} {pickText(head.name, language)}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Today's Attendance Overview */}
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-[#0F6E52]" />
              <h2 className="text-base font-bold text-[#16211D]">
                {language === 'bn' ? 'আজকের হাজিরার চিত্র' : "Today's Attendance"}
              </h2>
            </div>
            <Link
              href="/attendance/students"
              className="text-xs font-semibold text-[#0F6E52] hover:underline"
            >
              {language === 'bn' ? 'হাজিরা নিন' : 'Take Attendance'}
            </Link>
          </div>

          <div className="space-y-3">
            {[
              {
                label: language === 'bn' ? 'উপস্থিত' : 'Present',
                count: presentCount,
                barClass: 'bg-emerald-600',
              },
              {
                label: language === 'bn' ? 'বিলম্বে উপস্থিত' : 'Late',
                count: lateCount,
                barClass: 'bg-amber-500',
              },
              {
                label: language === 'bn' ? 'অনুপস্থিত' : 'Absent',
                count: absentCount,
                barClass: 'bg-rose-600',
              },
              {
                label: language === 'bn' ? 'ছুটিতে' : 'On Leave',
                count: leaveCount,
                barClass: 'bg-sky-600',
              },
            ].map((item) => {
              const pct = Math.round((item.count / totalMarked) * 100);
              return (
                <div key={item.label}>
                  <div className="mb-1 flex items-center justify-between text-xs font-medium">
                    <span className="text-[#22332D]">{item.label}</span>
                    <span className="tabular-nums text-[#55665F]">
                      {formatNum(item.count, language)} ({formatNum(pct, language)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${item.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-4 rounded-lg bg-[#F7F8F6] px-3 py-2 text-xs text-[#55665F]">
            {language === 'bn'
              ? `তারিখ: ${formatDateLocalized(TODAY_ISO, language)} • মোট চিহ্নিত: ${formatNum(todayAttendance.length, language)} জন`
              : `Date: ${formatDateLocalized(TODAY_ISO, language)} • Total marked: ${todayAttendance.length}`}
          </p>
        </div>
      </section>

      {/* Class Summary Table */}
      <section className="rounded-xl border border-[#E2E7E1] bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#0F6E52]" />
            <h2 className="text-base font-bold text-[#16211D]">
              {language === 'bn' ? 'শ্রেণিভিত্তিক সারসংক্ষেপ' : 'Class Summary'}
            </h2>
          </div>
          <Link
            href="/classes"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6E52] hover:underline"
          >
            <span>{language === 'bn' ? 'শ্রেণি ব্যবস্থাপনা' : 'Manage Classes'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E7E1] text-xs font-semibold text-[#55665F]">
                <th className="py-2.5 pr-4">{language === 'bn' ? 'শ্রেণি' : 'Class'}</th>
                <th className="py-2.5 pr-4">{language === 'bn' ? 'বিভাগ' : 'Branch'}</th>
                <th className="py-2.5 pr-4">{language === 'bn' ? 'দায়িত্বপ্রাপ্ত শিক্ষক' : 'Assigned Teacher'}</th>
                <th className="py-2.5 pr-4 text-right">{language === 'bn' ? 'সক্রিয় শিক্ষার্থী' : 'Active Students'}</th>
                <th className="py-2.5 text-right">{language === 'bn' ? 'আসন সংখ্যা' : 'Capacity'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE]">
              {classes.map((cls) => {
                const branch = branches.find((b) => b.id === cls.branchId);
                const teacher = teachers.find((t) => t.id === cls.assignedTeacherId);
                const count = activeStudents.filter((s) => s.classId === cls.id).length;
                return (
                  <tr key={cls.id} className="hover:bg-[#FAFBF9]">
                    <td className="py-2.5 pr-4 font-semibold text-[#16211D]">
                      {pickText(cls.name, language)}
                    </td>
                    <td className="py-2.5 pr-4 text-[#55665F]">
                      {branch ? pickText(branch.name, language) : '-'}
                    </td>
                    <td className="py-2.5 pr-4 text-[#22332D]">
                      {teacher ? pickText(teacher.name, language) : '-'}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-semibold tabular-nums text-[#0F6E52]">
                      {formatNum(count, language)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-[#55665F]">
                      {formatNum(cls.capacity, language)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Notices & Recent Activities */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#0F6E52]" />
              <h2 className="text-base font-bold text-[#16211D]">
                {language === 'bn' ? 'সাম্প্রতিক নোটিশ' : 'Recent Notices'}
              </h2>
            </div>
            <Link
              href="/notices"
              className="text-xs font-semibold text-[#0F6E52] hover:underline"
            >
              {language === 'bn' ? 'সকল নোটিশ' : 'View All'}
            </Link>
          </div>
          <div className="space-y-3">
            {adminNotices.slice(0, 3).map((notice) => (
              <div
                key={notice.id}
                className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <PriorityBadge priority={notice.priority} />
                  <span className="text-xs text-[#55665F]">
                    {formatDateLocalized(notice.publishedDate, language)}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-[#16211D]">
                  {pickText(notice.title, language)}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#55665F]">
                  {pickText(notice.body, language)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#0F6E52]" />
            <h2 className="text-base font-bold text-[#16211D]">
              {language === 'bn' ? 'সাম্প্রতিক কার্যক্রম' : 'Recent Activities'}
            </h2>
          </div>
          <ul className="space-y-3">
            {activities.slice(0, 5).map((act) => (
              <li
                key={act.id}
                className="flex items-start gap-3 rounded-xl border border-[#EEF2EE] bg-[#FAFBF9] p-3"
              >
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0F6E52]" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#16211D]">
                    {pickText(act.action, language)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#55665F]">
                    {pickText(act.actorName, language)} • {act.timestamp}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
