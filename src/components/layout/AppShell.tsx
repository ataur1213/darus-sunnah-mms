'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  BookOpen,
  Building2,
  CalendarCheck,
  Wallet,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LoaderCircle,
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  ShieldUser,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { NAV_GROUPS, type NavIconKey } from '@/config/navigation';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import { useApp } from '@/context/AppContext';
import { pickText, UI_LABELS } from '@/lib/i18n';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { SampleDataBanner } from '@/components/ui/SampleDataBadge';
import { authClient } from '@/lib/auth-client';

const ICON_MAP: Record<NavIconKey, React.ComponentType<{ className?: string }>> = {
  'layout-dashboard': LayoutDashboard,
  'user-check': UserCheck,
  users: Users,
  'graduation-cap': GraduationCap,
  'book-open': BookOpen,
  'shield-user': ShieldUser,
  'building-2': Building2,
  layers: Layers,
  'clipboard-check': ClipboardCheck,
  'calendar-check': CalendarCheck,
  'file-text': FileText,
  'file-spreadsheet': FileSpreadsheet,
  award: Award,
  megaphone: Megaphone,
  settings: Settings,
  wallet: Wallet,
  'log-in': LogIn,
};

function InstitutionCrest({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dim = size === 'sm' ? 'h-9 w-9' : 'h-10 w-10';
  return (
    <div
      className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-[#0F6E52] text-white shadow-xs ring-2 ring-[#F5B942]/40`}
      aria-hidden="true"
    >
      <BookOpen className="h-5 w-5 text-[#FDE68A]" />
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { language, previewRole, settings, isDataLoaded } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAuthPage = pathname === '/login';

  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-[#F4F6F3] text-[#16211D]">
        <header className="border-b border-[#E2E7E1] bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-3 min-w-0">
              <InstitutionCrest size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#16211D] sm:text-base">
                  {pickText(settings.name, language)}
                </p>
                <p className="text-xs text-[#55665F]">
                  {pickText(settings.shortName, language)}
                </p>
              </div>
            </Link>
            <LanguageSwitch />
          </div>
        </header>
        <main>{children}</main>
      </div>
    );
  }

  const roleDef = ROLE_DEFINITIONS[previewRole];

  if (!isAuthPage && !isDataLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6] text-[#55665F]">
        <LoaderCircle className="h-6 w-6 animate-spin" aria-label={language === 'bn' ? 'ডেটা লোড হচ্ছে' : 'Loading data'} />
      </div>
    );
  }

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="space-y-5 px-3 py-4" aria-label="Main Navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.id}>
          <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-[#6A7B74]">
            {pickText(group.title, language)}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = ICON_MAP[item.icon];
              const isActive =
                pathname === item.href ||
                (item.href !== '/' && pathname.startsWith(`${item.href}/`)) ||
                (pathname === '/' && item.href === '/dashboard/admin');

              const isRoleMatch = item.roles.includes(previewRole);

              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={`flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#0F6E52] text-white shadow-2xs'
                        : isRoleMatch
                          ? 'text-[#22332D] hover:bg-[#EAF2ED] hover:text-[#0F6E52]'
                          : 'text-[#73847D] hover:bg-slate-100 hover:text-[#22332D]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{pickText(item.label, language)}</span>
                    </span>
                    {!isRoleMatch && !isActive ? (
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-normal text-slate-500">
                        {language === 'bn' ? 'অন্য ভূমিকা' : 'Other'}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8F6]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#E2E7E1] lg:bg-white">
        <div className="border-b border-[#E2E7E1] px-4 py-4">
          <Link href="/" className="flex items-center gap-3">
            <InstitutionCrest />
            <div className="min-w-0">
              <p className="line-clamp-2 text-sm font-bold leading-snug text-[#16211D]">
                {pickText(settings.name, language)}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#0F6E52]">
                {pickText(settings.shortName, language)}
              </p>
            </div>
          </Link>

          <div className="mt-4 rounded-xl border border-[#E2E7E1] bg-[#F7F8F6] px-3 py-2.5 text-xs font-semibold text-[#55665F]">{pickText(roleDef.label, language)}</div>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

        <div className="border-t border-[#E2E7E1] bg-[#FAFBF9] p-3 text-xs text-[#55665F]">
          <p className="font-semibold text-[#16211D]">
            {pickText(roleDef.label, language)}
          </p>
          <p className="mt-0.5 leading-relaxed">
            {pickText(roleDef.capabilities.scopeNote, language)}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/40"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-80 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E7E1] px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <InstitutionCrest size="sm" />
                <span className="truncate text-sm font-bold text-[#16211D]">
                  {pickText(settings.shortName, language)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={pickText(UI_LABELS.close, language)}
                className="rounded-lg p-1.5 text-[#55665F] hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-[#E2E7E1] bg-[#F7F8F6] px-4 py-3 text-xs font-semibold text-[#55665F]">{pickText(roleDef.label, language)}</div>

            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(() => setMobileMenuOpen(false))}
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 border-b border-[#E2E7E1] bg-white/95 backdrop-blur-xs">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4DDD5] bg-white text-[#16211D] hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#16211D] lg:hidden">
                  {pickText(settings.name, language)}
                </p>
                <div className="hidden items-center gap-2 lg:flex">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#0F6E52]">
                    {pickText(roleDef.label, language)}
                  </span>
                  <span className="text-xs text-[#55665F]">
                    {pickText(settings.address, language)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/login"
                onClick={async (event) => {
                  event.preventDefault();
                  await authClient.signOut();
                  router.replace('/login');
                  router.refresh();
                }}
                className="hidden items-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-white px-3 py-1.5 text-xs font-semibold text-[#16211D] transition-colors hover:bg-slate-50 sm:inline-flex"
              >
                <LogOut className="h-3.5 w-3.5 text-[#0F6E52]" />
                <span>{language === 'bn' ? 'লগআউট' : 'Sign out'}</span>
              </Link>
              <LanguageSwitch />
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:pb-10">
          <SampleDataBanner />
          {children}
        </main>

        {/* Mobile Bottom Quick Nav */}
        <nav
          aria-label="Mobile quick navigation"
          className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E7E1] bg-white/95 backdrop-blur-xs md:hidden"
        >
          <div className="grid grid-cols-5">
            <Link
              href={roleDef.dashboardPath}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                pathname === '/' || pathname.startsWith('/dashboard')
                  ? 'text-[#0F6E52]'
                  : 'text-[#55665F]'
              }`}
            >
              <LayoutDashboard className="h-5 w-5" />
              <span>{language === 'bn' ? 'হোম' : 'Home'}</span>
            </Link>
            <Link
              href="/students"
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                pathname.startsWith('/students') ? 'text-[#0F6E52]' : 'text-[#55665F]'
              }`}
            >
              <GraduationCap className="h-5 w-5" />
              <span>{language === 'bn' ? 'শিক্ষার্থী' : 'Students'}</span>
            </Link>
            <Link
              href="/attendance/students"
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                pathname.startsWith('/attendance') ? 'text-[#0F6E52]' : 'text-[#55665F]'
              }`}
            >
              <ClipboardCheck className="h-5 w-5" />
              <span>{language === 'bn' ? 'হাজিরা' : 'Attend'}</span>
            </Link>
            <Link
              href="/notices"
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                pathname.startsWith('/notices') ? 'text-[#0F6E52]' : 'text-[#55665F]'
              }`}
            >
              <Megaphone className="h-5 w-5" />
              <span>{language === 'bn' ? 'নোটিশ' : 'Notices'}</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-[#55665F]"
            >
              <Menu className="h-5 w-5" />
              <span>{language === 'bn' ? 'মেনু' : 'Menu'}</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
