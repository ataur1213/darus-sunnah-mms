'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, ExternalLink, Eye, Mail, Phone, Search, XCircle } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatDateLocalized, pickText, UI_LABELS } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import type { Teacher } from '@/types/domain';

export default function TeachersPage() {
  const { language, previewRole, teachers, branches, classes, guardianRequests, approveTeacherRequest, rejectGuardianRequest } = useApp();
  const pendingTeacherRequests = useMemo(
    () => guardianRequests.filter((request) => request.appRole === 'teacher' && request.status === 'pending_approval'),
    [guardianRequests]
  );
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | Teacher['employmentStatus']>('all');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter((t) => {
      if (branchFilter !== 'all' && !t.assignedBranchIds.includes(branchFilter)) return false;
      if (statusFilter !== 'all' && t.employmentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        t.name.bn.toLowerCase().includes(q) ||
        t.name.en.toLowerCase().includes(q) ||
        t.employeeCode.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q)
      );
    });
  }, [branchFilter, search, statusFilter, teachers]);

  const statusBadge = (status: Teacher['employmentStatus']) => {
    const map = {
      active: {
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        label: language === 'bn' ? 'কর্মরত' : 'Active',
      },
      on_leave: {
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
        label: language === 'bn' ? 'ছুটিতে' : 'On Leave',
      },
      inactive: {
        cls: 'bg-slate-100 text-slate-700 border-slate-200',
        label: language === 'bn' ? 'অবসরপ্রাপ্ত / নিষ্ক্রিয়' : 'Inactive',
      },
    } as const;
    const item = map[status];
    return (
      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${item.cls}`}>
        {item.label}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={language === 'bn' ? 'শিক্ষক ব্যবস্থাপনা' : 'Teachers Directory'}
        subtitle={
          language === 'bn'
            ? 'মাদরাসার সম্মানিত উস্তাদবৃন্দ, নির্ধারিত বিভাগ-শ্রেণি ও প্রোফাইল'
            : 'Faculty roster, assigned branches & classes, and teacher profile details'
        }
      />

      {previewRole === 'super_admin' && pendingTeacherRequests.length > 0 ? (
        <section className="rounded-xl border border-amber-200 bg-white p-4">
          <div className="flex items-center gap-2 border-b border-[#EEF2EE] pb-3">
            <Clock className="h-5 w-5 text-amber-600" />
            <div>
              <h2 className="font-bold text-[#16211D]">{language === 'bn' ? 'অপেক্ষমাণ শিক্ষক account আবেদন' : 'Pending teacher account requests'}</h2>
              <p className="text-xs text-[#55665F]">{language === 'bn' ? 'পরিচয় যাচাই করে অনুমোদন করুন। অনুমোদনের পর শিক্ষক প্রোফাইলে শ্রেণি ও শাখা বরাদ্দ করুন।' : 'Verify the person before approval, then assign classes and branches in the teacher profile.'}</p>
            </div>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {pendingTeacherRequests.map((request) => (
              <div key={request.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E7E1] bg-[#FAFBF9] p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{request.fullName} (@{request.username})</p>
                  <p className="text-xs text-[#55665F]">{request.mobileNumber}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => rejectGuardianRequest(request.id)} className="rounded-lg border border-rose-200 bg-white p-2 text-rose-700" aria-label={language === 'bn' ? 'বাতিল করুন' : 'Reject'}><XCircle className="h-4 w-4" /></button>
                  <button type="button" onClick={() => approveTeacherRequest(request.id)} className="inline-flex items-center gap-1 rounded-lg bg-[#0F6E52] px-3 py-2 text-xs font-semibold text-white"><CheckCircle2 className="h-4 w-4" />{language === 'bn' ? 'যাচাই ও অনুমোদন' : 'Verify & approve'}</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E7E1] bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={pickText(UI_LABELS.searchPlaceholder, language)}
            className="w-full rounded-lg border border-[#D4DDD5] py-2 pr-3 pl-9 text-sm"
          />
        </div>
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
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | Teacher['employmentStatus'])
          }
          className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
        >
          <option value="all">{pickText(UI_LABELS.allStatuses, language)}</option>
          <option value="active">{language === 'bn' ? 'কর্মরত (Active)' : 'Active'}</option>
          <option value="on_leave">{language === 'bn' ? 'ছুটিতে (On Leave)' : 'On Leave'}</option>
          <option value="inactive">{language === 'bn' ? 'নিষ্ক্রিয় (Inactive)' : 'Inactive'}</option>
        </select>
      </div>

      {filteredTeachers.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredTeachers.map((teacher) => {
            const tBranches = branches.filter((b) =>
              teacher.assignedBranchIds.includes(b.id)
            );
            const tClasses = classes.filter((c) =>
              teacher.assignedClassIds.includes(c.id)
            );
            return (
              <div
                key={teacher.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E7E1] bg-white p-5 transition-colors hover:border-[#BFD1C4]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {teacher.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={teacher.photoUrl}
                          alt={pickText(teacher.name, language)}
                          className="h-12 w-12 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                          style={{ backgroundColor: teacher.avatarColor }}
                        >
                          {teacher.avatarInitials}
                        </div>
                      )}
                      <div>
                        <Link
                          href={`/teachers/${teacher.id}`}
                          className="text-base font-bold text-[#16211D] hover:text-[#0F6E52] hover:underline"
                        >
                          {pickText(teacher.name, language)}
                        </Link>
                        <p className="text-xs text-[#55665F]">
                          {pickText(teacher.designation, language)} • {teacher.employeeCode}
                        </p>
                      </div>
                    </div>
                    {statusBadge(teacher.employmentStatus)}
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-[#22332D]">
                    <p>
                      <span className="font-semibold text-[#55665F]">
                        {language === 'bn' ? 'নির্ধারিত বিভাগ:' : 'Branches:'}
                      </span>{' '}
                      {tBranches.map((b) => pickText(b.name, language)).join(', ')}
                    </p>
                    <p>
                      <span className="font-semibold text-[#55665F]">
                        {language === 'bn' ? 'নির্ধারিত শ্রেণি:' : 'Classes:'}
                      </span>{' '}
                      {tClasses.map((c) => pickText(c.name, language)).join(', ')}
                    </p>
                    <p className="flex items-center gap-1.5 text-[#55665F]">
                      <Phone className="h-3.5 w-3.5 text-[#0F6E52]" />
                      <span className="font-medium text-[#16211D]">{teacher.phone}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-[#EEF2EE] pt-3">
                  <Link
                    href={`/teachers/${teacher.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F6E52]/30 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-[#0F6E52] hover:bg-emerald-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{language === 'bn' ? 'পূর্ণ প্রোফাইল ও সম্পাদনা' : 'Full Profile & Edit'}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedTeacher(teacher)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-[#FAFBF9] px-3 py-1.5 text-xs font-semibold text-[#16211D] hover:border-[#0F6E52] hover:text-[#0F6E52]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{language === 'bn' ? 'সংক্ষিপ্ত' : 'Quick View'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Teacher Profile Modal */}
      <ModalDrawer
        open={Boolean(selectedTeacher)}
        onClose={() => setSelectedTeacher(null)}
        title={selectedTeacher ? pickText(selectedTeacher.name, language) : ''}
        subtitle={
          selectedTeacher
            ? `${selectedTeacher.employeeCode} • ${pickText(selectedTeacher.designation, language)}`
            : undefined
        }
      >
        {selectedTeacher ? (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-4">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-full text-base font-bold text-white"
                  style={{ backgroundColor: selectedTeacher.avatarColor }}
                >
                  {selectedTeacher.avatarInitials}
                </div>
                <div>
                  <p className="font-bold text-[#16211D]">
                    {pickText(selectedTeacher.name, language)}
                  </p>
                  <p className="text-xs text-[#55665F]">
                    {pickText(selectedTeacher.qualification, language)}
                  </p>
                </div>
              </div>
              {statusBadge(selectedTeacher.employmentStatus)}
            </div>

            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E7E1] p-4 sm:grid-cols-2">
              <div>
                <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                  <Phone className="h-3 w-3" />
                  <span>{language === 'bn' ? 'মোবাইল নম্বর' : 'Phone'}</span>
                </dt>
                <dd className="font-semibold text-[#16211D]">{selectedTeacher.phone}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                  <Mail className="h-3 w-3" />
                  <span>{language === 'bn' ? 'ইমেইল' : 'Email'}</span>
                </dt>
                <dd className="break-all font-medium text-[#16211D]">{selectedTeacher.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">
                  {language === 'bn' ? 'যোগদানের তারিখ' : 'Joining Date'}
                </dt>
                <dd className="font-medium text-[#16211D]">
                  {formatDateLocalized(selectedTeacher.joiningDate, language)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">
                  {language === 'bn' ? 'হাজিরা ব্যবস্থাপনা অনুমোদন' : 'Attendance Permission'}
                </dt>
                <dd className="font-semibold text-[#0F6E52]">
                  {selectedTeacher.canManageAttendance
                    ? language === 'bn'
                      ? 'অনুমোদিত (নির্ধারিত শ্রেণি)'
                      : 'Authorized (Assigned Classes)'
                    : language === 'bn'
                      ? 'অনুমোদিত নয়'
                      : 'Not Authorized'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#55665F]">
                  {language === 'bn' ? 'নির্ধারিত বিভাগসমূহ' : 'Assigned Branches'}
                </dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {branches
                    .filter((b) => selectedTeacher.assignedBranchIds.includes(b.id))
                    .map((b) => (
                      <span
                        key={b.id}
                        className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#0F6E52]"
                      >
                        {pickText(b.name, language)}
                      </span>
                    ))}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#55665F]">
                  {language === 'bn' ? 'নির্ধারিত শ্রেণিসমূহ' : 'Assigned Classes'}
                </dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {classes
                    .filter((c) => selectedTeacher.assignedClassIds.includes(c.id))
                    .map((c) => (
                      <span
                        key={c.id}
                        className="rounded-full border border-[#D4DDD5] bg-white px-2.5 py-0.5 text-xs font-medium text-[#16211D]"
                      >
                        {pickText(c.name, language)}
                      </span>
                    ))}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </ModalDrawer>
    </div>
  );
}
