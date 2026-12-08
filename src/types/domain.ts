export type Language = 'bn' | 'en';

export interface BilingualText {
  bn: string;
  en: string;
}

export type UserRole = 'super_admin' | 'teacher' | 'guardian';

export type FeeCategoryKind = 'monthly' | 'admission' | 'exam' | 'residential' | 'other';
export type PaymentMethod = 'cash' | 'bank' | 'mobile_banking' | 'other';
export type AccountEntryType = 'income' | 'expense';
export type FeeRecordStatus = 'paid' | 'partial' | 'unpaid' | 'overdue';

/** All monetary values are stored as integer minor units (poisha). */
export interface FeeCategory {
  id: string;
  name: BilingualText;
  kind: FeeCategoryKind;
  active: boolean;
}

export interface FeeRule {
  id: string;
  categoryId: string;
  branchId: string;
  classId?: string;
  isResidential: boolean;
  amountPoisha: number;
  effectiveFrom: string;
  active: boolean;
}

export interface StudentFeeAdjustment {
  id: string;
  studentId: string;
  amountPoisha: number;
  kind: 'discount' | 'scholarship' | 'waiver' | 'additional';
  reason: string;
  effectiveFrom: string;
  effectiveTo?: string;
  active: boolean;
  auditHistory: { at: string; action: string; amountPoisha: number }[];
}

export interface FeeLineItem {
  categoryId: string;
  label: BilingualText;
  amountPoisha: number;
}

export interface StudentFeeRecord {
  id: string;
  studentId: string;
  month: string;
  branchId: string;
  classId: string;
  isResidential: boolean;
  items: FeeLineItem[];
  adjustmentPoisha: number;
  adjustmentNote?: string;
  totalPoisha: number;
  createdAt: string;
  status: FeeRecordStatus;
  auditHistory: { at: string; action: string; amountPoisha: number }[];
}

export interface FeePayment {
  id: string;
  receiptNo: string;
  feeRecordId: string;
  studentId: string;
  paidAt: string;
  amountPoisha: number;
  method: PaymentMethod;
  reference?: string;
  remarks?: string;
  voidedAt?: string;
  voidReason?: string;
  auditHistory: { at: string; action: string; amountPoisha: number }[];
}

export interface AccountCategory {
  id: string;
  name: BilingualText;
  type: AccountEntryType;
  active: boolean;
}

export interface AccountTransaction {
  id: string;
  categoryId: string;
  type: AccountEntryType;
  date: string;
  amountPoisha: number;
  description: string;
  method: PaymentMethod;
}

export interface FinanceState {
  feeCategories: FeeCategory[];
  feeRules: FeeRule[];
  studentFeeAdjustments: StudentFeeAdjustment[];
  feeRecords: StudentFeeRecord[];
  feePayments: FeePayment[];
  accountCategories: AccountCategory[];
  accountTransactions: AccountTransaction[];
}

export type RecordStatus = 'active' | 'inactive';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

export type NoticeAudience = 'all' | 'teachers' | 'guardians' | 'branch' | 'class';

export type NoticePriority = 'normal' | 'important' | 'urgent';

export type NoticeType = 'general' | 'academic' | 'examination' | 'holiday' | 'emergency';

export type NoticeStatus = 'draft' | 'published' | 'archived';

export interface NoticeAttachment {
  name: string;
  kind: 'pdf' | 'image';
  dataUrl: string;
}

export type ExamStatus = 'upcoming' | 'ongoing' | 'published' | 'archived';

export type ExamType = 'first_term' | 'second_term' | 'annual' | 'monthly' | 'special';

export interface GradeScaleRule {
  id: string;
  grade: string;
  minPercentage: number;
  maxPercentage: number;
  gradePoint: number;
}

export interface Branch {
  id: string;
  code: string;
  name: BilingualText;
  description: BilingualText;
  headTeacherId?: string;
  status: RecordStatus;
  order: number;
}

export interface MadrasaClass {
  id: string;
  branchId: string;
  code: string;
  name: BilingualText;
  capacity: number;
  assignedTeacherId?: string;
  roomNumber?: string;
  status: RecordStatus;
  order: number;
}

