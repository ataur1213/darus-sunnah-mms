'use client';

import { useState } from 'react';
import { Megaphone, Pause, Play } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { NOTICE_PRIORITY_LABELS, formatDateLocalized, pickText } from '@/lib/i18n';
import { isNoticeLive } from '@/lib/notice';
import type { Notice } from '@/types/domain';

interface NoticeTickerProps {
  /** Role-filtered notices; only published + in-window notices animate here. */
  notices: Notice[];
}

function priorityChipClass(notice: Notice): string {
  if (notice.priority === 'urgent') return 'bg-rose-600 text-white';
  if (notice.priority === 'important') return 'bg-amber-400 text-[#3B2F00]';
  return 'bg-white/20 text-white';
}

/**
 * Scrolling marquee ticker for dashboards.
 * - Shows only live (published + within publish/expiry window) notices.
 * - Urgent/important priorities get highlighted chips.
 * - Pause/Resume toggle; also pauses on hover.
 * - `prefers-reduced-motion` disables the animation via globals.css
 *   and falls back to manual horizontal scrolling.
 */
export function NoticeTicker({ notices }: NoticeTickerProps) {
  const { language } = useApp();
  const [paused, setPaused] = useState(false);

  const liveNotices = notices.filter((notice) => isNoticeLive(notice));

  if (liveNotices.length === 0) return null;

  const durationSeconds = Math.max(24, liveNotices.length * 10);

  const renderCopy = (copyIndex: number) => (
    <div
      className="flex shrink-0 items-center"
      aria-hidden={copyIndex === 1 ? true : undefined}
    >
      {liveNotices.map((notice) => (
        <span key={`${copyIndex}-${notice.id}`} className="flex items-center gap-2.5 px-5">
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${priorityChipClass(notice)}`}
          >
            {pickText(NOTICE_PRIORITY_LABELS[notice.priority], language)}
          </span>
          <span className="whitespace-nowrap text-sm font-medium text-white">
            {pickText(notice.title, language)}
          </span>
          <span className="whitespace-nowrap text-xs text-white/70">
            {formatDateLocalized(notice.publishedDate, language)}
          </span>
          <span className="text-white/40" aria-hidden="true">
            •
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      className="no-print flex items-center gap-3 overflow-hidden rounded-xl border border-[#0B5640] bg-[#0F6E52] px-3 py-2"
      role="region"
      aria-label={language === 'bn' ? 'সর্বশেষ নোটিশ টিকার' : 'Latest notice ticker'}
    >
      <span className="flex shrink-0 items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-white">
        <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
        {language === 'bn' ? 'সর্বশেষ ঘোষণা' : 'Latest'}
      </span>

      <div className="notice-ticker-viewport min-w-0 flex-1 overflow-hidden">
        <div
          className={`notice-ticker-track flex w-max ${paused ? 'notice-ticker-paused' : ''}`}
          style={{ animationDuration: `${durationSeconds}s` }}
        >
          {renderCopy(0)}
          {renderCopy(1)}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setPaused((prev) => !prev)}
        aria-pressed={paused}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-white transition-colors hover:bg-white/25"
      >
        {paused ? (
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {paused
          ? language === 'bn'
            ? 'চালু করুন'
            : 'Resume'
          : language === 'bn'
            ? 'বিরতি'
            : 'Pause'}
      </button>
    </div>
  );
}
