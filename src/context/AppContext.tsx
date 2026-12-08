'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { DEFAULT_INSTITUTION_SETTINGS } from '@/config/institution';
import { authClient } from '@/lib/auth-client';
import { TODAY_ISO } from '@/data/sample-data';
import type {
  ActivityLog,
  AttendanceStatus,
  BilingualText,
  Branch,
  DailyWorkReport,
  Exam,
  ExamResult,
  ExamStatus,
  ExamSubjectConfig,
  ExamType,
  FinanceState,
  GpsLocationSnapshot,
  GpsValidationStatus,
  Guardian,
  GuardianRegistrationRequest,
  HomeworkCompletionRecord,
  HomeworkTaskKey,
  InstitutionSettings,
  Language,
  MadrasaClass,
  Notice,
  NoticeAttachment,
  NoticeAudience,
  NoticePriority,
  NoticeType,
  ProfileDocument,
  Student,
  StudentAttendanceEntry,
  SubjectScore,
  Teacher,
  TeacherAttendanceAuditEntry,
  TeacherAttendanceEntry,
  UserRole,
} from '@/types/domain';
import {
  computeExamResultMetrics,
  recalculateAllExamMeritRanks,
} from '@/lib/exam-grading';

interface NewStudentInput {
  nameBn: string;
  nameEn: string;
  branchId: string;
  classId: string;
  fatherNameBn: string;
  fatherNameEn: string;
  motherNameBn: string;
  motherNameEn: string;
  guardianId: string;
  guardianContact: string;
  addressBn: string;
  addressEn: string;
  dateOfBirth: string;
  isResidential: boolean;
  isOrphanSupported: boolean;
}

interface NewBranchInput {
  code: string;
  nameBn: string;
  nameEn: string;
  descriptionBn: string;
  descriptionEn: string;
}

interface NewClassInput {
  branchId: string;
  code: string;
  nameBn: string;
  nameEn: string;
  capacity: number;
  roomNumber: string;
  assignedTeacherId?: string;
}

interface NewDailyReportInput {
  date: string;
  branchId: string;
  classId: string;
  teacherId: string;
  subjectBn: string;
  subjectEn: string;
  lessonBn: string;
  lessonEn: string;
  readingBn?: string;
  readingEn?: string;
  writingBn?: string;
  writingEn?: string;
  memorizationBn?: string;
  memorizationEn?: string;
  homeworkBn: string;
  homeworkEn: string;
  specialInstructionsBn?: string;
  specialInstructionsEn?: string;
  hifzSabaqBn?: string;
  hifzSabaqiBn?: string;
  hifzManzilBn?: string;
  hifzTargetBn?: string;
  hifzRevisionBn?: string;
  hifzProgressBn?: string;
  hifzProgressEn?: string;
  studentsPresentCount: number;
}

interface NewNoticeInput {
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  type: NoticeType;
  audience: NoticeAudience;
  branchId?: string;
  classId?: string;
  publishDate: string;
  expiryDate?: string;
  priority: NoticePriority;
  pinned: boolean;
  status: 'draft' | 'published';
  attachment?: NoticeAttachment;
}

interface NewExamInput {
  titleBn: string;
  titleEn: string;
  termBn: string;
  termEn: string;
  examType?: ExamType;
  academicYear?: string;
  branchId: string;
  classIds: string[];
  startDate: string;
  endDate: string;
  totalMarksPerSubject: number;
  passMarks: number;
  subjectConfigs?: ExamSubjectConfig[];
}

interface NewGuardianSignupInput {
  fullName: string;
  mobileNumber: string;
  username: string;
}

interface AppContextValue {
  isDataLoaded: boolean;
  persistenceError: string | null;
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  previewRole: UserRole;
  setPreviewRole: (role: UserRole) => void;
  previewTeacherId: string;
  setPreviewTeacherId: (id: string) => void;
  previewGuardianId: string;
  setPreviewGuardianId: (id: string) => void;
  branches: Branch[];
  classes: MadrasaClass[];
  students: Student[];
  teachers: Teacher[];
  guardians: Guardian[];
  guardianRequests: GuardianRegistrationRequest[];
  studentAttendance: StudentAttendanceEntry[];
  teacherAttendance: TeacherAttendanceEntry[];
  dailyReports: DailyWorkReport[];
  homeworkCompletions: HomeworkCompletionRecord[];
  exams: Exam[];
  examResults: ExamResult[];
  notices: Notice[];
  activities: ActivityLog[];
  settings: InstitutionSettings;
  finance: FinanceState;
  updateFinance: (update: (current: FinanceState) => FinanceState) => void;
  admitStudent: (input: NewStudentInput) => Student;
  updateStudent: (studentId: string, patch: Partial<Student>) => void;
  addStudentDocument: (studentId: string, doc: ProfileDocument) => void;
  removeStudentDocument: (studentId: string, docId: string) => void;
  updateTeacher: (teacherId: string, patch: Partial<Teacher>) => void;
  addTeacherDocument: (teacherId: string, doc: ProfileDocument) => void;
  removeTeacherDocument: (teacherId: string, docId: string) => void;
  toggleArchiveStudent: (studentId: string, reason?: BilingualText) => void;
  addBranch: (input: NewBranchInput) => Branch;
  addClass: (input: NewClassInput) => MadrasaClass;
  markStudentAttendance: (studentId: string, date: string, status: AttendanceStatus) => void;
  markTeacherAttendance: (teacherId: string, date: string, status: AttendanceStatus) => void;
  submitTeacherSelfCheckIn: (input: {
    teacherId: string;
    date: string;
    status: AttendanceStatus;
    checkInTime: string;
    gps: GpsLocationSnapshot;
    validationStatus: GpsValidationStatus;
  }) => { ok: boolean; error?: BilingualText };
  submitTeacherSelfCheckOut: (input: {
    teacherId: string;
    date: string;
    checkOutTime: string;
    gps: GpsLocationSnapshot;
  }) => { ok: boolean; error?: BilingualText };
  adminManualTeacherAttendance: (input: {
    teacherId: string;
    date: string;
    status: AttendanceStatus;
    reason: string;
    checkInTime?: string;
    checkOutTime?: string;
  }) => void;
  addDailyReport: (input: NewDailyReportInput) => DailyWorkReport;
  toggleHomeworkTask: (
    reportId: string,
    studentId: string,
    taskKey: HomeworkTaskKey,
    guardianId?: string
  ) => void;
  saveParentHomeworkComment: (
    reportId: string,
    studentId: string,
    comment: string,
    guardianId?: string
  ) => void;
  addNotice: (input: NewNoticeInput) => Notice;
  updateNotice: (noticeId: string, patch: Partial<Omit<Notice, 'id'>>) => void;
  markNoticesRead: (noticeIds: string[]) => void;
  readNoticeIds: string[];
  addExam: (input: NewExamInput) => Exam;
  updateExam: (examId: string, patch: Partial<Exam>) => void;
  setExamStatus: (examId: string, status: ExamStatus) => void;
  upsertStudentExamMarks: (input: {
    examId: string;
    studentId: string;
    subjectScore: SubjectScore;
    submissionStatus: 'draft' | 'submitted';
    remarks?: BilingualText;
  }) => void;
  submitGuardianRegistration: (input: NewGuardianSignupInput) => GuardianRegistrationRequest;
  approveGuardianRequest: (requestId: string) => void;
  approveTeacherRequest: (requestId: string) => void;
  rejectGuardianRequest: (requestId: string) => void;
  linkStudentToGuardian: (guardianId: string, studentId: string) => void;
  updateSettings: (next: Partial<InstitutionSettings>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_STORAGE_KEY = 'ds_mms_lang';
const STORAGE_CHANGE_EVENT = 'ds-mms-storage-change';

const EMPTY_FINANCE_STATE: FinanceState = {
  feeCategories: [], feeRules: [], studentFeeAdjustments: [], feeRecords: [],
  feePayments: [], accountCategories: [], accountTransactions: [],
};

function subscribeToPreference(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(STORAGE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(STORAGE_CHANGE_EVENT, callback);
  };
}

function useStoredValue<T extends string>(
  key: string,
  fallback: T,
  isValid: (val: string | null) => val is T
): [T, (next: T) => void] {
  const value = useSyncExternalStore(
    subscribeToPreference,
    () => {
      try {
        const stored = window.localStorage.getItem(key);
        return isValid(stored) ? stored : fallback;
      } catch {
        return fallback;
      }
    },
    () => fallback
  );

  const setValue = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, next);
        window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
      } catch {
        // Ignore storage errors in restricted contexts
      }
    },
    [key]
  );

  return [value, setValue];
}

