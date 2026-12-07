import type {
  AttendanceStatus,
  ExamStatus,
  GuardianApprovalStatus,
  NoticeAudience,
  NoticePriority,
  RecordStatus,
  UserRole,
} from '@/types/domain';

/**
 * Planned PostgreSQL + Supabase Auth + RLS schema contract for Phase 02.
 * Mirrors the exact table boundaries required for row-level security.
 */
export interface DatabaseSchema {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: UserRole;
          username: string;
          full_name_bn: string;
          full_name_en: string;
          phone: string | null;
          is_active: boolean;
          created_at: string;
        };
      };
      guardian_registration_requests: {
        Row: {
          id: string;
          full_name: string;
          mobile_number: string;
          username: string;
          status: GuardianApprovalStatus;
          requested_at: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          guardian_id: string | null;
        };
      };
      branches: {
        Row: {
          id: string;
          code: string;
          name_bn: string;
          name_en: string;
          status: RecordStatus;
          display_order: number;
        };
      };
      classes: {
        Row: {
          id: string;
          branch_id: string;
          code: string;
          name_bn: string;
          name_en: string;
          capacity: number;
          status: RecordStatus;
          display_order: number;
        };
      };
      students: {
        Row: {
          id: string;
          admission_no: string;
          name_bn: string;
          name_en: string;
          branch_id: string;
          class_id: string;
          guardian_id: string;
          admission_date: string;
          status: RecordStatus;
          archived_at: string | null;
        };
      };
      guardian_student_links: {
        Row: {
          guardian_id: string;
          student_id: string;
          relationship_bn: string;
          relationship_en: string;
        };
      };
      teacher_assignments: {
        Row: {
          teacher_id: string;
          branch_id: string;
          class_id: string;
          can_mark_attendance: boolean;
        };
      };
      student_attendance: {
        Row: {
          id: string;
          student_id: string;
          class_id: string;
          attendance_date: string;
          status: AttendanceStatus;
          marked_by: string;
        };
      };
      daily_work_reports: {
        Row: {
          id: string;
          report_date: string;
          branch_id: string;
          class_id: string;
          teacher_id: string;
          lesson_bn: string;
          lesson_en: string;
        };
      };
      exams: {
        Row: {
          id: string;
          title_bn: string;
          title_en: string;
          branch_id: string;
          status: ExamStatus;
        };
      };
      notices: {
        Row: {
          id: string;
          title_bn: string;
          title_en: string;
          audience: NoticeAudience;
          priority: NoticePriority;
          pinned: boolean;
          published_at: string;
        };
      };
    };
  };
}