export interface StudentAttendanceEntry {
  id: string;
  studentId: string;
  classId: string;
  branchId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  remarks?: BilingualText;
  markedByTeacherId?: string;
}

export type GpsValidationStatus =
  | 'verified_inside'
  | 'rejected_outside'
  | 'manual_override'
  | 'unverified_sample';

export interface GpsLocationSnapshot {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  distanceMeters: number;
  capturedAt: string;
}

export interface TeacherAttendanceAuditEntry {
  id: string;
  timestamp: string;
  actorRole: UserRole;
  actorName: BilingualText;
  previousStatus?: AttendanceStatus;
  newStatus: AttendanceStatus;
  reason: string;
}

export interface TeacherAttendanceEntry {
  id: string;
  teacherId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  remarks?: BilingualText;
  checkInGps?: GpsLocationSnapshot;
  checkOutGps?: GpsLocationSnapshot;
  validationStatus?: GpsValidationStatus;
  source?: 'self_gps' | 'admin_manual';
  manualReason?: string;
  auditHistory?: TeacherAttendanceAuditEntry[];
}

export interface ProfileDocument {
  id: string;
  title: BilingualText;
  category: 'birth_certificate' | 'nid' | 'academic_tc' | 'photo' | 'other';
  fileName: string;
  fileSizeKb?: number;
  uploadedAt: string;
  previewUrl?: string;
}

export interface PreviousInstitutionInfo {
  name: BilingualText;
  lastClass: BilingualText;
  notes?: BilingualText;
}

export interface Student {
  id: string;
  studentCode?: string;
  admissionNo: string;
  name: BilingualText;
  photoUrl?: string;
  avatarInitials: string;
  avatarColor: string;
  branchId: string;
  classId: string;
  department?: BilingualText;
  rollNumber: number;
  admissionDate: string;
  dateOfBirth: string;
  gender?: 'male' | 'female';
  isResidential: boolean;
  isOrphanSupported: boolean;
  address: BilingualText;
  fatherName: BilingualText;
  motherName: BilingualText;
  guardianId: string;
  guardianContact: string;
  previousInstitution?: PreviousInstitutionInfo;
  documents?: ProfileDocument[];
  status: RecordStatus;
  archivedReason?: BilingualText;
  archivedDate?: string;
  bloodGroup?: string;
}

export interface TeacherSalaryInfo {
  basicSalary: number;
  allowance: number;
  paymentMethod: BilingualText;
  accountNote?: string;
}

export interface EmergencyContactInfo {
  name: BilingualText;
  relation: BilingualText;
  phone: string;
}

export interface Teacher {
  id: string;
  employeeCode: string;
  name: BilingualText;
  designation: BilingualText;
  department?: BilingualText;
  photoUrl?: string;
  avatarInitials: string;
  avatarColor: string;
  fatherName?: BilingualText;
  motherName?: BilingualText;
  dateOfBirth?: string;
  nidNumber?: string;
  bloodGroup?: string;
  address?: BilingualText;
  phone: string;
  email: string;
  qualification: BilingualText;
  experience?: BilingualText;
  assignedBranchIds: string[];
  assignedClassIds: string[];
  assignedSubjects?: BilingualText[];
  joiningDate: string;
  salaryInfo?: TeacherSalaryInfo;
  emergencyContact?: EmergencyContactInfo;
  documents?: ProfileDocument[];
  employmentStatus: 'active' | 'on_leave' | 'inactive';
  canManageAttendance: boolean;
}

export type GuardianApprovalStatus = 'pending_approval' | 'approved' | 'rejected';

export interface Guardian {
  id: string;
  name: BilingualText;
  relation: BilingualText;
  phone: string;
  username?: string;
  alternatePhone?: string;
  email?: string;
  occupation: BilingualText;
  address: BilingualText;
  linkedStudentIds: string[];
  status: RecordStatus;
}

export interface GuardianRegistrationRequest {
  id: string;
  authUserId?: string;
  fullName: string;
  mobileNumber: string;
  username: string;
  appRole?: 'guardian' | 'teacher';
  teacherId?: string;
  requestedAt: string;
  status: GuardianApprovalStatus;
  reviewedAt?: string;
  guardianId?: string;
}

