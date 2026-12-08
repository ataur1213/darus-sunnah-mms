import { eq, inArray, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { institutionRecord, user as userTable } from '@/lib/db/schema';
import { validateGeofence } from '@/lib/geofence';
import { DEFAULT_GRADE_SCALE, computeExamResultMetrics, getExamSubjectConfigs, recalculateAllExamMeritRanks } from '@/lib/exam-grading';
import type { Exam, ExamResult, SubjectScore } from '@/types/domain';

const COLLECTIONS = new Set([
  'branches', 'classes', 'students', 'teachers', 'guardians', 'guardianRequests',
  'studentAttendance', 'teacherAttendance', 'dailyReports', 'homeworkCompletions',
  'exams', 'examResults', 'notices', 'activities', 'settings', 'finance', 'readNoticeIds',
]);
const EMPTY_FINANCE = {
  feeCategories: [], feeRules: [], studentFeeAdjustments: [], feeRecords: [],
  feePayments: [], accountCategories: [], accountTransactions: [],
};

type SessionUser = {
  id: string;
  appRole: string;
  accountStatus: string;
  linkedRecordId?: string | null;
  banned?: boolean;
};
type Row = Record<string, unknown>;
type DataMap = Record<string, unknown>;

async function getActiveUser(request: Request): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return null;
  const current = session.user as typeof session.user & SessionUser;
  if (current.accountStatus !== 'active' || current.banned) return null;
  return current;
}

function list(data: DataMap, key: string): Row[] {
  const value = data[key];
  return Array.isArray(value) ? value.filter((item): item is Row => !!item && typeof item === 'object') : [];
}

function sameId(value: unknown, ids: Set<string>): boolean {
  return typeof value === 'string' && ids.has(value);
}

function visibleNotice(notice: Row, role: 'teacher' | 'guardian', branchIds: Set<string>, classIds: Set<string>): boolean {
  if (notice.status !== 'published') return false;
  if (typeof notice.expiryDate === 'string' && notice.expiryDate < new Date().toISOString().slice(0, 10)) return false;
  if (notice.audience === 'all' || notice.audience === role || notice.audience === `${role}s`) return true;
  if (notice.audience === 'branch') return sameId(notice.branchId, branchIds);
  if (notice.audience === 'class') return sameId(notice.classId, classIds);
  return false;
}

