'use client';

import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'emerald' | 'amber' | 'blue' | 'slate';
}

const TONE_MAP: Record<NonNullable<StatCardProps['tone']>, string> = {
  emerald: 'bg-emerald-50 text-[#0F6E52] border-emerald-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  blue: 'bg-sky-50 text-sky-700 border-sky-100',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function StatCard({ title, value, subtitle, icon: Icon, tone = 'emerald' }: StatCardProps) {
  return (
    <div className="rounded-xl border border-[#E2E7E1] bg-white p-4 shadow-xs transition-colors hover:border-[#C8D3C9] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#55665F] sm:text-sm">{title}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#16211D] tabular-nums sm:text-3xl">
            {value}
          </p>
          {subtitle ? (
            <p className="mt-1 text-xs text-[#64756E]">{subtitle}</p>
          ) : null}
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${TONE_MAP[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
