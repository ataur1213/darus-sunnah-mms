'use client';

import { useRef, useState, type FormEvent } from 'react';
import {
  Archive,
  CalendarDays,
  Eye,
  Megaphone,
  Paperclip,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Send,
  Undo2,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import { TODAY_ISO } from '@/data/sample-data';
import {
  NOTICE_AUDIENCE_LABELS,
  NOTICE_PRIORITY_LABELS,
  NOTICE_STATUS_LABELS,
  NOTICE_TYPE_LABELS,
  UI_LABELS,
  formatDateLocalized,
  pickText,
} from '@/lib/i18n';
import { getVisibleNotices } from '@/lib/notice';
import { EmptyState } from '@/components/ui/EmptyState';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  NoticeStatusBadge,
  NoticeTypeBadge,
  PriorityBadge,
} from '@/components/ui/StatusBadge';
import type {
  Notice,
  NoticeAttachment,
  NoticeAudience,
  NoticePriority,
  NoticeStatus,
  NoticeType,
} from '@/types/domain';

interface NoticeFormState {
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  type: NoticeType;
  audience: NoticeAudience;
  branchId: string;
  classId: string;
  publishDate: string;
  expiryDate: string;
  priority: NoticePriority;
  pinned: boolean;
  status: 'draft' | 'published';
}

const EMPTY_FORM: NoticeFormState = {
  titleBn: '',
  titleEn: '',
  bodyBn: '',
  bodyEn: '',
  type: 'general',
  audience: 'all',
  branchId: '',
  classId: '',
  publishDate: TODAY_ISO,
  expiryDate: '',
  priority: 'important',
  pinned: false,
  status: 'draft',
};

const TYPE_OPTIONS: NoticeType[] = ['general', 'academic', 'examination', 'holiday', 'emergency'];
const PRIORITY_OPTIONS: NoticePriority[] = ['normal', 'important', 'urgent'];
const AUDIENCE_TABS: Array<'all_filter' | NoticeAudience> = [
  'all_filter',
  'all',
  'teachers',
  'guardians',
  'branch',
  'class',
];

