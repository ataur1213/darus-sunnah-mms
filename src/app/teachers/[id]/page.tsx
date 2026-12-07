import { Suspense } from 'react';
import { TeacherProfileView } from '@/components/features/profiles/TeacherProfileView';
import { LoadingState } from '@/components/ui/EmptyState';

export default function TeacherProfilePage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <TeacherProfileView />
    </Suspense>
  );
}
