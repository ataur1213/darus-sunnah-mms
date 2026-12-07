import { Suspense } from 'react';
import { StudentMarksheetView } from '@/components/features/results/StudentMarksheetView';
import { LoadingState } from '@/components/ui/EmptyState';

export default function StudentMarksheetPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <StudentMarksheetView />
    </Suspense>
  );
}
