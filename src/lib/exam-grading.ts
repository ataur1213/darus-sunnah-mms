import type {
  BilingualText,
  Exam,
  ExamResult,
  ExamSubjectConfig,
  ExamType,
  GradeScaleRule,
  SubjectScore,
} from '@/types/domain';

export const DEFAULT_GRADE_SCALE: GradeScaleRule[] = [
  { id: 'gs-aplus', grade: 'A+ (মুমতায)', minPercentage: 80, maxPercentage: 100, gradePoint: 5.0 },
  { id: 'gs-a', grade: 'A (জায়্যিদ জিদ্দান)', minPercentage: 70, maxPercentage: 79.99, gradePoint: 4.0 },
  { id: 'gs-aminus', grade: 'A- (জায়্যিদ)', minPercentage: 60, maxPercentage: 69.99, gradePoint: 3.5 },
  { id: 'gs-b', grade: 'B (মাকবুল)', minPercentage: 50, maxPercentage: 59.99, gradePoint: 3.0 },
  { id: 'gs-c', grade: 'C', minPercentage: 40, maxPercentage: 49.99, gradePoint: 2.0 },
  { id: 'gs-d', grade: 'D', minPercentage: 33, maxPercentage: 39.99, gradePoint: 1.0 },
  { id: 'gs-f', grade: 'F (অকৃতকার্য)', minPercentage: 0, maxPercentage: 32.99, gradePoint: 0.0 },
];

export const EXAM_TYPE_LABELS: Record<ExamType, BilingualText> = {
  first_term: { bn: 'প্রথম সাময়িক পরীক্ষা', en: 'First Term Exam' },
  second_term: { bn: 'দ্বিতীয় সাময়িক পরীক্ষা', en: 'Second Term Exam' },
  annual: { bn: 'বার্ষিক পরীক্ষা', en: 'Annual Exam' },
  monthly: { bn: 'মাসিক মূল্যায়ন', en: 'Monthly Assessment' },
  special: { bn: 'বিশেষ মূল্যায়ন / পরীক্ষা', en: 'Special Examination' },
};

/**
 * Returns the effective subject configuration of an exam.
 * Falls back to the legacy `subjects` array when `subjectConfigs` is absent,
 * so every consumer (marks entry, class sheet, exam cards) resolves the same list.
 */
export function getExamSubjectConfigs(
  exam: Pick<Exam, 'subjects' | 'subjectConfigs' | 'totalMarksPerSubject' | 'passMarks'>
): ExamSubjectConfig[] {
  if (exam.subjectConfigs && exam.subjectConfigs.length > 0) {
    return exam.subjectConfigs;
  }
  return exam.subjects.map((subject, idx) => ({
    id: `subj-${idx}`,
    name: subject,
    fullMarks: exam.totalMarksPerSubject,
    passMarks: exam.passMarks,
  }));
}

export function mapPercentageToGrade(
  percentage: number,
  gradeScale: GradeScaleRule[]
): { grade: string; gradePoint: number } {
  const sorted = [...gradeScale].sort((a, b) => b.minPercentage - a.minPercentage);
  for (const rule of sorted) {
    if (percentage >= rule.minPercentage) {
      return { grade: rule.grade, gradePoint: rule.gradePoint };
    }
  }
  const lowest = sorted[sorted.length - 1];
  return lowest
    ? { grade: lowest.grade, gradePoint: lowest.gradePoint }
    : { grade: 'F', gradePoint: 0 };
}

export function evaluateSubjectScore(
  score: SubjectScore,
  defaultPassMarks: number,
  gradeScale: GradeScaleRule[]
): SubjectScore & { passed: boolean } {
  const passThreshold = score.passMarks ?? defaultPassMarks;
  if (score.isAbsent) {
    return {
      ...score,
      obtained: 0,
      grade: 'Absent',
      gradePoint: 0,
      passed: false,
    };
  }
  const total = score.total > 0 ? score.total : 100;
  const pct = (score.obtained / total) * 100;
  if (score.obtained < passThreshold) {
    return {
      ...score,
      grade: 'F',
      gradePoint: 0,
      passed: false,
    };
  }
  const mapped = mapPercentageToGrade(pct, gradeScale);
  return {
    ...score,
    grade: mapped.grade,
    gradePoint: mapped.gradePoint,
    passed: true,
  };
}