export interface HifzLessonDetails {
  sabaq: BilingualText;
  sabaqi: BilingualText;
  manzil: BilingualText;
  memorizationTarget: BilingualText;
  revisionInstructions: BilingualText;
}

export interface DailyWorkReport {
  id: string;
  date: string;
  branchId: string;
  classId: string;
  teacherId: string;
  subject: BilingualText;
  lessonCovered: BilingualText;
  readingTask?: BilingualText;
  writingTask?: BilingualText;
  memorizationTask?: BilingualText;
  homework: BilingualText;
  specialInstructions?: BilingualText;
  hifzDetails?: HifzLessonDetails;
  hifzProgress?: BilingualText;
  studentsPresentCount: number;
  notes?: BilingualText;
}

export type HomeworkTaskKey = 'reading' | 'writing' | 'memorization' | 'homework';

export type HomeworkCompletionStatus = 'completed' | 'partial' | 'pending';

export interface HomeworkTaskCompletion {
  reading: boolean;
  writing: boolean;
  memorization: boolean;
  homework: boolean;
}

export interface HomeworkCompletionRecord {
  id: string;
  reportId: string;
  studentId: string;
  date: string;
  tasks: HomeworkTaskCompletion;
  parentComment?: string;
  updatedAt?: string;
  updatedByGuardianId?: string;
}

export interface ExamSubjectConfig {
  id: string;
  name: BilingualText;
  fullMarks: number;
  passMarks: number;
  assignedTeacherId?: string;
  isHifzComponent?: boolean;
}

export interface Exam {
  id: string;
  title: BilingualText;
  term: BilingualText;
  examType?: ExamType;
  academicYear: string;
  branchId: string;
  classIds: string[];
  startDate: string;
  endDate: string;
  totalMarksPerSubject: number;
  passMarks: number;
  subjects: BilingualText[];
  subjectConfigs?: ExamSubjectConfig[];
  status: ExamStatus;
}

export interface SubjectScore {
  subjectId?: string;
  subject: BilingualText;
  obtained: number;
  total: number;
  passMarks?: number;
  isAbsent?: boolean;
  grade?: string;
  gradePoint?: number;
  submissionStatus?: 'draft' | 'submitted';
  updatedByTeacherId?: string;
}

export interface ExamResult {
  id: string;
  examId: string;
  studentId: string;
  classId: string;
  branchId: string;
  scores: SubjectScore[];
  totalObtained: number;
  totalPossible: number;
  percentage: number;
  gpa?: number;
  grade: string;
  isPassed?: boolean;
  hasAbsent?: boolean;
  isComplete?: boolean;
  submissionStatus?: 'draft' | 'submitted';
  meritPosition: number; // 0 when not eligible (absent/incomplete/fail)
  branchMeritPosition?: number;
  remarks: BilingualText;
}

export interface Notice {
  id: string;
  title: BilingualText;
  body: BilingualText;
  type: NoticeType;
  status: NoticeStatus;
  publishedDate: string;
  expiryDate?: string;
  audience: NoticeAudience;
  branchId?: string;
  classId?: string;
  priority: NoticePriority;
  pinned: boolean;
  attachment?: NoticeAttachment;
  publishedBy: BilingualText;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actorName: BilingualText;
  actorRole: UserRole;
  action: BilingualText;
  category: 'student' | 'guardian' | 'attendance' | 'report' | 'exam' | 'notice' | 'system';
}

export interface GeofenceConfig {
  latitude: number;
  longitude: number;
  allowedRadiusMeters: number;
  maxAcceptableAccuracyMeters: number;
}

export interface InstitutionSettings {
  name: BilingualText;
  shortName: BilingualText;
  address: BilingualText;
  phone: string;
  email: string;
  establishedYear: string;
  academicYear: string;
  defaultLanguage: Language;
  allowPublicRegistration: false;
  guardianSignupRequiresAdminApproval: true;
  enableOrphanCareTracking: boolean;
  enableDailyHifzReport: boolean;
  attendanceCutoffTime: string;
  geofence: GeofenceConfig;
  gradeScale: GradeScaleRule[];
}