function getScopedCollections(source: DataMap, sessionUser: SessionUser): DataMap | null {
  if (sessionUser.appRole === 'super_admin') return source;
  const linkedId = sessionUser.linkedRecordId;
  if (!linkedId) return null;
  const teacher = sessionUser.appRole === 'teacher'
    ? list(source, 'teachers').find((item) => item.id === linkedId)
    : undefined;
  const guardian = sessionUser.appRole === 'guardian'
    ? list(source, 'guardians').find((item) => item.id === linkedId)
    : undefined;
  if ((sessionUser.appRole === 'teacher' && !teacher) || (sessionUser.appRole === 'guardian' && !guardian)) return null;
  if (sessionUser.appRole !== 'teacher' && sessionUser.appRole !== 'guardian') return null;

  const role = sessionUser.appRole;
  const teacherClassIds = new Set(Array.isArray(teacher?.assignedClassIds) ? teacher.assignedClassIds.filter((id): id is string => typeof id === 'string') : []);
  const teacherBranchIds = new Set(Array.isArray(teacher?.assignedBranchIds) ? teacher.assignedBranchIds.filter((id): id is string => typeof id === 'string') : []);
  const childIds = new Set(Array.isArray(guardian?.linkedStudentIds) ? guardian.linkedStudentIds.filter((id): id is string => typeof id === 'string') : []);
  if (role === 'guardian' && childIds.size === 0) return null;

  const students = list(source, 'students').filter((item) => role === 'teacher'
    ? teacherClassIds.has(String(item.classId))
    : childIds.has(String(item.id)));
  const classIds = role === 'teacher'
    ? teacherClassIds
    : new Set(students.map((student) => String(student.classId)));
  const branchIds = role === 'teacher'
    ? teacherBranchIds
    : new Set(students.map((student) => String(student.branchId)));

  const allFinance = (source.finance && typeof source.finance === 'object' ? source.finance : {}) as Row;
  const allFeeCategories = Array.isArray(allFinance.feeCategories) ? allFinance.feeCategories as Row[] : [];
  const allFeeRecords = Array.isArray(allFinance.feeRecords) ? allFinance.feeRecords as Row[] : [];
  const ownFeeRecords = allFeeRecords.filter((item) => childIds.has(String(item.studentId)));
  const neededFeeCategories = new Set(ownFeeRecords.flatMap((record) => Array.isArray(record.items)
    ? (record.items as Row[]).map((line) => String(line.categoryId)) : []));
  const scoped: DataMap = {
    branches: list(source, 'branches').filter((item) => branchIds.has(String(item.id))),
    classes: list(source, 'classes').filter((item) => classIds.has(String(item.id))),
    students,
    teachers: role === 'teacher'
      ? list(source, 'teachers').filter((item) => item.id === linkedId)
      : list(source, 'teachers').filter((item) => Array.isArray(item.assignedClassIds) && item.assignedClassIds.some((id) => classIds.has(String(id)))),
    guardians: role === 'guardian' ? list(source, 'guardians').filter((item) => item.id === linkedId) : [],
    guardianRequests: [],
    studentAttendance: list(source, 'studentAttendance').filter((item) => role === 'teacher'
      ? classIds.has(String(item.classId))
      : childIds.has(String(item.studentId))),
    teacherAttendance: role === 'teacher'
      ? list(source, 'teacherAttendance').filter((item) => item.teacherId === linkedId)
      : [],
    dailyReports: list(source, 'dailyReports').filter((item) => classIds.has(String(item.classId))),
    homeworkCompletions: list(source, 'homeworkCompletions').filter((item) => role === 'teacher'
      ? classIds.has(String(students.find((student) => student.id === item.studentId)?.classId))
      : childIds.has(String(item.studentId))),
    exams: list(source, 'exams').filter((item) => Array.isArray(item.classIds) && item.classIds.some((id) => classIds.has(String(id)))),
    examResults: list(source, 'examResults').filter((item) => role === 'teacher'
      ? classIds.has(String(item.classId))
      : childIds.has(String(item.studentId))),
    notices: list(source, 'notices').filter((item) => visibleNotice(item, role, branchIds, classIds)),
    activities: list(source, 'activities').filter((item) => item.actorRole === role),
    settings: source.settings ?? {},
    finance: role === 'guardian' ? {
      ...EMPTY_FINANCE,
      feeCategories: allFeeCategories.filter((item) => neededFeeCategories.has(String(item.id))),
      feeRecords: ownFeeRecords,
      feePayments: Array.isArray(allFinance.feePayments)
        ? (allFinance.feePayments as Row[]).filter((item) => childIds.has(String(item.studentId)))
        : [],
    } : EMPTY_FINANCE,
    readNoticeIds: [],
  };
  return scoped;
}

async function loadAllCollections() {
  const rows = await db.select({ collection: institutionRecord.collection, data: institutionRecord.data, revision: institutionRecord.revision })
    .from(institutionRecord);
  const collections: DataMap = Object.fromEntries(rows.map((row) => [row.collection, row.data]));
  const revisions = Object.fromEntries(rows.map((row) => [row.collection, row.revision]));
  return { rows, collections, revisions };
}

async function guardianRequests() {
  const people = await db.select({
    id: userTable.id, name: userTable.name, phoneNumber: userTable.phoneNumber, username: userTable.username,
    appRole: userTable.appRole,
    accountStatus: userTable.accountStatus, linkedRecordId: userTable.linkedRecordId,
    createdAt: userTable.createdAt, updatedAt: userTable.updatedAt,
  }).from(userTable).where(inArray(userTable.appRole, ['guardian', 'teacher']));
  return people.filter((person) => person.username && person.phoneNumber).map((person) => ({
    id: person.id,
    authUserId: person.id,
    fullName: person.name,
    mobileNumber: person.phoneNumber ?? '',
    username: person.username ?? '',
    appRole: person.appRole as 'guardian' | 'teacher',
    requestedAt: person.createdAt.toISOString().slice(0, 10),
    status: person.accountStatus === 'active' ? 'approved' : person.accountStatus === 'rejected' ? 'rejected' : 'pending_approval',
    reviewedAt: person.accountStatus === 'active' || person.accountStatus === 'rejected' ? person.updatedAt.toISOString().slice(0, 10) : undefined,
    guardianId: person.appRole === 'guardian' ? person.linkedRecordId ?? undefined : undefined,
    teacherId: person.appRole === 'teacher' ? person.linkedRecordId ?? undefined : undefined,
  }));
}