export function computeExamResultMetrics(
  scores: SubjectScore[],
  exam: Pick<Exam, 'passMarks' | 'subjectConfigs' | 'subjects'>,
  gradeScale: GradeScaleRule[]
): {
  evaluatedScores: SubjectScore[];
  totalObtained: number;
  totalPossible: number;
  percentage: number;
  gpa: number;
  grade: string;
  isPassed: boolean;
  hasAbsent: boolean;
  isComplete: boolean;
} {
  const evaluatedScores = scores.map((sc) => evaluateSubjectScore(sc, exam.passMarks, gradeScale));
  const expectedSubjects = exam.subjectConfigs?.length ?? exam.subjects.length;
  const hasAbsent = evaluatedScores.some((s) => Boolean(s.isAbsent));
  const isComplete = evaluatedScores.length >= expectedSubjects && !hasAbsent;

  const totalObtained = evaluatedScores.reduce(
    (sum, s) => sum + (s.isAbsent ? 0 : s.obtained),
    0
  );
  const totalPossible = evaluatedScores.reduce((sum, s) => sum + s.total, 0);
  const percentage =
    totalPossible > 0 ? Number(((totalObtained / totalPossible) * 100).toFixed(1)) : 0;

  const failedAnySubject = evaluatedScores.some((s) => !s.passed);

  if (hasAbsent) {
    return {
      evaluatedScores,
      totalObtained,
      totalPossible,
      percentage,
      gpa: 0,
      grade: 'Absent / F',
      isPassed: false,
      hasAbsent: true,
      isComplete: false,
    };
  }

  if (failedAnySubject || !isComplete) {
    const failRule =
      gradeScale.find((g) => g.gradePoint === 0) ??
      gradeScale[gradeScale.length - 1];
    return {
      evaluatedScores,
      totalObtained,
      totalPossible,
      percentage,
      gpa: 0,
      grade: failRule?.grade ?? 'F',
      isPassed: false,
      hasAbsent: false,
      isComplete,
    };
  }

  const avgGp =
    evaluatedScores.length > 0
      ? Number(
          (
            evaluatedScores.reduce((sum, s) => sum + (s.gradePoint ?? 0), 0) /
            evaluatedScores.length
          ).toFixed(2)
        )
      : 0;
  const overall = mapPercentageToGrade(percentage, gradeScale);

  return {
    evaluatedScores,
    totalObtained,
    totalPossible,
    percentage,
    gpa: avgGp,
    grade: overall.grade,
    isPassed: true,
    hasAbsent: false,
    isComplete: true,
  };
}

/**
 * Assigns standard competition ranks (e.g. 1, 1, 3 for ties) within a cohort.
 * Ineligible students (absent, incomplete, draft, or failed) receive rank 0.
 */
export function assignCohortMeritRanks(items: ExamResult[]): Map<string, number> {
  const ranks = new Map<string, number>();
  const eligible = items.filter((r) => {
    const passed = r.isPassed ?? !r.grade.startsWith('F');
    const absent = r.hasAbsent ?? false;
    const complete = r.isComplete ?? true;
    const submitted = r.submissionStatus !== 'draft';
    return passed && !absent && complete && submitted;
  });

  const sorted = [...eligible].sort((a, b) => {
    if (b.totalObtained !== a.totalObtained) return b.totalObtained - a.totalObtained;
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    return (b.gpa ?? 0) - (a.gpa ?? 0);
  });

  let currentRank = 0;
  let lastTotal = -1;
  let lastPct = -1;

  sorted.forEach((res, idx) => {
    if (res.totalObtained !== lastTotal || res.percentage !== lastPct) {
      currentRank = idx + 1;
      lastTotal = res.totalObtained;
      lastPct = res.percentage;
    }
    ranks.set(res.id, currentRank);
  });

  for (const res of items) {
    if (!ranks.has(res.id)) {
      ranks.set(res.id, 0);
    }
  }

  return ranks;
}

export function recalculateAllExamMeritRanks(results: ExamResult[]): ExamResult[] {
  const byExamClass = new Map<string, ExamResult[]>();
  const byExamBranch = new Map<string, ExamResult[]>();

  for (const r of results) {
    const cKey = `${r.examId}::${r.classId}`;
    const bKey = `${r.examId}::${r.branchId}`;
    byExamClass.set(cKey, [...(byExamClass.get(cKey) ?? []), r]);
    byExamBranch.set(bKey, [...(byExamBranch.get(bKey) ?? []), r]);
  }

  const classRankLookup = new Map<string, number>();
  for (const list of byExamClass.values()) {
    const ranks = assignCohortMeritRanks(list);
    for (const [id, rank] of ranks.entries()) {
      classRankLookup.set(id, rank);
    }
  }

  const branchRankLookup = new Map<string, number>();
  for (const list of byExamBranch.values()) {
    const ranks = assignCohortMeritRanks(list);
    for (const [id, rank] of ranks.entries()) {
      branchRankLookup.set(id, rank);
    }
  }

  return results.map((r) => ({
    ...r,
    meritPosition: classRankLookup.get(r.id) ?? r.meritPosition,
    branchMeritPosition: branchRankLookup.get(r.id) ?? r.meritPosition,
  }));
}
