import type {
  BilingualText,
  HomeworkCompletionStatus,
  HomeworkTaskCompletion,
  HomeworkTaskKey,
} from '@/types/domain';

export const HOMEWORK_TASK_ORDER: HomeworkTaskKey[] = [
  'reading',
  'writing',
  'memorization',
  'homework',
];

export const HOMEWORK_TASK_LABELS: Record<HomeworkTaskKey, BilingualText> = {
  reading: { bn: 'পড়া', en: 'Reading' },
  writing: { bn: 'লেখা', en: 'Writing' },
  memorization: { bn: 'মুখস্থ', en: 'Memorization' },
  homework: { bn: 'বাড়ির কাজ', en: 'Homework' },
};

export const COMPLETION_STATUS_LABELS: Record<HomeworkCompletionStatus, BilingualText> = {
  completed: { bn: 'সম্পন্ন', en: 'Completed' },
  partial: { bn: 'আংশিক সম্পন্ন', en: 'Partial' },
  pending: { bn: 'বাকি', en: 'Pending' },
};

export const EMPTY_TASKS: HomeworkTaskCompletion = {
  reading: false,
  writing: false,
  memorization: false,
  homework: false,
};

export function getCompletionStatus(tasks?: HomeworkTaskCompletion): HomeworkCompletionStatus {
  if (!tasks) return 'pending';
  const doneCount = HOMEWORK_TASK_ORDER.filter((key) => tasks[key]).length;
  if (doneCount === HOMEWORK_TASK_ORDER.length) return 'completed';
  if (doneCount > 0) return 'partial';
  return 'pending';
}

export function getCompletedTaskCount(tasks?: HomeworkTaskCompletion): number {
  if (!tasks) return 0;
  return HOMEWORK_TASK_ORDER.filter((key) => tasks[key]).length;
}
