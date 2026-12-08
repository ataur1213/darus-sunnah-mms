'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  AtSign,
  CheckCircle2,
  Clock,
  Link2,
  MapPin,
  Phone,
  Search,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import {
  formatDateLocalized,
  formatNum,
  GUARDIAN_APPROVAL_LABELS,
  pickText,
  UI_LABELS,
} from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import { RecordStatusBadge } from '@/components/ui/StatusBadge';
import type { Guardian } from '@/types/domain';

export default function GuardiansPage() {
  const {
    language,
    previewRole,
    guardians,
    guardianRequests,
    students,
    classes,
    approveGuardianRequest,
    rejectGuardianRequest,
    linkStudentToGuardian,
  } = useApp();

  const isAdmin = previewRole === 'super_admin';
  const [search, setSearch] = useState('');
  const [linkingGuardian, setLinkingGuardian] = useState<Guardian | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '');

  const pendingRequests = useMemo(
    () => guardianRequests.filter((r) => r.appRole !== 'teacher' && r.status === 'pending_approval'),
    [guardianRequests]
  );

  const reviewedRequests = useMemo(
    () => guardianRequests.filter((r) => r.appRole !== 'teacher' && r.status !== 'pending_approval'),
    [guardianRequests]
  );

  const filteredGuardians = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guardians;
    return guardians.filter(
      (g) =>
        g.name.bn.toLowerCase().includes(q) ||
        g.name.en.toLowerCase().includes(q) ||
        g.phone.toLowerCase().includes(q) ||
        (g.username?.toLowerCase().includes(q) ?? false) ||
        g.address.bn.toLowerCase().includes(q)
    );
  }, [guardians, search]);

  const handleLinkSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!linkingGuardian || !selectedStudentId) return;
    linkStudentToGuardian(linkingGuardian.id, selectedStudentId);
    setLinkingGuardian(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={language === 'bn' ? 'অভিভাবক ব্যবস্থাপনা ও অনুমোদন' : 'Guardians & Approvals'}
        subtitle={
          language === 'bn'
            ? 'অপেক্ষমাণ অভিভাবক নিবন্ধন আবেদন অনুমোদন এবং সক্রিয় অভিভাবক ও সন্তান সংযুক্তি তালিকা'
            : 'Admin approval queue for guardian signups and directory of active guardians (child linking managed by Admin)'
        }
      />

      {/* Pending Guardian Registration Requests */}
      <section className="rounded-xl border border-amber-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2EE] pb-3.5">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-600" />
            <div>
              <h2 className="text-base font-bold text-[#16211D]">
                {language === 'bn'
                  ? 'অপেক্ষমাণ অভিভাবক নিবন্ধন আবেদন'
                  : 'Pending Guardian Approval Requests'}
              </h2>
              <p className="text-xs text-[#55665F]">
                {language === 'bn'
                  ? 'এডমিন অনুমোদন করলে অভিভাবক অ্যাকাউন্ট সক্রিয় হবে। সন্তান সংযুক্তি পরবর্তীতে এডমিন সম্পন্ন করবেন।'
                  : 'Approving a request activates the guardian account. Child linking is managed later by Admin.'}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
            {formatNum(pendingRequests.length, language)}{' '}
            {language === 'bn' ? 'টি অপেক্ষমাণ' : 'Pending'}
          </span>
        </div>

        {pendingRequests.length === 0 ? (
          <p className="mt-4 rounded-xl bg-[#FAFBF9] px-4 py-3 text-xs text-[#55665F]">
            {language === 'bn'
              ? 'বর্তমানে কোনো অপেক্ষমাণ অভিভাবক নিবন্ধন আবেদন নেই।'
              : 'There are currently no pending guardian registration requests.'}
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#16211D]">{req.fullName}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-[#55665F]">
                        <AtSign className="h-3.5 w-3.5 text-[#0F6E52]" />
                        <span>{req.username}</span>
                      </p>
                    </div>
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      {pickText(GUARDIAN_APPROVAL_LABELS[req.status], language)}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-[#22332D]">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Phone className="h-3.5 w-3.5 text-[#0F6E52]" />
                      {req.mobileNumber}
                    </span>
                    <span className="text-[#55665F]">
                      {language === 'bn' ? 'আবেদনের তারিখ:' : 'Requested:'}{' '}
                      {formatDateLocalized(req.requestedAt, language)}
                    </span>
                  </div>
                </div>

                {isAdmin ? (
                  <div className="flex items-center justify-end gap-2 border-t border-[#E2E7E1] pt-3">
                    <button
                      type="button"
                      onClick={() => rejectGuardianRequest(req.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>{language === 'bn' ? 'বাতিল করুন' : 'Reject'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => approveGuardianRequest(req.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6E52] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B5640]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{language === 'bn' ? 'অনুমোদন ও সক্রিয় করুন' : 'Approve & Activate'}</span>
                    </button>
                  </div>
                ) : (
                  <p className="border-t border-[#E2E7E1] pt-2 text-[11px] text-[#55665F]">
                    {pickText(ROLE_DEFINITIONS[previewRole].capabilities.scopeNote, language)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {reviewedRequests.length > 0 ? (
          <div className="mt-4 border-t border-[#EEF2EE] pt-3">
            <p className="mb-2 text-xs font-semibold text-[#55665F]">
              {language === 'bn' ? 'সাম্প্রতিক পর্যালোচিত আবেদন' : 'Recently Reviewed Requests'}
            </p>
            <div className="flex flex-wrap gap-2">
              {reviewedRequests.map((req) => (
                <span
                  key={req.id}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    req.status === 'approved'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-rose-200 bg-rose-50 text-rose-900'
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>
                    {req.fullName} (@{req.username}) —{' '}
                    {pickText(GUARDIAN_APPROVAL_LABELS[req.status], language)}
                  </span>
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Active Guardians Directory */}
      <div className="rounded-xl border border-[#E2E7E1] bg-white p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={pickText(UI_LABELS.searchPlaceholder, language)}
            className="w-full rounded-lg border border-[#D4DDD5] py-2 pr-3 pl-9 text-sm"
          />
        </div>
      </div>

      {filteredGuardians.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredGuardians.map((guardian) => {
            const linked = students.filter((s) =>
              guardian.linkedStudentIds.includes(s.id)
            );
            return (
              <div
                key={guardian.id}
                className="rounded-xl border border-[#E2E7E1] bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#16211D]">
                      {pickText(guardian.name, language)}
                    </h2>
                    <p className="text-xs text-[#55665F]">
                      {pickText(guardian.relation, language)} • {pickText(guardian.occupation, language)}
                      {guardian.username ? ` • @${guardian.username}` : ''}
                    </p>
                  </div>
                  <RecordStatusBadge status={guardian.status} />
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-[#22332D]">
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#0F6E52]" />
                    <span className="font-semibold">{guardian.phone}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-[#55665F]">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{pickText(guardian.address, language)}</span>
                  </p>
                </div>

                <div className="mt-4 border-t border-[#EEF2EE] pt-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#55665F]">
                      <Users className="h-3.5 w-3.5 text-[#0F6E52]" />
                      <span>
                        {language === 'bn'
                          ? `সংযুক্ত সন্তান (${formatNum(linked.length, language)} জন)`
                          : `Linked Children (${linked.length})`}
                      </span>
                    </p>
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStudentId(students[0]?.id ?? '');
                          setLinkingGuardian(guardian);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#D4DDD5] bg-[#FAFBF9] px-2 py-1 text-[11px] font-semibold text-[#0F6E52] hover:border-[#0F6E52]"
                      >
                        <Link2 className="h-3 w-3" />
                        <span>{language === 'bn' ? 'সন্তান সংযুক্ত করুন' : 'Link Child'}</span>
                      </button>
                    ) : null}
                  </div>

                  {linked.length === 0 ? (
                    <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-[#55665F]">
                      {language === 'bn'
                        ? 'এখনো কোনো সন্তান সংযুক্ত নেই — এডমিন পরবর্তীতে সংযুক্ত করতে পারবেন।'
                        : 'No child linked yet — Admin can link children later.'}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {linked.map((child) => {
                        const cls = classes.find((c) => c.id === child.classId);
                        return (
                          <span
                            key={child.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DD] bg-[#FAFBF9] px-2.5 py-1 text-xs font-medium text-[#16211D]"
                          >
                            <span>{pickText(child.name, language)}</span>
                            <span className="text-[#0F6E52]">
                              ({cls ? pickText(cls.name, language) : ''})
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Admin Deferred Child Linking Modal */}
      <ModalDrawer
        open={Boolean(linkingGuardian)}
        onClose={() => setLinkingGuardian(null)}
        title={language === 'bn' ? 'অভিভাবকের সাথে সন্তান সংযুক্ত করুন' : 'Link Child to Guardian'}
        subtitle={
          linkingGuardian
            ? pickText(linkingGuardian.name, language)
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleLinkSubmit} className="space-y-4 text-sm">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#16211D]">
              {language === 'bn' ? 'শিক্ষার্থী নির্বাচন করুন' : 'Select Student'}
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
            >
              {students.map((st) => {
                const cl = classes.find((c) => c.id === st.classId);
                return (
                  <option key={st.id} value={st.id}>
                    {pickText(st.name, language)} ({st.admissionNo}
                    {cl ? ` • ${pickText(cl.name, language)}` : ''})
                  </option>
                );
              })}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLinkingGuardian(null)}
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
