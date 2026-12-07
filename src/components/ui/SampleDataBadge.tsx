'use client';

import { AlertTriangle, Database } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { pickText, UI_LABELS } from '@/lib/i18n';

export function SampleDataBadge() {
  const { language } = useApp();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
      <Database className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{pickText(UI_LABELS.sampleDataBadge, language)}</span>
    </span>
  );
}

export function SampleDataBanner() {
  const { language, persistenceError } = useApp();
  if (!persistenceError) return null;
  return (
    <div
      role="alert"
      className="no-print mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-950"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="leading-relaxed">
        {language === 'bn' ? 'ডেটা সার্ভারে সংরক্ষণ হয়নি: ' : 'Data was not saved: '}{persistenceError}
      </p>
    </div>
  );
}
