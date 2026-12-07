'use client';

import { Languages } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useApp();

  return (
    <div
      className="inline-flex items-center rounded-lg border border-[#D4DDD5] bg-white p-0.5 shadow-2xs"
      role="group"
      aria-label="Language switcher"
    >
      {!compact ? (
        <span className="hidden items-center px-1.5 text-[#55665F] sm:inline-flex">
          <Languages className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      ) : null}
      <button
        type="button"
        onClick={() => setLanguage('bn')}
        aria-pressed={language === 'bn'}
        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
          language === 'bn'
            ? 'bg-[#0F6E52] text-white'
            : 'text-[#55665F] hover:text-[#16211D]'
        }`}
      >
        বাংলা
      </button>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
          language === 'en'
            ? 'bg-[#0F6E52] text-white'
            : 'text-[#55665F] hover:text-[#16211D]'
        }`}
      >
        EN
      </button>
    </div>
  );
}
