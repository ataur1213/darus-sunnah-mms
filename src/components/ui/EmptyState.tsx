'use client';

import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { pickText, UI_LABELS } from '@/lib/i18n';

export function EmptyState({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { language } = useApp();
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D3DCD4] bg-white px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-base font-semibold text-[#16211D]">
        {title ?? pickText(UI_LABELS.noResultsTitle, language)}
      </h3>
      <p className="mt-1 max-w-md text-sm text-[#55665F]">
        {description ?? pickText(UI_LABELS.noResultsDesc, language)}
      </p>
    </div>
  );
}

export function LoadingState({ label }: { label?: string }) {
  const { language } = useApp();
  return (
    <div className="flex items-center justify-center gap-2.5 rounded-xl border border-[#E2E7E1] bg-white px-6 py-10 text-sm text-[#55665F]">
      <Loader2 className="h-5 w-5 animate-spin text-[#0F6E52]" aria-hidden="true" />
      <span>{label ?? (language === 'bn' ? 'তথ্য লোড হচ্ছে...' : 'Loading data...')}</span>
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
