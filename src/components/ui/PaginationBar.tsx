'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatNum, pickText, UI_LABELS } from '@/lib/i18n';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

export function PaginationBar({
  currentPage,
  totalPages,
  totalItems,
  onPageChange,
}: PaginationBarProps) {
  const { language } = useApp();

  if (totalItems === 0) return null;

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-[#E2E7E1] pt-3 text-xs text-[#55665F] sm:flex-row sm:text-sm">
      <div>
        {language === 'bn'
          ? `মোট ${formatNum(totalItems, language)}টি রেকর্ড • ${pickText(UI_LABELS.pageOf, language)} ${formatNum(currentPage, language)} / ${formatNum(totalPages, language)}`
          : `Total ${totalItems} records • ${pickText(UI_LABELS.pageOf, language)} ${currentPage} of ${totalPages}`}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D4DDD5] bg-white px-3 py-1.5 font-medium text-[#16211D] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>{pickText(UI_LABELS.previous, language)}</span>
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D4DDD5] bg-white px-3 py-1.5 font-medium text-[#16211D] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>{pickText(UI_LABELS.next, language)}</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
