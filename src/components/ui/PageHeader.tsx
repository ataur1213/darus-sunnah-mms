'use client';

import type { ReactNode } from 'react';
import { SampleDataBadge } from '@/components/ui/SampleDataBadge';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  showSampleBadge?: boolean;
}

export function PageHeader({
  title,
  subtitle,
  actions,
  showSampleBadge = true,
}: PageHeaderProps) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-[#E2E7E1] pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold tracking-tight text-[#16211D] sm:text-2xl">
            {title}
          </h1>
          {showSampleBadge ? <SampleDataBadge /> : null}
        </div>
        {subtitle ? (
          <p className="mt-1 text-sm text-[#55665F]">{subtitle}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