export async function GET(request: Request) {
  const sessionUser = await getActiveUser(request);
  if (!sessionUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { collections: allCollections, revisions } = await loadAllCollections();
  if (sessionUser.appRole === 'super_admin') allCollections.guardianRequests = await guardianRequests();
  const collections = getScopedCollections(allCollections, sessionUser);
  if (!collections) return NextResponse.json({ error: 'Your account has not been linked to an active institutional profile.' }, { status: 403 });
  return NextResponse.json({ collections, revisions }, { headers: { 'Cache-Control': 'private, no-store' } });
}

function validateTeacherGps(item: Row, settings: Row): Row | null {
  if (item.source !== 'self_gps' || typeof settings.geofence !== 'object' || !settings.geofence) return null;
  const next = { ...item };
  for (const key of ['checkInGps', 'checkOutGps']) {
    const value = item[key];
    if (!value) continue;
    if (typeof value !== 'object') return null;
    const gps = value as Row;
    const capturedAt = typeof gps.capturedAt === 'string' ? new Date(gps.capturedAt) : new Date(NaN);
    if (!Number.isFinite(capturedAt.getTime()) || Math.abs(Date.now() - capturedAt.getTime()) > 10 * 60 * 1000) return null;
    const result = validateGeofence({
      latitude: Number(gps.latitude), longitude: Number(gps.longitude),
      accuracyMeters: Number(gps.accuracyMeters), capturedAt: gps.capturedAt as string,
    }, settings.geofence as Parameters<typeof validateGeofence>[1]);
    if (!result.ok) return null;
    next[key] = { ...gps, distanceMeters: result.distanceMeters };
  }
  if (!next.checkInGps && !next.checkOutGps) return null;
  next.validationStatus = 'verified_inside';
  return next;
}

function mergeTeacherExamResults(incoming: Row[], oldRows: Row[], collections: DataMap, teacherId: string, classIds: Set<string>): Row[] | null {
  const exams = new Map(list(collections, 'exams').map((item) => [String(item.id), item as unknown as Exam]));
  const students = new Map(list(collections, 'students').map((item) => [String(item.id), item]));
  const gradeScaleValue = (collections.settings as Row | undefined)?.gradeScale;
  const gradeScale = Array.isArray(gradeScaleValue) ? gradeScaleValue as Parameters<typeof computeExamResultMetrics>[2] : DEFAULT_GRADE_SCALE;
  const updates: Row[] = [];

  for (const row of incoming) {
    const exam = exams.get(String(row.examId));
    const student = students.get(String(row.studentId));
    if (!exam || !student || !classIds.has(String(student.classId)) || row.classId !== student.classId ||
        !exam.classIds.includes(String(student.classId))) return null;
    const assigned = getExamSubjectConfigs(exam).filter((item) => item.assignedTeacherId === teacherId);
    if (assigned.length === 0 || !Array.isArray(row.scores)) return null;
    const old = oldRows.find((item) => item.examId === row.examId && item.studentId === row.studentId) as unknown as ExamResult | undefined;
    const oldScores = old?.scores ?? [];
    const incomingScores = row.scores as SubjectScore[];
    const nextScores: SubjectScore[] = [];

    for (const config of getExamSubjectConfigs(exam)) {
      const previous = oldScores.find((score) => score.subjectId === config.id || score.subject.bn === config.name.bn);
      const submitted = incomingScores.find((score) => score.subjectId === config.id || score.subject.bn === config.name.bn);
      if (config.assignedTeacherId !== teacherId) {
        if (submitted && previous && (submitted.obtained !== previous.obtained || submitted.submissionStatus !== previous.submissionStatus || submitted.isAbsent !== previous.isAbsent)) return null;
        if (previous) nextScores.push(previous);
        else nextScores.push({ subjectId: config.id, subject: config.name, obtained: 0, total: config.fullMarks, passMarks: config.passMarks, submissionStatus: 'draft' });
        continue;
      }
      if (!submitted) {
        if (previous) nextScores.push(previous);
        else nextScores.push({ subjectId: config.id, subject: config.name, obtained: 0, total: config.fullMarks, passMarks: config.passMarks, submissionStatus: 'draft', updatedByTeacherId: teacherId });
        continue;
      }
      if (!Number.isFinite(submitted.obtained) || submitted.obtained < 0 || submitted.obtained > config.fullMarks ||
          !['draft', 'submitted'].includes(String(submitted.submissionStatus))) return null;
      nextScores.push({
        subjectId: config.id, subject: config.name, obtained: submitted.obtained,
        total: config.fullMarks, passMarks: config.passMarks,
        isAbsent: Boolean(submitted.isAbsent),
        submissionStatus: submitted.submissionStatus,
        updatedByTeacherId: teacherId,
      });
    }
    const metrics = computeExamResultMetrics(nextScores, exam, gradeScale);
    const record: ExamResult = {
      id: old?.id ?? (typeof row.id === 'string' ? row.id : `result-${exam.id}-${student.id}`),
      examId: exam.id,
      studentId: String(student.id),
      classId: String(student.classId),
      branchId: String(student.branchId),
      scores: metrics.evaluatedScores,
      totalObtained: metrics.totalObtained,
      totalPossible: metrics.totalPossible,
      percentage: metrics.percentage,
      gpa: metrics.gpa,
      grade: metrics.grade,
      isPassed: metrics.isPassed,
      hasAbsent: metrics.hasAbsent,
      isComplete: metrics.isComplete,
      submissionStatus: metrics.evaluatedScores.every((score) => score.submissionStatus === 'submitted') ? 'submitted' : 'draft',
      meritPosition: old?.meritPosition ?? 0,
      branchMeritPosition: old?.branchMeritPosition,
      remarks: old?.remarks ?? { bn: '', en: '' },
    };
    updates.push(record as unknown as Row);
  }

  const updateIds = new Set(updates.map((item) => `${item.examId}:${item.studentId}`));
  return recalculateAllExamMeritRanks([
    ...oldRows.filter((item) => !updateIds.has(`${item.examId}:${item.studentId}`)),
    ...updates,
  ] as unknown as ExamResult[]) as unknown as Row[];
}

export async function PUT(request: Request) {
  const sessionUser = await getActiveUser(request);
  if (!sessionUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const input = body as { collection?: unknown; data?: unknown; revision?: unknown };
  if (typeof input.collection !== 'string' || !COLLECTIONS.has(input.collection)) return NextResponse.json({ error: 'Unknown collection' }, { status: 400 });
  if (!Number.isSafeInteger(input.revision) || (input.revision as number) < 0) return NextResponse.json({ error: 'Invalid revision' }, { status: 400 });
  if (input.data === undefined || input.data === null || typeof input.data !== 'object') return NextResponse.json({ error: 'Invalid data' }, { status: 400 });
  const serialized = JSON.stringify(input.data);
  if (new TextEncoder().encode(serialized).byteLength > 1_000_000) return NextResponse.json({ error: 'Collection exceeds 1 MB' }, { status: 413 });

  const expectedRevision = input.revision as number;
  if (sessionUser.appRole === 'super_admin' && input.collection === 'guardianRequests') {
    if (!Array.isArray(input.data)) return NextResponse.json({ error: 'Invalid guardian requests' }, { status: 400 });
    const { collections } = await loadAllCollections();
    for (const requestItem of input.data) {
      if (!requestItem || typeof requestItem !== 'object') continue;
      const item = requestItem as Row;
      if (typeof item.authUserId !== 'string' || !['approved', 'rejected', 'pending_approval'].includes(String(item.status))) continue;
      const [target] = await db.select({ appRole: userTable.appRole }).from(userTable).where(eq(userTable.id, item.authUserId)).limit(1);
      if (!target || !['guardian', 'teacher'].includes(target.appRole)) continue;
      const accountStatus = item.status === 'approved' ? 'active' : item.status === 'rejected' ? 'rejected' : 'pending_approval';
      let linkedRecordId: string | null = null;
      if (accountStatus === 'active' && target.appRole === 'guardian') {
        const guardianId = typeof item.guardianId === 'string' ? item.guardianId : '';
        if (!list(collections, 'guardians').some((guardian) => guardian.id === guardianId)) continue;
        linkedRecordId = guardianId;
      } else if (accountStatus === 'active' && target.appRole === 'teacher') {
        const teacherId = typeof item.teacherId === 'string' ? item.teacherId : '';
        if (!list(collections, 'teachers').some((teacher) => teacher.id === teacherId)) continue;
        linkedRecordId = teacherId;
      }
      await db.update(userTable).set({ accountStatus, linkedRecordId, updatedAt: new Date() }).where(eq(userTable.id, item.authUserId));
    }
    return NextResponse.json({ revision: expectedRevision + 1 }, { headers: { 'Cache-Control': 'private, no-store' } });
  }

  let nextData = input.data;
  if (sessionUser.appRole !== 'super_admin') {
    if (!Array.isArray(input.data) || !sessionUser.linkedRecordId) return NextResponse.json({ error: 'This account cannot change that data.' }, { status: 403 });
    const { collections } = await loadAllCollections();
    const [record] = await db.select().from(userTable).where(eq(userTable.id, sessionUser.id)).limit(1);
    if (!record) return NextResponse.json({ error: 'Account not found.' }, { status: 401 });

    if (sessionUser.appRole === 'teacher') {
      const profile = list(collections, 'teachers').find((item) => item.id === sessionUser.linkedRecordId);
      const classIds = new Set(Array.isArray(profile?.assignedClassIds) ? profile.assignedClassIds.filter((id): id is string => typeof id === 'string') : []);
      if (input.collection === 'studentAttendance') {
        const incoming = (input.data as Row[]).filter((item) => classIds.has(String(item.classId)));
        if (incoming.length !== (input.data as Row[]).length) return NextResponse.json({ error: 'Attendance is outside your assigned classes.' }, { status: 403 });
        nextData = [...list(collections, input.collection).filter((item) => !classIds.has(String(item.classId))), ...incoming];
      } else if (input.collection === 'dailyReports') {
        const incoming = (input.data as Row[]).filter((item) => item.teacherId === sessionUser.linkedRecordId && classIds.has(String(item.classId)));
        if (incoming.length !== (input.data as Row[]).length) return NextResponse.json({ error: 'Report is outside your assigned classes.' }, { status: 403 });
        nextData = [...list(collections, input.collection).filter((item) => item.teacherId !== sessionUser.linkedRecordId), ...incoming];
      } else if (input.collection === 'teacherAttendance') {
        const incoming = (input.data as Row[]).map((item) => validateTeacherGps(item, (collections.settings as Row | undefined) ?? {}));
        if (incoming.some((item) => !item) || (input.data as Row[]).some((item) => item.teacherId !== sessionUser.linkedRecordId)) return NextResponse.json({ error: 'Teacher attendance could not be verified.' }, { status: 403 });
        nextData = [...list(collections, input.collection).filter((item) => item.teacherId !== sessionUser.linkedRecordId), ...(incoming as Row[])];
      } else if (input.collection === 'examResults') {
        const results = mergeTeacherExamResults(input.data as Row[], list(collections, 'examResults'), collections, sessionUser.linkedRecordId, classIds);
        if (!results) return NextResponse.json({ error: 'Marks include an unassigned subject or invalid score.' }, { status: 403 });
        nextData = results;
      } else {
        return NextResponse.json({ error: 'This account cannot change that data.' }, { status: 403 });
      }
    } else if (sessionUser.appRole === 'guardian' && input.collection === 'homeworkCompletions') {
      const guardian = list(collections, 'guardians').find((item) => item.id === sessionUser.linkedRecordId);
      const childIds = new Set(Array.isArray(guardian?.linkedStudentIds) ? guardian.linkedStudentIds.filter((id): id is string => typeof id === 'string') : []);
      const incoming: Row[] = (input.data as Row[]).map((item) => ({ ...item, updatedByGuardianId: sessionUser.linkedRecordId }));
      if (incoming.some((item) => !childIds.has(String(item.studentId)))) return NextResponse.json({ error: 'Homework is outside your linked children.' }, { status: 403 });
      nextData = [...list(collections, input.collection).filter((item) => !childIds.has(String(item.studentId))), ...incoming];
    } else {
      return NextResponse.json({ error: 'This account cannot change that data.' }, { status: 403 });
    }
  }

  const [saved] = await db.insert(institutionRecord).values({ collection: input.collection, data: nextData, revision: 1, updatedBy: sessionUser.id })
    .onConflictDoUpdate({
      target: institutionRecord.collection,
      set: { data: nextData, revision: sql`${institutionRecord.revision} + 1`, updatedBy: sessionUser.id, updatedAt: new Date() },
      where: eq(institutionRecord.revision, expectedRevision),
    }).returning({ revision: institutionRecord.revision });
  if (!saved) return NextResponse.json({ error: 'Data changed in another session. Reload and try again.' }, { status: 409 });
  return NextResponse.json({ revision: saved.revision }, { headers: { 'Cache-Control': 'private, no-store' } });
}
