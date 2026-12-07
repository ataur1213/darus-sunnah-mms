import { TODAY_ISO } from '@/data/sample-data';
import type { Notice, Student, Teacher, UserRole } from '@/types/domain';

export interface NoticeViewerContext {
  role: UserRole;
  /** Required for teacher-scoped branch/class audience matching. */
  teacher?: Teacher;
  /** Linked children used for guardian-scoped branch/class audience matching. */
  linkedStudents: Student[];
  /** Defaults to the sample-data "today" so date visibility stays consistent. */
  today?: string;
}

/** Publish/expiry window check: published on or before today, not yet expired. */
export function isNoticeWithinDates(notice: Notice, today: string): boolean {
  if (notice.publishedDate > today) return false;
  if (notice.expiryDate && notice.expiryDate < today) return false;
  return true;
}

/** A notice is live only when it is published and inside its date window. */
export function isNoticeLive(notice: Notice, today: string = TODAY_ISO): boolean {
  return notice.status === 'published' && isNoticeWithinDates(notice, today);
}

/** Audience match for a non-admin viewer. Admin always matches. */
export function matchesNoticeAudience(notice: Notice, ctx: NoticeViewerContext): boolean {
  if (ctx.role === 'super_admin') return true;

  switch (notice.audience) {
    case 'all':
      return true;
    case 'teachers':
      return ctx.role === 'teacher';
    case 'guardians':
      return ctx.role === 'guardian';
    case 'branch': {
      if (!notice.branchId) return false;
      if (ctx.role === 'teacher') {
        return Boolean(ctx.teacher?.assignedBranchIds.includes(notice.branchId));
      }
      return ctx.linkedStudents.some((s) => s.branchId === notice.branchId);
    }
    case 'class': {
      if (!notice.classId) return false;
      if (ctx.role === 'teacher') {
        return Boolean(ctx.teacher?.assignedClassIds.includes(notice.classId));
      }
      return ctx.linkedStudents.some((s) => s.classId === notice.classId);
    }
  }
}

export interface NoticeVisibilityOptions {
  /**
   * Admin management view: include draft/archived and out-of-window notices.
   * Non-admins never see inactive notices regardless of this flag.
   */
  includeInactive?: boolean;
}

/**
 * Role-scoped, date-aware notice list.
 * - Super admin sees everything when `includeInactive` is set, otherwise only live notices.
 * - Teachers/guardians only ever see live notices matching their audience scope.
 * Sorted pinned-first, then newest published date first.
 */
export function getVisibleNotices(
  notices: Notice[],
  ctx: NoticeViewerContext,
  options: NoticeVisibilityOptions = {}
): Notice[] {
  const today = ctx.today ?? TODAY_ISO;

  return notices
    .filter((notice) => {
      if (ctx.role === 'super_admin') {
        return options.includeInactive ? true : isNoticeLive(notice, today);
      }
      if (!isNoticeLive(notice, today)) return false;
      return matchesNoticeAudience(notice, ctx);
    })
    .sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.publishedDate.localeCompare(a.publishedDate)
    );
}
