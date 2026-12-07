'use client';

import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { pickText, UI_LABELS } from '@/lib/i18n';

interface ModalDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function ModalDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-2xl',
}: ModalDrawerProps) {
  const { language } = useApp();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        className={`relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#E2E7E1] bg-white shadow-xl sm:rounded-2xl ${maxWidthClass}`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E7E1] bg-[#FAFBF9] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#16211D]">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-[#55665F]">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={pickText(UI_LABELS.close, language)}
            className="rounded-lg p-1.5 text-[#55665F] transition-colors hover:bg-slate-200/70 hover:text-[#16211D]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
