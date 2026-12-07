import { Suspense } from 'react';
import { StudentProfileView } from '@/components/features/profiles/StudentProfileView';
import { LoadingState } from '@/components/ui/EmptyState';

export default function StudentProfilePage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <StudentProfileView />
    </Suspense>
  );
}