function isLanguage(val: string | null): val is Language {
  return val === 'bn' || val === 'en';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { data: authSession, isPending: isAuthPending } = authClient.useSession();
  const authenticatedUserId = authSession?.user.id ?? null;
  const [loadedUserId, setLoadedUserId] = useState<string | null | undefined>(undefined);
  const isDataLoaded = !isAuthPending && loadedUserId === authenticatedUserId;
  const [persistenceError, setPersistenceError] = useState<string | null>(null);
  const [saveGeneration, setSaveGeneration] = useState(0);
  const collectionRevisions = useRef<Record<string, number>>({});
  const lastSavedCollections = useRef<Record<string, string>>({});
  const failedCollectionSaves = useRef<Record<string, string>>({});
  const savesInProgress = useRef(new Set<string>());
  const [language, setLanguage] = useStoredValue<Language>(
    LANG_STORAGE_KEY,
    'bn',
    isLanguage
  );
  const authenticatedRole = authSession?.user.appRole;
  const previewRole: UserRole = authenticatedRole === 'teacher' || authenticatedRole === 'guardian'
    ? authenticatedRole
    : 'super_admin';
  const setPreviewRole = useCallback(() => {}, []);
  const [selectedTeacherId, setPreviewTeacherId] = useState<string>('');
  const [selectedGuardianId, setPreviewGuardianId] = useState<string>('');
  const linkedRecordId = authSession?.user.linkedRecordId ?? '';
  const previewTeacherId = authenticatedRole === 'teacher' ? linkedRecordId : selectedTeacherId;
  const previewGuardianId = authenticatedRole === 'guardian' ? linkedRecordId : selectedGuardianId;

  const [branches, setBranches] = useState<Branch[]>([]);
  const [classes, setClasses] = useState<MadrasaClass[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [guardianRequests, setGuardianRequests] = useState<GuardianRegistrationRequest[]>([]);
  const [studentAttendance, setStudentAttendance] = useState<StudentAttendanceEntry[]>([]);
  const [teacherAttendance, setTeacherAttendance] = useState<TeacherAttendanceEntry[]>([]);
  const [dailyReports, setDailyReports] = useState<DailyWorkReport[]>([]);
  const [homeworkCompletions, setHomeworkCompletions] = useState<HomeworkCompletionRecord[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [readNoticeIds, setReadNoticeIds] = useState<string[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [settings, setSettings] = useState<InstitutionSettings>(DEFAULT_INSTITUTION_SETTINGS);
  const [finance, setFinance] = useState<FinanceState>({
    feeCategories: [], feeRules: [], studentFeeAdjustments: [], feeRecords: [],
    feePayments: [], accountCategories: [], accountTransactions: [],
  });

  useEffect(() => {
    if (isAuthPending) return;
    let cancelled = false;
    const applyCollections = (collections: Record<string, unknown>) => {
      const next = {
        branches: (collections.branches as Branch[] | undefined) ?? [],
        classes: (collections.classes as MadrasaClass[] | undefined) ?? [],
        students: (collections.students as Student[] | undefined) ?? [],
        teachers: (collections.teachers as Teacher[] | undefined) ?? [],
        guardians: (collections.guardians as Guardian[] | undefined) ?? [],
        guardianRequests: (collections.guardianRequests as GuardianRegistrationRequest[] | undefined) ?? [],
        studentAttendance: (collections.studentAttendance as StudentAttendanceEntry[] | undefined) ?? [],
        teacherAttendance: (collections.teacherAttendance as TeacherAttendanceEntry[] | undefined) ?? [],
        dailyReports: (collections.dailyReports as DailyWorkReport[] | undefined) ?? [],
        homeworkCompletions: (collections.homeworkCompletions as HomeworkCompletionRecord[] | undefined) ?? [],
        exams: (collections.exams as Exam[] | undefined) ?? [],
        examResults: (collections.examResults as ExamResult[] | undefined) ?? [],
        notices: (collections.notices as Notice[] | undefined) ?? [],
        activities: (collections.activities as ActivityLog[] | undefined) ?? [],
        settings: (collections.settings as InstitutionSettings | undefined) ?? DEFAULT_INSTITUTION_SETTINGS,
        finance: (collections.finance as FinanceState | undefined) ?? EMPTY_FINANCE_STATE,
        readNoticeIds: (collections.readNoticeIds as string[] | undefined) ?? [],
      };
      setBranches(next.branches);
      setClasses(next.classes);
      setStudents(next.students);
      setTeachers(next.teachers);
      setGuardians(next.guardians);
      setGuardianRequests(next.guardianRequests);
      setStudentAttendance(next.studentAttendance);
      setTeacherAttendance(next.teacherAttendance);
      setDailyReports(next.dailyReports);
      setHomeworkCompletions(next.homeworkCompletions);
      setExams(next.exams);
      setExamResults(next.examResults);
      setNotices(next.notices);
      setActivities(next.activities);
      setSettings(next.settings);
      setFinance(next.finance);
      setReadNoticeIds(next.readNoticeIds);
      lastSavedCollections.current = Object.fromEntries(
        Object.entries(next).map(([key, value]) => [key, JSON.stringify(value)])
      );
      setLoadedUserId(authenticatedUserId);
    };

    if (!authenticatedUserId) {
      collectionRevisions.current = {};
      queueMicrotask(() => setPersistenceError(null));
      applyCollections({});
      return () => { cancelled = true; };
    }

    void fetch('/api/mms-state', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error(response.status === 401 ? 'এই অ্যাকাউন্টে প্রতিষ্ঠানের ডেটা দেখার অনুমতি নেই।' : 'সার্ভার থেকে ডেটা আনা যায়নি।');
        return response.json() as Promise<{ collections: Record<string, unknown>; revisions: Record<string, number> }>;
      })
      .then((result) => {
        if (cancelled) return;
        collectionRevisions.current = result.revisions ?? {};
        setPersistenceError(null);
        applyCollections(result.collections ?? {});
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        collectionRevisions.current = {};
        setPersistenceError(error instanceof Error ? error.message : 'সার্ভারের সাথে সংযোগ হয়নি।');
        applyCollections({});
      });

    return () => { cancelled = true; };
  }, [authenticatedUserId, isAuthPending]);

  useEffect(() => {
    if (!isDataLoaded || !authenticatedUserId) return;
    const collections: Record<string, unknown> = {
      branches, classes, students, teachers, guardians, guardianRequests,
      studentAttendance, teacherAttendance, dailyReports, homeworkCompletions,
      exams, examResults, notices, activities, settings, finance, readNoticeIds,
    };
    const role = authSession?.user.appRole;
    const writable = role === 'super_admin'
      ? new Set(Object.keys(collections))
      : role === 'teacher'
        ? new Set(['studentAttendance', 'teacherAttendance', 'dailyReports', 'examResults'])
        : role === 'guardian'
          ? new Set(['homeworkCompletions'])
          : new Set<string>();

    for (const [collection, data] of Object.entries(collections)) {
      if (!writable.has(collection)) continue;
      const serialized = JSON.stringify(data);
      if (
        serialized === lastSavedCollections.current[collection] ||
        failedCollectionSaves.current[collection] === serialized ||
        savesInProgress.current.has(collection)
      ) continue;
      savesInProgress.current.add(collection);
      void fetch('/api/mms-state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection, data, revision: collectionRevisions.current[collection] ?? 0 }),
      }).then(async (response) => {
        const result = await response.json().catch(() => ({})) as { revision?: number; error?: string };
        if (!response.ok) throw new Error(result.error ?? 'ডেটা সংরক্ষণ করা যায়নি।');
        collectionRevisions.current[collection] = result.revision ?? 0;
        lastSavedCollections.current[collection] = serialized;
        delete failedCollectionSaves.current[collection];
        setPersistenceError(null);
      }).catch((error: unknown) => {
        failedCollectionSaves.current[collection] = serialized;
        setPersistenceError(error instanceof Error ? error.message : 'ডেটা সংরক্ষণ করা যায়নি।');
      }).finally(() => {
        savesInProgress.current.delete(collection);
        setSaveGeneration((current) => current + 1);
      });
    }
  }, [
    isDataLoaded, authenticatedUserId, authSession?.user.appRole, saveGeneration,
    branches, classes, students, teachers, guardians, guardianRequests, studentAttendance,
    teacherAttendance, dailyReports, homeworkCompletions, exams, examResults, notices,
    activities, settings, finance, readNoticeIds,
  ]);

  const updateFinance = useCallback((update: (current: FinanceState) => FinanceState) => {
    if (previewRole !== 'super_admin') return;
    setFinance(update);
  }, [previewRole]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'bn' ? 'en' : 'bn');
  }, [language, setLanguage]);

  const pushActivity = useCallback(
    (action: BilingualText, category: ActivityLog['category'], role: UserRole = 'super_admin') => {
      const actorName: BilingualText =
        role === 'super_admin'
          ? { bn: 'মুহতামিম (সুপার এডমিন)', en: 'Muhtamim (Super Admin)' }
          : role === 'teacher'
            ? { bn: 'দায়িত্বপ্রাপ্ত শিক্ষক', en: 'Assigned Teacher' }
            : { bn: 'অভিভাবক', en: 'Guardian' };

      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          timestamp: 'এইমাত্র / Just now',
          actorName,
          actorRole: role,
          action,
          category,
        },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  const admitStudent = useCallback(
    (input: NewStudentInput): Student => {
      const classStudents = students.filter((s) => s.classId === input.classId);
      const nextRoll = classStudents.length + 1;
      const initials = input.nameBn.trim().slice(0, 2) || 'নত';
      const seq = String(students.length + 1).padStart(3, '0');
      const newStudent: Student = {
        id: `std-${Date.now()}`,
        studentCode: `STU-2026-${seq}`,
        admissionNo: `DS-2026-${seq}`,
        name: {
          bn: input.nameBn.trim(),
          en: input.nameEn.trim() || input.nameBn.trim(),
        },
        avatarInitials: initials,
        avatarColor: '#0F6E52',
        branchId: input.branchId,
        classId: input.classId,
        rollNumber: nextRoll,
        admissionDate: TODAY_ISO,
        dateOfBirth: input.dateOfBirth || '2018-01-01',
        isResidential: input.isResidential,
        isOrphanSupported: input.isOrphanSupported,
        address: {
          bn: input.addressBn.trim(),
          en: input.addressEn.trim() || input.addressBn.trim(),
        },
        fatherName: {
          bn: input.fatherNameBn.trim(),
          en: input.fatherNameEn.trim() || input.fatherNameBn.trim(),
        },
        motherName: {
          bn: input.motherNameBn.trim(),
          en: input.motherNameEn.trim() || input.motherNameBn.trim(),
        },
        guardianId: input.guardianId,
        guardianContact: input.guardianContact.trim(),
        status: 'active',
      };

      setStudents((prev) => [newStudent, ...prev]);
      setGuardians((prev) =>
        prev.map((g) =>
          g.id === input.guardianId
            ? { ...g, linkedStudentIds: [...g.linkedStudentIds, newStudent.id] }
            : g
        )
      );
      pushActivity(
        {
          bn: `নতুন শিক্ষার্থী "${newStudent.name.bn}"-কে নমুনা তালিকায় ভর্তি করা হয়েছে`,
          en: `Admitted sample student "${newStudent.name.en}"`,
        },
        'student'
      );
      return newStudent;
    },
    [pushActivity, students]
  );

  const updateStudent = useCallback(
    (studentId: string, patch: Partial<Student>) => {
      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, ...patch } : s))
      );
      if (patch.guardianId) {
        const nextGuardianId = patch.guardianId;
        setGuardians((prev) =>
          prev.map((g) => {
            const hasStudent = g.linkedStudentIds.includes(studentId);
            if (g.id === nextGuardianId && !hasStudent) {
              return { ...g, linkedStudentIds: [...g.linkedStudentIds, studentId] };
            }
            if (g.id !== nextGuardianId && hasStudent) {
              return {
                ...g,
                linkedStudentIds: g.linkedStudentIds.filter((id) => id !== studentId),
              };
            }
            return g;
          })
        );
      }
      pushActivity(
        {
          bn: 'একজন শিক্ষার্থীর প্রোফাইল তথ্য হালনাগাদ করা হয়েছে',
          en: 'Updated student profile details',
        },
        'student'
      );
    },
    [pushActivity]
  );

  const addStudentDocument = useCallback((studentId: string, doc: ProfileDocument) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId ? { ...s, documents: [doc, ...(s.documents ?? [])] } : s
      )
    );
  }, []);

  const removeStudentDocument = useCallback((studentId: string, docId: string) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? { ...s, documents: (s.documents ?? []).filter((d) => d.id !== docId) }
          : s
      )
    );
  }, []);

  const updateTeacher = useCallback(
    (teacherId: string, patch: Partial<Teacher>) => {
      setTeachers((prev) =>
        prev.map((t) => (t.id === teacherId ? { ...t, ...patch } : t))
      );
      pushActivity(
        {
          bn: 'একজন শিক্ষকের প্রোফাইল তথ্য হালনাগাদ করা হয়েছে',
          en: 'Updated teacher profile details',
        },
        'system'
      );
    },
    [pushActivity]
  );

  const addTeacherDocument = useCallback((teacherId: string, doc: ProfileDocument) => {
    setTeachers((prev) =>
      prev.map((t) =>
        t.id === teacherId ? { ...t, documents: [doc, ...(t.documents ?? [])] } : t
      )
    );
  }, []);

  const removeTeacherDocument = useCallback((teacherId: string, docId: string) => {
    setTeachers((prev) =>
      prev.map((t) =>
        t.id === teacherId
          ? { ...t, documents: (t.documents ?? []).filter((d) => d.id !== docId) }
          : t
      )
    );
  }, []);

  const toggleArchiveStudent = useCallback(
    (studentId: string, reason?: BilingualText) => {
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== studentId) return s;
          const nextStatus = s.status === 'active' ? 'inactive' : 'active';
          return {
            ...s,
            status: nextStatus,
            archivedDate: nextStatus === 'inactive' ? TODAY_ISO : undefined,
            archivedReason:
              nextStatus === 'inactive'
                ? reason ?? {
                    bn: 'প্রশাসনিকভাবে আর্কাইভ করা হয়েছে (ইতিহাস সংরক্ষিত)',
                    en: 'Archived by administrator (history preserved)',
                  }
                : undefined,
          };
        })
      );
      pushActivity(
        {
          bn: 'একজন শিক্ষার্থীর সক্রিয়/আর্কাইভ অবস্থা পরিবর্তন করা হয়েছে',
          en: 'Updated student active/archive status (history preserved)',
        },
        'student'
      );
    },
    [pushActivity]
  );

  const addBranch = useCallback(
    (input: NewBranchInput): Branch => {
      const nextBranch: Branch = {
        id: `branch-${Date.now()}`,
        code: input.code.toUpperCase().trim(),
        name: { bn: input.nameBn.trim(), en: input.nameEn.trim() },
        description: {
          bn: input.descriptionBn.trim(),
          en: input.descriptionEn.trim() || input.descriptionBn.trim(),
        },
        status: 'active',
        order: branches.length + 1,
      };
      setBranches((prev) => [...prev, nextBranch]);
      pushActivity(
        {
          bn: `নতুন বিভাগ "${nextBranch.name.bn}" যোগ করা হয়েছে`,
          en: `Added configurable branch "${nextBranch.name.en}"`,
        },
        'system'
      );
      return nextBranch;
    },
    [branches.length, pushActivity]
  );

  const addClass = useCallback(
    (input: NewClassInput): MadrasaClass => {
      const nextClass: MadrasaClass = {
        id: `cls-${Date.now()}`,
        branchId: input.branchId,
        code: input.code.toUpperCase().trim(),
        name: { bn: input.nameBn.trim(), en: input.nameEn.trim() },
        capacity: input.capacity,
        roomNumber: input.roomNumber.trim(),
        assignedTeacherId: input.assignedTeacherId,
        status: 'active',
        order: classes.length + 1,
      };
      setClasses((prev) => [...prev, nextClass]);
      pushActivity(
        {
          bn: `নতুন শ্রেণি "${nextClass.name.bn}" যোগ করা হয়েছে`,
          en: `Added configurable class "${nextClass.name.en}"`,
        },
        'system'
      );
      return nextClass;
    },
    [classes.length, pushActivity]
  );

  const markStudentAttendance = useCallback(
    (studentId: string, date: string, status: AttendanceStatus) => {
      const student = students.find((s) => s.id === studentId);
      if (!student) return;
      setStudentAttendance((prev) => {
        const idx = prev.findIndex((item) => item.studentId === studentId && item.date === date);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], status };
          return updated;
        }
        return [
          {
            id: `att-${date}-${studentId}`,
            studentId,
            classId: student.classId,
            branchId: student.branchId,
            date,
            status,
          },
          ...prev,
        ];
      });
    },
    [students]
  );

  const markTeacherAttendance = useCallback(
    (teacherId: string, date: string, status: AttendanceStatus) => {
      setTeacherAttendance((prev) => {
        const idx = prev.findIndex((item) => item.teacherId === teacherId && item.date === date);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            status,
            checkInTime:
              status === 'present' || status === 'late'
                ? updated[idx].checkInTime || '08:00'
                : undefined,
          };
          return updated;
        }
        return [
          {
            id: `tatt-${date}-${teacherId}`,
            teacherId,
            date,
            status,
            checkInTime: status === 'present' || status === 'late' ? '08:00' : undefined,
          },
          ...prev,
        ];
      });
    },
    []
  );

  const submitTeacherSelfCheckIn = useCallback(
    (input: {
      teacherId: string;
      date: string;
      status: AttendanceStatus;
      checkInTime: string;
      gps: GpsLocationSnapshot;
      validationStatus: GpsValidationStatus;
    }): { ok: boolean; error?: BilingualText } => {
      const existing = teacherAttendance.find(
        (item) => item.teacherId === input.teacherId && item.date === input.date
      );
      if (existing) {
        return {
          ok: false,
          error: {
            bn: 'আজকের তারিখে ইতোমধ্যে Check-in / হাজিরা সম্পন্ন হয়েছে। একই দিনে একাধিক Check-in করা যাবে না।',
            en: 'Attendance / Check-in is already recorded for today. Multiple check-ins on the same day are not allowed.',
          },
        };
      }

      const teacher = teachers.find((t) => t.id === input.teacherId);
      const auditEntry: TeacherAttendanceAuditEntry = {
        id: `taud-${Date.now()}`,
        timestamp: `${input.date} ${input.checkInTime}`,
        actorRole: 'teacher',
        actorName: teacher?.name ?? { bn: 'শিক্ষক', en: 'Teacher' },
        newStatus: input.status,
        reason: `GPS Geofence Check-in (${input.gps.distanceMeters}m, ±${input.gps.accuracyMeters}m)`,
      };

      const entry: TeacherAttendanceEntry = {
        id: `tatt-${input.date}-${input.teacherId}`,
        teacherId: input.teacherId,
        date: input.date,
        status: input.status,
        checkInTime: input.checkInTime,
        checkInGps: input.gps,
        validationStatus: input.validationStatus,
        source: 'self_gps',
        auditHistory: [auditEntry],
      };

      setTeacherAttendance((prev) => [entry, ...prev]);
      pushActivity(
        {
          bn: `${teacher?.name.bn ?? 'শিক্ষক'} জিপিএস যাচাইসহ Check-in সম্পন্ন করেছেন (${input.gps.distanceMeters} মি.)`,
          en: `${teacher?.name.en ?? 'Teacher'} completed GPS-verified Check-in (${input.gps.distanceMeters}m)`,
        },
        'attendance',
        'teacher'
      );
      return { ok: true };
    },
    [pushActivity, teacherAttendance, teachers]
  );

  const submitTeacherSelfCheckOut = useCallback(
    (input: {
      teacherId: string;
      date: string;
      checkOutTime: string;
      gps: GpsLocationSnapshot;
    }): { ok: boolean; error?: BilingualText } => {
      const existing = teacherAttendance.find(
        (item) => item.teacherId === input.teacherId && item.date === input.date
      );
      if (!existing) {
        return {
          ok: false,
          error: {
            bn: 'আজকের Check-in এখনো পাওয়া যায়নি। আগে Check-in করুন।',
            en: 'No Check-in found for today. Please Check-in first.',
          },
        };
      }
      if (existing.checkOutTime) {
        return {
          ok: false,
          error: {
            bn: 'আজকের Check-out ইতোমধ্যে সম্পন্ন হয়েছে।',
            en: 'Check-out has already been recorded for today.',
          },
        };
      }

      const teacher = teachers.find((t) => t.id === input.teacherId);
      const auditEntry: TeacherAttendanceAuditEntry = {
        id: `taud-${Date.now()}`,
        timestamp: `${input.date} ${input.checkOutTime}`,
        actorRole: 'teacher',
        actorName: teacher?.name ?? { bn: 'শিক্ষক', en: 'Teacher' },
        previousStatus: existing.status,
        newStatus: existing.status,
        reason: `GPS Geofence Check-out (${input.gps.distanceMeters}m, ±${input.gps.accuracyMeters}m)`,
      };

      setTeacherAttendance((prev) =>
        prev.map((item) =>
          item.id === existing.id
            ? {
                ...item,
                checkOutTime: input.checkOutTime,
                checkOutGps: input.gps,
                auditHistory: [...(item.auditHistory ?? []), auditEntry],
              }
            : item
        )
      );
      pushActivity(
        {
          bn: `${teacher?.name.bn ?? 'শিক্ষক'} জিপিএস যাচাইসহ Check-out সম্পন্ন করেছেন`,
          en: `${teacher?.name.en ?? 'Teacher'} completed GPS-verified Check-out`,
        },
        'attendance',
        'teacher'
      );
      return { ok: true };
    },
    [pushActivity, teacherAttendance, teachers]
  );

  const adminManualTeacherAttendance = useCallback(
    (input: {
      teacherId: string;
      date: string;
      status: AttendanceStatus;
      reason: string;
      checkInTime?: string;
      checkOutTime?: string;
    }) => {
      const teacher = teachers.find((t) => t.id === input.teacherId);
      const nowLabel = `${TODAY_ISO} ${new Date().toTimeString().slice(0, 5)}`;

      setTeacherAttendance((prev) => {
        const idx = prev.findIndex(
          (item) => item.teacherId === input.teacherId && item.date === input.date
        );
        if (idx >= 0) {
          const existing = prev[idx];
          const auditEntry: TeacherAttendanceAuditEntry = {
            id: `taud-${Date.now()}`,
            timestamp: nowLabel,
            actorRole: 'super_admin',
            actorName: { bn: 'মুহতামিম (সুপার এডমিন)', en: 'Muhtamim (Super Admin)' },
            previousStatus: existing.status,
            newStatus: input.status,
            reason: input.reason.trim(),
          };
          const updated = [...prev];
          updated[idx] = {
            ...existing,
            status: input.status,
            checkInTime: input.checkInTime?.trim() || existing.checkInTime,
            checkOutTime: input.checkOutTime?.trim() || existing.checkOutTime,
            validationStatus: 'manual_override',
            source: 'admin_manual',
            manualReason: input.reason.trim(),
            remarks: { bn: input.reason.trim(), en: input.reason.trim() },
            auditHistory: [...(existing.auditHistory ?? []), auditEntry],
          };
          return updated;
        }

        const auditEntry: TeacherAttendanceAuditEntry = {
          id: `taud-${Date.now()}`,
          timestamp: nowLabel,
          actorRole: 'super_admin',
          actorName: { bn: 'মুহতামিম (সুপার এডমিন)', en: 'Muhtamim (Super Admin)' },
          newStatus: input.status,
          reason: input.reason.trim(),
        };

        return [
          {
            id: `tatt-${input.date}-${input.teacherId}`,
            teacherId: input.teacherId,
            date: input.date,
            status: input.status,
            checkInTime: input.checkInTime?.trim() || undefined,
            checkOutTime: input.checkOutTime?.trim() || undefined,
            validationStatus: 'manual_override',
            source: 'admin_manual',
            manualReason: input.reason.trim(),
            remarks: { bn: input.reason.trim(), en: input.reason.trim() },
            auditHistory: [auditEntry],
          },
          ...prev,
        ];
      });

      pushActivity(
        {
          bn: `এডমিন ${teacher?.name.bn ?? 'শিক্ষক'}-এর হাজিরা ম্যানুয়ালি হালনাগাদ করেছেন`,
          en: `Admin manually updated attendance for ${teacher?.name.en ?? 'teacher'}`,
        },
        'attendance'
      );
    },
    [pushActivity, teachers]
  );

  const addDailyReport = useCallback(
    (input: NewDailyReportInput): DailyWorkReport => {
      const hasHifzDetails = Boolean(
        input.hifzSabaqBn?.trim() ||
          input.hifzSabaqiBn?.trim() ||
          input.hifzManzilBn?.trim() ||
          input.hifzTargetBn?.trim() ||
          input.hifzRevisionBn?.trim()
      );
      const newReport: DailyWorkReport = {
        id: `rep-${Date.now()}`,
        date: input.date,
        branchId: input.branchId,
        classId: input.classId,
        teacherId: input.teacherId,
        subject: { bn: input.subjectBn.trim(), en: input.subjectEn.trim() || input.subjectBn.trim() },
        lessonCovered: { bn: input.lessonBn.trim(), en: input.lessonEn.trim() || input.lessonBn.trim() },
        readingTask: input.readingBn?.trim()
          ? { bn: input.readingBn.trim(), en: input.readingEn?.trim() || input.readingBn.trim() }
          : undefined,
        writingTask: input.writingBn?.trim()
          ? { bn: input.writingBn.trim(), en: input.writingEn?.trim() || input.writingBn.trim() }
          : undefined,
        memorizationTask: input.memorizationBn?.trim()
          ? {
              bn: input.memorizationBn.trim(),
              en: input.memorizationEn?.trim() || input.memorizationBn.trim(),
            }
          : undefined,
        homework: { bn: input.homeworkBn.trim(), en: input.homeworkEn.trim() || input.homeworkBn.trim() },
        specialInstructions: input.specialInstructionsBn?.trim()
          ? {
              bn: input.specialInstructionsBn.trim(),
              en: input.specialInstructionsEn?.trim() || input.specialInstructionsBn.trim(),
            }
          : undefined,
        hifzDetails: hasHifzDetails
          ? {
              sabaq: { bn: input.hifzSabaqBn?.trim() || '-', en: input.hifzSabaqBn?.trim() || '-' },
              sabaqi: { bn: input.hifzSabaqiBn?.trim() || '-', en: input.hifzSabaqiBn?.trim() || '-' },
              manzil: { bn: input.hifzManzilBn?.trim() || '-', en: input.hifzManzilBn?.trim() || '-' },
              memorizationTarget: {
                bn: input.hifzTargetBn?.trim() || '-',
                en: input.hifzTargetBn?.trim() || '-',
              },
              revisionInstructions: {
                bn: input.hifzRevisionBn?.trim() || '-',
                en: input.hifzRevisionBn?.trim() || '-',
              },
            }
          : undefined,
        hifzProgress: input.hifzProgressBn?.trim()
          ? {
              bn: input.hifzProgressBn.trim(),
              en: input.hifzProgressEn?.trim() || input.hifzProgressBn.trim(),
            }
          : undefined,
        studentsPresentCount: input.studentsPresentCount,
      };
      setDailyReports((prev) => [newReport, ...prev]);
      pushActivity(
        {
          bn: `নতুন দৈনিক পাঠ ও বাড়ির কাজ "${newReport.subject.bn}" প্রকাশিত হয়েছে`,
          en: `Published daily lesson & homework for "${newReport.subject.en}"`,
        },
        'report',
        'teacher'
      );
      return newReport;
    },
    [pushActivity]
  );

  const toggleHomeworkTask = useCallback(
    (reportId: string, studentId: string, taskKey: HomeworkTaskKey, guardianId?: string) => {
      const report = dailyReports.find((r) => r.id === reportId);
      setHomeworkCompletions((prev) => {
        const idx = prev.findIndex(
          (item) => item.reportId === reportId && item.studentId === studentId
        );
        if (idx >= 0) {
          const updated = [...prev];
          const existing = updated[idx];
          updated[idx] = {
            ...existing,
            tasks: {
              ...existing.tasks,
              [taskKey]: !existing.tasks[taskKey],
            },
            updatedAt: TODAY_ISO,
            updatedByGuardianId: guardianId ?? existing.updatedByGuardianId,
          };
          return updated;
        }
        return [
          {
            id: `hwc-${Date.now()}-${studentId}`,
            reportId,
            studentId,
            date: report?.date ?? TODAY_ISO,
            tasks: {
              reading: taskKey === 'reading',
              writing: taskKey === 'writing',
              memorization: taskKey === 'memorization',
              homework: taskKey === 'homework',
            },
            updatedAt: TODAY_ISO,
            updatedByGuardianId: guardianId,
          },
          ...prev,
        ];
      });
    },
    [dailyReports]
  );

  const saveParentHomeworkComment = useCallback(
    (reportId: string, studentId: string, comment: string, guardianId?: string) => {
      const report = dailyReports.find((r) => r.id === reportId);
      setHomeworkCompletions((prev) => {
        const idx = prev.findIndex(
          (item) => item.reportId === reportId && item.studentId === studentId
        );
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            parentComment: comment.trim(),
            updatedAt: TODAY_ISO,
            updatedByGuardianId: guardianId ?? updated[idx].updatedByGuardianId,
          };
          return updated;
        }
        return [
          {
            id: `hwc-${Date.now()}-${studentId}`,
            reportId,
            studentId,
            date: report?.date ?? TODAY_ISO,
            tasks: { reading: false, writing: false, memorization: false, homework: false },
            parentComment: comment.trim(),
            updatedAt: TODAY_ISO,
            updatedByGuardianId: guardianId,
          },
          ...prev,
        ];
      });
      pushActivity(
        {
          bn: 'অভিভাবক সন্তানের দৈনিক বাড়ির কাজের মন্তব্য হালনাগাদ করেছেন',
          en: 'Guardian updated homework completion comment',
        },
        'report',
        'guardian'
      );
    },
    [dailyReports, pushActivity]
  );

  const addNotice = useCallback(
    (input: NewNoticeInput): Notice => {
      const newNotice: Notice = {
        id: `not-${Date.now()}`,
        title: { bn: input.titleBn.trim(), en: input.titleEn.trim() || input.titleBn.trim() },
        body: { bn: input.bodyBn.trim(), en: input.bodyEn.trim() || input.bodyBn.trim() },
        type: input.type,
        status: input.status,
        publishedDate: input.publishDate || TODAY_ISO,
        expiryDate: input.expiryDate?.trim() || undefined,
        audience: input.audience,
        branchId: input.audience === 'branch' ? input.branchId : undefined,
        classId: input.audience === 'class' ? input.classId : undefined,
        priority: input.priority,
        pinned: input.pinned,
        attachment: input.attachment,
        publishedBy: { bn: 'মুহতামিম / সুপার এডমিন', en: 'Muhtamim / Super Admin' },
      };
      setNotices((prev) => [newNotice, ...prev]);
      pushActivity(
        {
          bn:
            newNotice.status === 'published'
              ? `নতুন নোটিশ "${newNotice.title.bn}" প্রকাশিত হয়েছে`
              : `নতুন নোটিশ "${newNotice.title.bn}" খসড়া হিসেবে সংরক্ষিত হয়েছে`,
          en:
            newNotice.status === 'published'
              ? `Published notice "${newNotice.title.en}"`
              : `Saved draft notice "${newNotice.title.en}"`,
        },
        'notice'
      );
      return newNotice;
    },
    [pushActivity]
  );

  const updateNotice = useCallback(
    (noticeId: string, patch: Partial<Omit<Notice, 'id'>>) => {
      setNotices((prev) =>
        prev.map((notice) => (notice.id === noticeId ? { ...notice, ...patch } : notice))
      );
      const statusLabel =
        patch.status === 'published'
          ? { bn: 'প্রকাশিত', en: 'Published' }
          : patch.status === 'archived'
            ? { bn: 'সংরক্ষিত', en: 'Archived' }
            : patch.status === 'draft'
              ? { bn: 'খসড়া', en: 'Draft' }
              : null;
      pushActivity(
        statusLabel
          ? {
              bn: `নোটিশের অবস্থা পরিবর্তন করা হয়েছে (${statusLabel.bn})`,
              en: `Notice status changed to ${statusLabel.en}`,
            }
          : {
              bn: 'নোটিশ সম্পাদনা করা হয়েছে',
              en: 'Notice edited',
            },
        'notice'
      );
    },
    [pushActivity]
  );

  const markNoticesRead = useCallback((noticeIds: string[]) => {
    if (noticeIds.length === 0) return;
    setReadNoticeIds((prev) => {
      const next = new Set(prev);
      noticeIds.forEach((id) => next.add(id));
      return Array.from(next);
    });
  }, []);

  const addExam = useCallback(
    (input: NewExamInput): Exam => {
      const subjectConfigs: ExamSubjectConfig[] =
        input.subjectConfigs && input.subjectConfigs.length > 0
          ? input.subjectConfigs
          : [
              {
                id: `subj-${Date.now()}-1`,
                name: { bn: 'কুরআন ও তাজবিদ', en: 'Quran & Tajweed' },
                fullMarks: input.totalMarksPerSubject,
                passMarks: input.passMarks,
              },
              {
                id: `subj-${Date.now()}-2`,
                name: { bn: 'ইসলামী শিক্ষা', en: 'Islamic Studies' },
                fullMarks: input.totalMarksPerSubject,
                passMarks: input.passMarks,
              },
              {
                id: `subj-${Date.now()}-3`,
                name: { bn: 'সাধারণ বিষয়', en: 'General Studies' },
                fullMarks: input.totalMarksPerSubject,
                passMarks: input.passMarks,
              },
            ];

      const newExam: Exam = {
        id: `exam-${Date.now()}`,
        title: { bn: input.titleBn.trim(), en: input.titleEn.trim() || input.titleBn.trim() },
        term: { bn: input.termBn.trim(), en: input.termEn.trim() || input.termBn.trim() },
        examType: input.examType ?? 'first_term',
        academicYear: input.academicYear?.trim() || settings.academicYear,
        branchId: input.branchId,
        classIds: input.classIds,
        startDate: input.startDate,
        endDate: input.endDate,
        totalMarksPerSubject: input.totalMarksPerSubject,
        passMarks: input.passMarks,
        subjects: subjectConfigs.map((sc) => sc.name),
        subjectConfigs,
        status: 'upcoming',
      };
      setExams((prev) => [newExam, ...prev]);
      pushActivity(
        {
          bn: `নতুন পরীক্ষা "${newExam.title.bn}" যুক্ত হয়েছে`,
          en: `Scheduled exam "${newExam.title.en}"`,
        },
        'exam'
      );
      return newExam;
    },
    [pushActivity, settings.academicYear]
  );

  const updateExam = useCallback(
    (examId: string, patch: Partial<Exam>) => {
      const existingExam = exams.find((ex) => ex.id === examId);
      if (!existingExam) return;

      const nextConfigs = patch.subjectConfigs ?? existingExam.subjectConfigs;
      const mergedExam: Exam = {
        ...existingExam,
        ...patch,
        subjects: nextConfigs
          ? nextConfigs.map((c) => c.name)
          : patch.subjects ?? existingExam.subjects,
      };

      setExams((prev) => prev.map((ex) => (ex.id === examId ? mergedExam : ex)));

      // When the subject structure changes, resync already-entered results so
      // removed subjects / revised full & pass marks never leave stale totals.
      if (patch.subjectConfigs && patch.subjectConfigs.length > 0) {
        setExamResults((prev) => {
          let changed = false;
          const resynced = prev.map((r): ExamResult => {
            if (r.examId !== examId) return r;

            const syncedScores: SubjectScore[] = [];
            let scoreChanged = false;
            for (const sc of r.scores) {
              const cfg = nextConfigs?.find(
                (c) => c.id === sc.subjectId || c.name.bn === sc.subject.bn
              );
              if (!cfg) {
                scoreChanged = true; // subject no longer part of this exam
                continue;
              }
              const obtained = Math.min(sc.obtained, cfg.fullMarks);
              if (
                cfg.fullMarks === sc.total &&
                cfg.passMarks === sc.passMarks &&
                obtained === sc.obtained
              ) {
                syncedScores.push(sc);
                continue;
              }
              scoreChanged = true;
              syncedScores.push({
                ...sc,
                total: cfg.fullMarks,
                passMarks: cfg.passMarks,
                obtained,
              });
            }

            if (!scoreChanged) return r;
            changed = true;

            const metrics = computeExamResultMetrics(
              syncedScores,
              mergedExam,
              settings.gradeScale
            );
            const allSubmitted = metrics.evaluatedScores.every(
              (s) => s.submissionStatus !== 'draft'
            );
            const nextRecord: ExamResult = {
              ...r,
              scores: metrics.evaluatedScores,
              totalObtained: metrics.totalObtained,
              totalPossible: metrics.totalPossible,
              percentage: metrics.percentage,
              gpa: metrics.gpa,
              grade: metrics.grade,
              isPassed: metrics.isPassed,
              hasAbsent: metrics.hasAbsent,
              isComplete: metrics.isComplete,
              submissionStatus: allSubmitted ? 'submitted' : 'draft',
            };
            return nextRecord;
          });
          return changed ? recalculateAllExamMeritRanks(resynced) : prev;
        });
      }

      pushActivity(
        {
          bn: 'একটি পরীক্ষার তথ্য ও বিষয় কাঠামো হালনাগাদ করা হয়েছে',
          en: 'Updated exam configuration and subjects',
        },
        'exam'
      );
    },
    [exams, pushActivity, settings.gradeScale]
  );

  const setExamStatus = useCallback(
    (examId: string, status: ExamStatus) => {
      setExams((prev) =>
        prev.map((ex) => (ex.id === examId ? { ...ex, status } : ex))
      );
      if (status === 'published') {
        setExamResults((prev) => recalculateAllExamMeritRanks(prev));
      }
      pushActivity(
        {
          bn: `পরীক্ষার অবস্থা "${status}"-এ পরিবর্তন করা হয়েছে`,
          en: `Changed exam status to "${status}"`,
        },
        'exam'
      );
    },
    [pushActivity]
  );

  const upsertStudentExamMarks = useCallback(
    (input: {
      examId: string;
      studentId: string;
      subjectScore: SubjectScore;
      submissionStatus: 'draft' | 'submitted';
      remarks?: BilingualText;
    }) => {
      const exam = exams.find((e) => e.id === input.examId);
      const student = students.find((s) => s.id === input.studentId);
      if (!exam || !student) return;

      setExamResults((prev) => {
        const existingIdx = prev.findIndex(
          (r) => r.examId === input.examId && r.studentId === input.studentId
        );

        let nextScores: SubjectScore[];
        if (existingIdx >= 0) {
          const existing = prev[existingIdx];
          const sIdx = existing.scores.findIndex(
            (sc) =>
              (input.subjectScore.subjectId && sc.subjectId === input.subjectScore.subjectId) ||
              sc.subject.bn === input.subjectScore.subject.bn
          );
          nextScores =
            sIdx >= 0
              ? existing.scores.map((sc, i) =>
                  i === sIdx
                    ? { ...input.subjectScore, submissionStatus: input.submissionStatus }
                    : sc
                )
              : [
                  ...existing.scores,
                  { ...input.subjectScore, submissionStatus: input.submissionStatus },
                ];
        } else {
          const configs = exam.subjectConfigs ?? [];
          if (configs.length > 0) {
            nextScores = configs.map((cfg) =>
              cfg.id === input.subjectScore.subjectId || cfg.name.bn === input.subjectScore.subject.bn
                ? { ...input.subjectScore, submissionStatus: input.submissionStatus }
                : {
                    subjectId: cfg.id,
                    subject: cfg.name,
                    obtained: 0,
                    total: cfg.fullMarks,
                    passMarks: cfg.passMarks,
                    submissionStatus: 'draft',
                  }
            );
          } else {
            nextScores = [{ ...input.subjectScore, submissionStatus: input.submissionStatus }];
          }
        }

        const metrics = computeExamResultMetrics(nextScores, exam, settings.gradeScale);
        const allSubmitted = metrics.evaluatedScores.every(
          (s) => s.submissionStatus === 'submitted'
        );
        const overallSubmission: 'draft' | 'submitted' =
          input.submissionStatus === 'submitted' && allSubmitted ? 'submitted' : 'draft';

        const nextRecord: ExamResult = {
          id: existingIdx >= 0 ? prev[existingIdx].id : `res-${Date.now()}-${student.id}`,
          examId: exam.id,
          studentId: student.id,
          classId: student.classId,
          branchId: student.branchId,
          scores: metrics.evaluatedScores,
          totalObtained: metrics.totalObtained,
          totalPossible: metrics.totalPossible,
          percentage: metrics.percentage,
          gpa: metrics.gpa,
          grade: metrics.grade,
          isPassed: metrics.isPassed,
          hasAbsent: metrics.hasAbsent,
          isComplete: metrics.isComplete,
          submissionStatus: overallSubmission,
          meritPosition: 0,
          remarks:
            input.remarks ??
            (existingIdx >= 0
              ? prev[existingIdx].remarks
              : metrics.isPassed
                ? { bn: 'মূল্যায়ন সম্পন্ন', en: 'Evaluation recorded' }
                : { bn: 'পুনরায় মনোযোগ প্রয়োজন', en: 'Needs improvement' }),
        };

        const updatedList =
          existingIdx >= 0
            ? prev.map((r, i) => (i === existingIdx ? nextRecord : r))
            : [nextRecord, ...prev];

        return recalculateAllExamMeritRanks(updatedList);
      });

      pushActivity(
        {
          bn: `${student.name.bn}-এর "${input.subjectScore.subject.bn}" নম্বর ${input.submissionStatus === 'submitted' ? 'দাখিল' : 'খসড়া সংরক্ষণ'} হয়েছে`,
          en: `${input.submissionStatus === 'submitted' ? 'Submitted' : 'Saved draft'} marks for ${student.name.en}`,
        },
        'exam',
        previewRole
      );
    },
    [exams, previewRole, pushActivity, settings.gradeScale, students]
  );

  const submitGuardianRegistration = useCallback(
    (input: NewGuardianSignupInput): GuardianRegistrationRequest => {
      const req: GuardianRegistrationRequest = {
        id: `greq-${Date.now()}`,
        fullName: input.fullName.trim(),
        mobileNumber: input.mobileNumber.trim(),
        username: input.username.trim().toLowerCase(),
        requestedAt: TODAY_ISO,
        status: 'pending_approval',
      };
      setGuardianRequests((prev) => [req, ...prev]);
      pushActivity(
        {
          bn: `অভিভাবক নিবন্ধন আবেদন জমা হয়েছে: "${req.fullName}" (অনুমোদন অপেক্ষমাণ)`,
          en: `New guardian registration pending approval: "${req.fullName}"`,
        },
        'guardian',
        'guardian'
      );
      return req;
    },
    [pushActivity]
  );

  const approveGuardianRequest = useCallback(
    (requestId: string) => {
      const target = guardianRequests.find((r) => r.id === requestId);
      if (!target || target.status !== 'pending_approval' || target.appRole === 'teacher') return;

      const newGuardianId = `grd-${Date.now()}`;
      const newGuardian: Guardian = {
        id: newGuardianId,
        name: { bn: target.fullName, en: target.fullName },
        relation: { bn: 'অভিভাবক', en: 'Guardian' },
        phone: target.mobileNumber,
        username: target.username,
        occupation: { bn: 'এডমিন কর্তৃক অনুমোদিত', en: 'Approved by Admin' },
        address: { bn: 'পরবর্তীতে হালনাগাদযোগ্য', en: 'To be updated' },
        linkedStudentIds: [],
        status: 'active',
      };

      setGuardians((prev) => [newGuardian, ...prev]);
      setGuardianRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: 'approved',
                reviewedAt: TODAY_ISO,
                guardianId: newGuardianId,
              }
            : r
        )
      );
      pushActivity(
        {
          bn: `অভিভাবক অ্যাকাউন্ট "${target.fullName}" অনুমোদিত ও সক্রিয় হয়েছে (সন্তান সংযুক্তি পরবর্তীতে এডমিন করবেন)`,
          en: `Approved guardian "${target.fullName}" (child linking deferred to Admin)`,
        },
        'guardian'
      );
    },
    [guardianRequests, pushActivity]
  );

  const approveTeacherRequest = useCallback(
    (requestId: string) => {
      const target = guardianRequests.find((request) => request.id === requestId);
      if (!target || target.status !== 'pending_approval' || target.appRole !== 'teacher') return;
      const id = target.authUserId ?? target.id;
      const initials = Array.from(target.fullName.trim()).slice(0, 2).join('') || 'শি';
      const teacher: Teacher = {
        id,
        employeeCode: `EMP-${id.slice(0, 6).toUpperCase()}`,
        name: { bn: target.fullName, en: target.fullName },
        designation: { bn: 'শিক্ষক', en: 'Teacher' },
        avatarInitials: initials,
        avatarColor: '#0F6E52',
        phone: target.mobileNumber,
        email: '',
        qualification: { bn: 'তথ্য যোগ করতে হবে', en: 'To be updated' },
        assignedBranchIds: [],
        assignedClassIds: [],
        joiningDate: TODAY_ISO,
        employmentStatus: 'active',
        canManageAttendance: false,
      };
      setTeachers((previous) => previous.some((item) => item.id === id) ? previous : [teacher, ...previous]);
      setGuardianRequests((previous) => previous.map((request) => request.id === requestId
        ? { ...request, status: 'approved', reviewedAt: TODAY_ISO, teacherId: id }
        : request));
      pushActivity(
        { bn: `শিক্ষক আবেদন "${target.fullName}" অনুমোদিত হয়েছে; শ্রেণি বরাদ্দ বাকি`, en: `Approved teacher request "${target.fullName}"; class assignment is still required` },
        'guardian',
        'teacher'
      );
    },
    [guardianRequests, pushActivity]
  );

  const rejectGuardianRequest = useCallback(
    (requestId: string) => {
      const target = guardianRequests.find((r) => r.id === requestId);
      if (!target || target.status !== 'pending_approval') return;
      setGuardianRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? { ...r, status: 'rejected', reviewedAt: TODAY_ISO }
            : r
        )
      );
      pushActivity(
        {
          bn: `অভিভাবক নিবন্ধন আবেদন "${target.fullName}" বাতিল করা হয়েছে`,
          en: `Rejected guardian registration request "${target.fullName}"`,
        },
        'guardian'
      );
    },
    [guardianRequests, pushActivity]
  );

  const linkStudentToGuardian = useCallback(
    (guardianId: string, studentId: string) => {
      setGuardians((prev) =>
        prev.map((g) => {
          if (g.id !== guardianId) return g;
          if (g.linkedStudentIds.includes(studentId)) return g;
          return { ...g, linkedStudentIds: [...g.linkedStudentIds, studentId] };
        })
      );
      pushActivity(
        {
          bn: 'এডমিন কর্তৃক অভিভাবকের সাথে একজন শিক্ষার্থী সংযুক্ত করা হয়েছে',
          en: 'Admin linked a student to an active guardian account',
        },
        'guardian'
      );
    },
    [pushActivity]
  );

  const updateSettings = useCallback(
    (next: Partial<InstitutionSettings>) => {
      setSettings((prev) => ({ ...prev, ...next }));
      pushActivity(
        {
          bn: 'প্রতিষ্ঠানের সেটিংস অস্থায়ীভাবে হালনাগাদ করা হয়েছে',
          en: 'Updated institution settings (preview session)',
        },
        'system'
      );
    },
    [pushActivity]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      isDataLoaded,
      persistenceError,
      language,
      setLanguage,
      toggleLanguage,
      previewRole,
      setPreviewRole,
      previewTeacherId,
      setPreviewTeacherId,
      previewGuardianId,
      setPreviewGuardianId,
      branches,
      classes,
      students,
      teachers,
      guardians,
      guardianRequests,
      studentAttendance,
      teacherAttendance,
      dailyReports,
      homeworkCompletions,
      exams,
      examResults,
      notices,
      activities,
      settings,
      finance,
      updateFinance,
      admitStudent,
      updateStudent,
      addStudentDocument,
      removeStudentDocument,
      updateTeacher,
      addTeacherDocument,
      removeTeacherDocument,
      toggleArchiveStudent,
      addBranch,
      addClass,
      markStudentAttendance,
      markTeacherAttendance,
      submitTeacherSelfCheckIn,
      submitTeacherSelfCheckOut,
      adminManualTeacherAttendance,
      addDailyReport,
      toggleHomeworkTask,
      saveParentHomeworkComment,
      addNotice,
      updateNotice,
      markNoticesRead,
      readNoticeIds,
      addExam,
      updateExam,
      setExamStatus,
      upsertStudentExamMarks,
      submitGuardianRegistration,
      approveGuardianRequest,
      approveTeacherRequest,
      rejectGuardianRequest,
      linkStudentToGuardian,
      updateSettings,
    }),
    [
      isDataLoaded,
      persistenceError,
      activities,
      addBranch,
      addClass,
      addDailyReport,
      addExam,
      addNotice,
      addStudentDocument,
      addTeacherDocument,
      adminManualTeacherAttendance,
      admitStudent,
      approveGuardianRequest,
      approveTeacherRequest,
      branches,
      classes,
      dailyReports,
      examResults,
      exams,
      finance,
      guardianRequests,
      guardians,
      homeworkCompletions,
      language,
      linkStudentToGuardian,
      markNoticesRead,
      markStudentAttendance,
      markTeacherAttendance,
      notices,
      previewGuardianId,
      previewRole,
      previewTeacherId,
      readNoticeIds,
      rejectGuardianRequest,
      removeStudentDocument,
      removeTeacherDocument,
      saveParentHomeworkComment,
      setLanguage,
      setExamStatus,
      setPreviewRole,
      settings,
      studentAttendance,
      students,
      submitGuardianRegistration,
      submitTeacherSelfCheckIn,
      submitTeacherSelfCheckOut,
      teacherAttendance,
      teachers,
      toggleArchiveStudent,
      toggleHomeworkTask,
      toggleLanguage,
      updateSettings,
      updateExam,
      updateNotice,
      updateStudent,
      updateTeacher,
      updateFinance,
      upsertStudentExamMarks,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