export default function NoticesPage() {
  const {
    language,
    previewRole,
    notices,
    addNotice,
    updateNotice,
    readNoticeIds,
    markNoticesRead,
    branches,
    classes,
    students,
    guardians,
    teachers,
    previewTeacherId,
    previewGuardianId,
  } = useApp();

  const canManage = ROLE_DEFINITIONS[previewRole].capabilities.canPublishNotices;

  const currentTeacher = teachers.find((t) => t.id === previewTeacherId) ?? teachers[0];
  const currentGuardian = guardians.find((g) => g.id === previewGuardianId) ?? guardians[0];
  const linkedStudents = students.filter((s) =>
    currentGuardian.linkedStudentIds.includes(s.id)
  );

  const visibleNotices = getVisibleNotices(
    notices,
    { role: previewRole, teacher: currentTeacher, linkedStudents },
    { includeInactive: canManage }
  );

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | NoticeType>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | NoticePriority>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | NoticeStatus>('all');
  const [audienceFilter, setAudienceFilter] = useState<'all_filter' | NoticeAudience>(
    'all_filter'
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<NoticeFormState>(EMPTY_FORM);
  const [attachment, setAttachment] = useState<NoticeAttachment | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [detailId, setDetailId] = useState<string | null>(null);
  const detailNotice = detailId ? notices.find((n) => n.id === detailId) ?? null : null;

  const query = search.trim().toLowerCase();
  const filteredNotices = visibleNotices.filter((notice) => {
    if (audienceFilter !== 'all_filter' && notice.audience !== audienceFilter) return false;
    if (typeFilter !== 'all' && notice.type !== typeFilter) return false;
    if (priorityFilter !== 'all' && notice.priority !== priorityFilter) return false;
    if (canManage && statusFilter !== 'all' && notice.status !== statusFilter) return false;
    if (query) {
      const haystack = [notice.title.bn, notice.title.en, notice.body.bn, notice.body.en]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const unreadCount = visibleNotices.filter((n) => !readNoticeIds.includes(n.id)).length;
  const hasActiveFilter =
    query.length > 0 ||
    typeFilter !== 'all' ||
    priorityFilter !== 'all' ||
    statusFilter !== 'all' ||
    audienceFilter !== 'all_filter';

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setPriorityFilter('all');
    setStatusFilter('all');
    setAudienceFilter('all_filter');
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setAttachment(null);
    setFileError(null);
    setFormOpen(true);
  };

  const openEdit = (notice: Notice) => {
    setEditingId(notice.id);
    setForm({
      titleBn: notice.title.bn,
      titleEn: notice.title.en,
      bodyBn: notice.body.bn,
      bodyEn: notice.body.en,
      type: notice.type,
      audience: notice.audience,
      branchId: notice.branchId ?? '',
      classId: notice.classId ?? '',
      publishDate: notice.publishedDate,
      expiryDate: notice.expiryDate ?? '',
      priority: notice.priority,
      pinned: notice.pinned,
      status: 'draft',
    });
    setAttachment(notice.attachment ?? null);
    setFileError(null);
    setFormOpen(true);
  };

  const openDetail = (notice: Notice) => {
    setDetailId(notice.id);
    if (!readNoticeIds.includes(notice.id)) markNoticesRead([notice.id]);
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    const isPdf = file.type === 'application/pdf';
    const isImage = file.type.startsWith('image/');
    if (!isPdf && !isImage) {
      setFileError(
        language === 'bn'
          ? 'শুধুমাত্র PDF বা ছবি ফাইল সংযুক্ত করা যাবে'
          : 'Only PDF or image files can be attached'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setAttachment({ name: file.name, kind: isPdf ? 'pdf' : 'image', dataUrl });
      setFileError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.titleBn.trim() || !form.bodyBn.trim()) return;
    const payload = {
      titleBn: form.titleBn,
      titleEn: form.titleEn.trim(),
      bodyBn: form.bodyBn,
      bodyEn: form.bodyEn.trim(),
      type: form.type,
      audience: form.audience,
      branchId: form.audience === 'branch' ? form.branchId || undefined : undefined,
      classId: form.audience === 'class' ? form.classId || undefined : undefined,
      publishDate: form.publishDate,
      expiryDate: form.expiryDate || undefined,
      priority: form.priority,
      pinned: form.pinned,
      attachment: attachment ?? undefined,
    };
    if (editingId) {
      updateNotice(editingId, payload);
    } else {
      addNotice({ ...payload, status: form.status });
    }
    setFormOpen(false);
  };

  const audienceName = (notice: Notice): string => {
    if (notice.audience === 'branch' && notice.branchId) {
      const branch = branches.find((b) => b.id === notice.branchId);
      if (branch) return pickText(branch.name, language);
    }
    if (notice.audience === 'class' && notice.classId) {
      const cls = classes.find((c) => c.id === notice.classId);
      if (cls) return pickText(cls.name, language);
    }
    return pickText(NOTICE_AUDIENCE_LABELS[notice.audience], language);
  };

  const inputClass =
    'w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm text-[#16211D]';

  return (
    <div className="space-y-5">
      <PageHeader
        title={language === 'bn' ? 'নোটিশ বোর্ড' : 'Notice Board'}
        subtitle={
          language === 'bn'
            ? 'মাদরাসার গুরুত্বপূর্ণ ঘোষণা, পরীক্ষার সময়সূচি এবং অভিভাবক ও শিক্ষকদের নির্দেশনা'
            : 'Official announcements, exam schedules, and notices for teachers and guardians'
        }
        actions={
          canManage ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F6E52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B5640]"
            >
              <Plus className="h-4 w-4" />
              <span>{language === 'bn' ? 'নতুন নোটিশ' : 'New Notice'}</span>
            </button>
          ) : null
        }
      />

      {/* Search + filters */}
      <div className="rounded-xl border border-[#E2E7E1] bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-52 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#55665F]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                language === 'bn' ? 'শিরোনাম বা বিবরণে খুঁজুন…' : 'Search title or description…'
              }
              className="w-full rounded-lg border border-[#D4DDD5] bg-white py-2 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | NoticeType)}
            aria-label={language === 'bn' ? 'নোটিশের ধরন' : 'Notice type'}
            className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
          >
            <option value="all">{language === 'bn' ? 'সকল ধরন' : 'All Types'}</option>
            {TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>
                {pickText(NOTICE_TYPE_LABELS[type], language)}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | NoticePriority)}
            aria-label={language === 'bn' ? 'গুরুত্ব' : 'Priority'}
            className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
          >
            <option value="all">{language === 'bn' ? 'সকল গুরুত্ব' : 'All Priorities'}</option>
            {PRIORITY_OPTIONS.map((priority) => (
              <option key={priority} value={priority}>
                {pickText(NOTICE_PRIORITY_LABELS[priority], language)}
              </option>
            ))}
          </select>

          {canManage ? (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | NoticeStatus)}
              aria-label={language === 'bn' ? 'অবস্থা' : 'Status'}
              className="rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm"
            >
              <option value="all">{language === 'bn' ? 'সকল অবস্থা' : 'All Statuses'}</option>
              <option value="published">
                {pickText(NOTICE_STATUS_LABELS.published, language)}
              </option>
              <option value="draft">{pickText(NOTICE_STATUS_LABELS.draft, language)}</option>
              <option value="archived">
                {pickText(NOTICE_STATUS_LABELS.archived, language)}
              </option>
            </select>
          ) : null}

          {hasActiveFilter ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-xs font-semibold text-[#55665F] hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {language === 'bn' ? 'রিসেট' : 'Reset'}
            </button>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {AUDIENCE_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setAudienceFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                audienceFilter === tab
                  ? 'bg-[#0F6E52] text-white'
                  : 'bg-[#F7F8F6] text-[#22332D]'
              }`}
            >
              {tab === 'all_filter'
                ? language === 'bn'
                  ? 'সকল নোটিশ'
                  : 'All Notices'
                : pickText(NOTICE_AUDIENCE_LABELS[tab], language)}
            </button>
          ))}
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#0F6E52]/10 px-3 py-1 text-xs font-bold text-[#0F6E52]">
            {language === 'bn'
              ? `${unreadCount}টি নতুন নোটিশ`
              : `${unreadCount} unread notice${unreadCount === 1 ? '' : 's'}`}
          </span>
        </div>
      </div>

      {filteredNotices.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-4">
          {filteredNotices.map((notice) => {
            const isRead = readNoticeIds.includes(notice.id);
            const isExpired = Boolean(notice.expiryDate && notice.expiryDate < TODAY_ISO);
            const isScheduled = notice.publishedDate > TODAY_ISO;
            return (
              <article
                key={notice.id}
                className={`rounded-xl border bg-white p-5 ${
                  notice.pinned
                    ? 'border-[#0F6E52]/40 ring-1 ring-[#0F6E52]/10'
                    : 'border-[#E2E7E1]'
                } ${isExpired ? 'opacity-75' : ''}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <NoticeTypeBadge type={notice.type} />
                    <PriorityBadge priority={notice.priority} />
                    {canManage ? <NoticeStatusBadge status={notice.status} /> : null}
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {audienceName(notice)}
                    </span>
                    {notice.pinned ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6E52]">
                        <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{language === 'bn' ? 'পিন করা' : 'Pinned'}</span>
                      </span>
                    ) : null}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isRead
                          ? 'bg-slate-100 text-slate-500'
                          : 'bg-[#0F6E52] text-white'
                      }`}
                    >
                      {isRead
                        ? language === 'bn'
                          ? 'পড়া হয়েছে'
                          : 'Read'
                        : language === 'bn'
                          ? 'নতুন'
                          : 'Unread'}
                    </span>
                  </div>
                  <span className="flex items-center gap-1.5 text-xs text-[#55665F]">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatDateLocalized(notice.publishedDate, language)}
                    {notice.expiryDate ? (
                      <span className={isExpired ? 'font-semibold text-rose-600' : ''}>
                        ( {language === 'bn' ? 'মেয়াদ' : 'Expires'}{' '}
                        {formatDateLocalized(notice.expiryDate, language)})
                      </span>
                    ) : null}
                  </span>
                </div>

                {(isExpired || isScheduled) && canManage ? (
                  <div className="mt-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isExpired
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-sky-50 text-sky-700'
                      }`}
                    >
                      {isExpired
                        ? language === 'bn'
                          ? 'মেয়াদোত্তীর্ণ'
                          : 'Expired'
                        : language === 'bn'
                          ? 'নির্ধারিত তারিখে প্রকাশ হবে'
                          : 'Scheduled'}
                    </span>
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={() => openDetail(notice)}
                  className="mt-3 block w-full text-left"
                >
                  <h2 className="flex items-center gap-2 text-base font-bold text-[#16211D]">
                    <Megaphone className="h-4 w-4 shrink-0 text-[#0F6E52]" aria-hidden="true" />
                    <span>{pickText(notice.title, language)}</span>
                    {notice.attachment ? (
                      <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#55665F]" aria-hidden="true" />
                    ) : null}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#374842]">
                    {pickText(notice.body, language)}
                  </p>
                </button>

                <p className="mt-3 text-xs text-[#55665F]">
                  {language === 'bn' ? 'প্রকাশক:' : 'Published by:'}{' '}
                  <span className="font-medium text-[#16211D]">
                    {pickText(notice.publishedBy, language)}
                  </span>
                </p>

                {canManage ? (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E2E7E1] pt-3">
                    <button
                      type="button"
                      onClick={() => openDetail(notice)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-white px-3 py-1.5 text-xs font-semibold text-[#16211D] hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {language === 'bn' ? 'বিস্তারিত' : 'View'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(notice)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-white px-3 py-1.5 text-xs font-semibold text-[#16211D] hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      {language === 'bn' ? 'সম্পাদনা' : 'Edit'}
                    </button>
                    {notice.status === 'draft' ? (
                      <button
                        type="button"
                        onClick={() => updateNotice(notice.id, { status: 'published' })}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6E52] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B5640]"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        {language === 'bn' ? 'প্রকাশ করুন' : 'Publish'}
                      </button>
                    ) : null}
                    {notice.status === 'published' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => updateNotice(notice.id, { status: 'draft' })}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-white px-3 py-1.5 text-xs font-semibold text-[#16211D] hover:bg-slate-50"
                        >
                          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {language === 'bn' ? 'প্রকাশ বাতিল' : 'Unpublish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateNotice(notice.id, { status: 'archived' })}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-white px-3 py-1.5 text-xs font-semibold text-[#16211D] hover:bg-slate-50"
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          {language === 'bn' ? 'সংরক্ষণ' : 'Archive'}
                        </button>
                      </>
                    ) : null}
                    {notice.status === 'archived' ? (
                      <button
                        type="button"
                        onClick={() => updateNotice(notice.id, { status: 'published' })}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6E52] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B5640]"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        {language === 'bn' ? 'পুনরায় প্রকাশ' : 'Republish'}
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {/* Create / edit modal */}
      <ModalDrawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={
          editingId
            ? language === 'bn'
              ? 'নোটিশ সম্পাদনা করুন'
              : 'Edit Notice'
            : language === 'bn'
              ? 'নতুন নোটিশ তৈরি করুন'
              : 'Create Notice'
        }
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold" htmlFor="notice-title-bn">
                {language === 'bn' ? 'শিরোনাম (বাংলা)' : 'Title (Bengali)'} *
              </label>
              <input
                id="notice-title-bn"
                type="text"
                required
                value={form.titleBn}
                onChange={(e) => setForm((f) => ({ ...f, titleBn: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" htmlFor="notice-title-en">
                {language === 'bn' ? 'শিরোনাম (ইংরেজি)' : 'Title (English)'}
              </label>
              <input
                id="notice-title-en"
                type="text"
                value={form.titleEn}
                onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold" htmlFor="notice-type">
                {language === 'bn' ? 'নোটিশের ধরন' : 'Notice Type'}
              </label>
              <select
                id="notice-type"
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as NoticeType }))}
                className={inputClass}
              >
                {TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {pickText(NOTICE_TYPE_LABELS[type], language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" htmlFor="notice-priority">
                {language === 'bn' ? 'গুরুত্ব' : 'Priority'}
              </label>
              <select
                id="notice-priority"
                value={form.priority}
                onChange={(e) =>
                  setForm((f) => ({ ...f, priority: e.target.value as NoticePriority }))
                }
                className={inputClass}
              >
                {PRIORITY_OPTIONS.map((priority) => (
                  <option key={priority} value={priority}>
                    {pickText(NOTICE_PRIORITY_LABELS[priority], language)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold" htmlFor="notice-audience">
                {language === 'bn' ? 'প্রাপক' : 'Audience'}
              </label>
              <select
                id="notice-audience"
                value={form.audience}
                onChange={(e) =>
                  setForm((f) => ({ ...f, audience: e.target.value as NoticeAudience }))
                }
                className={inputClass}
              >
                <option value="all">{pickText(NOTICE_AUDIENCE_LABELS.all, language)}</option>
                <option value="teachers">
                  {pickText(NOTICE_AUDIENCE_LABELS.teachers, language)}
                </option>
                <option value="guardians">
                  {pickText(NOTICE_AUDIENCE_LABELS.guardians, language)}
                </option>
                <option value="branch">
                  {pickText(NOTICE_AUDIENCE_LABELS.branch, language)}
                </option>
                <option value="class">{pickText(NOTICE_AUDIENCE_LABELS.class, language)}</option>
              </select>
            </div>
            {form.audience === 'branch' ? (
              <div>
                <label className="mb-1 block text-xs font-semibold" htmlFor="notice-branch">
                  {language === 'bn' ? 'বিভাগ' : 'Branch'}
                </label>
                <select
                  id="notice-branch"
                  required
                  value={form.branchId}
                  onChange={(e) => setForm((f) => ({ ...f, branchId: e.target.value }))}
                  className={inputClass}
                >
                  <option value="">
                    {language === 'bn' ? 'বিভাগ নির্বাচন করুন' : 'Select branch'}
                  </option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {pickText(branch.name, language)}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {form.audience === 'class' ? (
              <div>
                <label className="mb-1 block text-xs font-semibold" htmlFor="notice-class">
                  {language === 'bn' ? 'শ্রেণি' : 'Class'}
                </label>
                <select
                  id="notice-class"
                  required
                  value={form.classId}
                  onChange={(e) => setForm((f) => ({ ...f, classId: e.target.value }))}
                  className={inputClass}
                >
                  <option value="">
                    {language === 'bn' ? 'শ্রেণি নির্বাচন করুন' : 'Select class'}
                  </option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {pickText(cls.name, language)}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold" htmlFor="notice-publish-date">
                {language === 'bn' ? 'প্রকাশের তারিখ' : 'Publish Date'}
              </label>
              <input
                id="notice-publish-date"
                type="date"
                required
                value={form.publishDate}
                onChange={(e) => setForm((f) => ({ ...f, publishDate: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" htmlFor="notice-expiry-date">
                {language === 'bn' ? 'মেয়াদ (ঐচ্ছিক)' : 'Expiry Date (optional)'}
              </label>
              <input
                id="notice-expiry-date"
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold" htmlFor="notice-body-bn">
              {language === 'bn' ? 'বিস্তারিত বিবরণ (বাংলা)' : 'Description (Bengali)'} *
            </label>
            <textarea
              id="notice-body-bn"
              rows={4}
              required
              value={form.bodyBn}
              onChange={(e) => setForm((f) => ({ ...f, bodyBn: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold" htmlFor="notice-body-en">
              {language === 'bn' ? 'বিস্তারিত বিবরণ (ইংরেজি)' : 'Description (English)'}
            </label>
            <textarea
              id="notice-body-en"
              rows={3}
              value={form.bodyEn}
              onChange={(e) => setForm((f) => ({ ...f, bodyEn: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div>
            <span className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'সংযুক্তি (PDF বা ছবি)' : 'Attachment (PDF or image)'}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/*"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
              className="block w-full rounded-lg border border-dashed border-[#D4DDD5] bg-[#FAFBF9] px-3 py-2 text-xs text-[#55665F] file:mr-3 file:rounded-md file:border-0 file:bg-[#0F6E52] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
            {fileError ? <p className="mt-1.5 text-xs text-rose-600">{fileError}</p> : null}
            {attachment ? (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#E2E7E1] bg-[#FAFBF9] px-3 py-2 text-xs">
                <span className="flex min-w-0 items-center gap-2 text-[#16211D]">
                  <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#0F6E52]" aria-hidden="true" />
                  <span className="truncate">{attachment.name}</span>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-semibold uppercase text-slate-600">
                    {attachment.kind}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAttachment(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="shrink-0 font-semibold text-rose-600 hover:underline"
                >
                  {language === 'bn' ? 'বাদ দিন' : 'Remove'}
                </button>
              </div>
            ) : null}
          </div>

          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => setForm((f) => ({ ...f, pinned: e.target.checked }))}
              className="h-4 w-4 accent-[#0F6E52]"
            />
            <span>{language === 'bn' ? 'শীর্ষে পিন করে রাখুন' : 'Pin notice to top'}</span>
          </label>

          {!editingId ? (
            <fieldset>
              <legend className="mb-1.5 text-xs font-semibold">
                {language === 'bn' ? 'প্রকাশ অবস্থা' : 'Publish Status'}
              </legend>
              <div className="flex gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="notice-status"
                    checked={form.status === 'draft'}
                    onChange={() => setForm((f) => ({ ...f, status: 'draft' }))}
                    className="h-4 w-4 accent-[#0F6E52]"
                  />
                  {pickText(NOTICE_STATUS_LABELS.draft, language)}
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="notice-status"
                    checked={form.status === 'published'}
                    onChange={() => setForm((f) => ({ ...f, status: 'published' }))}
                    className="h-4 w-4 accent-[#0F6E52]"
                  />
                  {pickText(NOTICE_STATUS_LABELS.published, language)}
                </label>
              </div>
            </fieldset>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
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

      {/* Detail modal */}
      <ModalDrawer
        open={detailNotice !== null}
        onClose={() => setDetailId(null)}
        title={detailNotice ? pickText(detailNotice.title, language) : ''}
        subtitle={
          detailNotice
            ? `${pickText(NOTICE_TYPE_LABELS[detailNotice.type], language)} · ${formatDateLocalized(detailNotice.publishedDate, language)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {detailNotice ? (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <NoticeTypeBadge type={detailNotice.type} />
              <PriorityBadge priority={detailNotice.priority} />
              {canManage ? <NoticeStatusBadge status={detailNotice.status} /> : null}
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                {audienceName(detailNotice)}
              </span>
              {detailNotice.pinned ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6E52]">
                  <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                  {language === 'bn' ? 'পিন করা' : 'Pinned'}
                </span>
              ) : null}
            </div>

            <dl className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3.5 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[#55665F]">
                  {language === 'bn' ? 'প্রকাশের তারিখ' : 'Publish Date'}
                </dt>
                <dd className="font-semibold text-[#16211D]">
                  {formatDateLocalized(detailNotice.publishedDate, language)}
                </dd>
              </div>
              <div>
                <dt className="text-[#55665F]">
                  {language === 'bn' ? 'মেয়াদ' : 'Expiry Date'}
                </dt>
                <dd className="font-semibold text-[#16211D]">
                  {detailNotice.expiryDate
                    ? formatDateLocalized(detailNotice.expiryDate, language)
                    : language === 'bn'
                      ? 'সীমাহীন'
                      : 'No expiry'}
                </dd>
              </div>
              <div>
                <dt className="text-[#55665F]">{language === 'bn' ? 'প্রকাশক' : 'Published By'}</dt>
                <dd className="font-semibold text-[#16211D]">
                  {pickText(detailNotice.publishedBy, language)}
                </dd>
              </div>
              <div>
                <dt className="text-[#55665F]">{language === 'bn' ? 'অবস্থা' : 'Status'}</dt>
                <dd className="font-semibold text-[#16211D]">
                  {pickText(NOTICE_STATUS_LABELS[detailNotice.status], language)}
                </dd>
              </div>
            </dl>

            <p className="whitespace-pre-line leading-relaxed text-[#374842]">
              {pickText(detailNotice.body, language)}
            </p>

            {detailNotice.attachment ? (
              <div className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3.5">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#16211D]">
                  <Paperclip className="h-3.5 w-3.5 text-[#0F6E52]" aria-hidden="true" />
                  {language === 'bn' ? 'সংযুক্ত ফাইল' : 'Attached File'}:{" "}
                  {detailNotice.attachment.name}
                </p>
                {detailNotice.attachment.kind === 'image' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={detailNotice.attachment.dataUrl}
                    alt={detailNotice.attachment.name}
                    className="max-h-72 w-full rounded-lg border border-[#E2E7E1] object-contain"
                  />
                ) : (
                  <a
                    href={detailNotice.attachment.dataUrl}
                    download={detailNotice.attachment.name}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0F6E52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5640]"
                  >
                    {language === 'bn' ? 'ডাউনলোড করুন' : 'Download'}{' '}
                    {detailNotice.attachment.name}
                  </a>
                )}
              </div>
            ) : null}

            <div className="flex justify-end border-t border-[#E2E7E1] pt-3">
              <button
                type="button"
                onClick={() => setDetailId(null)}
                className="rounded-lg border border-[#D4DDD5] px-4 py-2 text-xs font-semibold text-[#55665F]"
              >
                {pickText(UI_LABELS.close, language)}
              </button>
            </div>
          </div>
        ) : null}
      </ModalDrawer>
    </div>
  );
}
