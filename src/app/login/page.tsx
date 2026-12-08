'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { pickText, UI_LABELS } from '@/lib/i18n';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import type { GuardianRegistrationRequest } from '@/types/domain';
import { authClient, normalizeBangladeshPhone } from '@/lib/auth-client';

type AuthTab = 'signin' | 'guardian_signup';

export default function LoginPage() {
  const router = useRouter();
  const { language, settings } = useApp();
  const [activeTab, setActiveTab] = useState<AuthTab>('signin');

  // Sign In state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  // Forgot Password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetStep, setResetStep] = useState<'phone' | 'otp'>('phone');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');

  // Guardian Registration (5 fields only) state
  const [mobileNumber, setMobileNumber] = useState('');
  const [signupRole, setSignupRole] = useState<'guardian' | 'teacher'>('guardian');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<GuardianRegistrationRequest | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const phoneNumber = normalizeBangladeshPhone(identifier);
    if (!phoneNumber || !password) {
      setFormNotice(language === 'bn' ? 'সঠিক মোবাইল নম্বর ও পাসওয়ার্ড দিন।' : 'Enter a valid mobile number and password.');
      return;
    }
    setFormNotice(null);
    const result = await authClient.signIn.phoneNumber({ phoneNumber, password, rememberMe });
    if (result.error) {
      setFormNotice(language === 'bn' ? 'লগইন করা যায়নি। নম্বর ও পাসওয়ার্ড যাচাই করুন।' : result.error.message || 'Could not sign in. Check the mobile number and password.');
      return;
    }
    const user = result.data?.user;
    if (!user || user.accountStatus !== 'active') {
      await authClient.signOut();
      setFormNotice(language === 'bn' ? 'অ্যাকাউন্টটি প্রশাসকের অনুমোদনের অপেক্ষায় আছে।' : 'This account is waiting for administrator approval.');
      return;
    }
    const destination = user.appRole === 'teacher' ? '/dashboard/teacher' : user.appRole === 'guardian' ? '/dashboard/guardian' : '/dashboard/admin';
    router.replace(destination);
    router.refresh();
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const phoneNumber = normalizeBangladeshPhone(resetIdentifier);
    if (!phoneNumber) {
      setResetNotice(language === 'bn' ? 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন।' : 'Enter a valid Bangladesh mobile number.');
      return;
    }
    if (resetStep === 'phone') {
      const result = await authClient.phoneNumber.requestPasswordReset({ phoneNumber });
      if (result.error) {
        setResetNotice(language === 'bn' ? 'OTP পাঠানো যায়নি। পরে আবার চেষ্টা করুন।' : result.error.message || 'Could not send the OTP. Try again later.');
        return;
      }
      setResetStep('otp');
      setResetNotice(language === 'bn' ? 'নম্বরটি নিবন্ধিত থাকলে SMS-এ OTP পাঠানো হয়েছে।' : 'If the number is registered, an OTP has been sent by SMS.');
      return;
    }
    if (resetOtp.length < 4 || resetNewPassword.length < 8) {
      setResetNotice(language === 'bn' ? 'সঠিক OTP ও অন্তত ৮ অক্ষরের নতুন পাসওয়ার্ড দিন।' : 'Enter the OTP and a new password of at least 8 characters.');
      return;
    }
    const result = await authClient.phoneNumber.resetPassword({ otp: resetOtp, phoneNumber, newPassword: resetNewPassword });
    setResetNotice(result.error
      ? (language === 'bn' ? 'OTP যাচাই হয়নি বা পাসওয়ার্ড বদলানো যায়নি।' : result.error.message || 'OTP was not accepted or the password could not be changed.')
      : (language === 'bn' ? 'পাসওয়ার্ড বদলানো হয়েছে। এখন লগইন করুন।' : 'Password changed. You can now sign in.'));
    if (!result.error) {
      setResetStep('phone');
      setResetOtp('');
      setResetNewPassword('');
    }
  };
  const handleGuardianSignup = async (e: FormEvent) => {
    e.preventDefault();
    setSignupError(null);
    setSubmittedRequest(null);
    const trimmedMobile = mobileNumber.trim();
    const phoneNumber = normalizeBangladeshPhone(trimmedMobile);
    if (!phoneNumber || !signupPassword || !confirmPassword) {
      setSignupError(language === 'bn' ? 'সঠিক মোবাইল নম্বর ও পাসওয়ার্ড দিন।' : 'Enter a valid mobile number and password.');
      return;
    }
    if (signupPassword.length < 8 || signupPassword !== confirmPassword) {
      setSignupError(language === 'bn' ? 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে এবং দুটি পাসওয়ার্ড মিলতে হবে।' : 'Use at least 8 characters and make sure both passwords match.');
      return;
    }
    const digits = phoneNumber.replace(/\D/g, '');
    const normalizedUsername = `m${digits}`;
    const displayName = `${signupRole === 'teacher' ? 'Teacher' : 'Guardian'} ${trimmedMobile}`;
    const response = await fetch('/api/guardian-registration', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber, fullName: displayName, username: normalizedUsername, password: signupPassword, appRole: signupRole }),
    });
    const result = await response.json().catch(() => ({})) as { status?: string; requestId?: string; error?: string };
    if (!response.ok) {
      setSignupError(result.error ?? (language === 'bn' ? 'নিবন্ধন সম্পন্ন হয়নি।' : 'Registration could not be completed.'));
      return;
    }
    setSubmittedRequest({
      id: result.requestId ?? phoneNumber,
      authUserId: result.requestId ?? phoneNumber,
      fullName: displayName,
      mobileNumber: trimmedMobile,
      username: normalizedUsername,
      appRole: signupRole,
      requestedAt: new Date().toISOString().slice(0, 10),
      status: 'pending_approval',
    });
    setMobileNumber('');
    setSignupPassword('');
    setConfirmPassword('');
  };
  return (
    <div className="mx-auto flex min-h-[calc(100vh-65px)] max-w-5xl items-center justify-center px-4 py-8 sm:px-6">
      <div className="grid w-full overflow-hidden rounded-2xl border border-[#DCE4DD] bg-white shadow-sm lg:grid-cols-5">
        {/* Left Institution Branding Panel */}
        <div className="flex flex-col justify-between bg-[#0F6E52] p-6 text-white sm:p-8 lg:col-span-2">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-[#F5B942]/50">
              <BookOpen className="h-6 w-6 text-[#FDE68A]" />
            </div>
            <h1 className="mt-5 text-xl font-bold leading-snug sm:text-2xl">
              {pickText(settings.name, language)}
            </h1>
            <p className="mt-2 text-sm text-emerald-100">
              {language === 'bn'
                ? 'প্রশাসক, শিক্ষক ও অভিভাবকদের জন্য সমন্বিত মাদরাসা ব্যবস্থাপনা পোর্টাল।'
                : 'Integrated Madrasa Management Portal for administrators, teachers, and guardians.'}
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-white/15 pt-5 text-xs text-emerald-50">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
              <p>{pickText(UI_LABELS.publicSignupDisabled, language)}</p>
            </div>
            <p className="text-emerald-100/90">
              {language === 'bn'
                ? 'অভিভাবক নিবন্ধন শেষে আবেদনটি এডমিন অনুমোদনের জন্য অপেক্ষমাণ থাকবে। সন্তান সংযুক্তিকরণ পরবর্তীতে এডমিন সম্পন্ন করবেন।'
                : 'Guardian signups create a Pending Approval request for Admin. Child linking is managed later by Admin.'}
            </p>
            <p className="text-emerald-100/80">
              {pickText(settings.address, language)} • {settings.phone}
            </p>
          </div>
        </div>

        {/* Right Auth Panel */}
        <div className="p-6 sm:p-8 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-[#16211D]">
                {activeTab === 'signin'
                  ? language === 'bn'
                    ? 'পোর্টালে প্রবেশ করুন'
                    : 'Sign In to Portal'
                  : language === 'bn'
                    ? 'অভিভাবক নিবন্ধন আবেদন'
                    : 'Guardian Registration'}
              </h2>
              <p className="mt-0.5 text-xs text-[#55665F]">
                {activeTab === 'signin'
                  ? language === 'bn'
                    ? 'সুপার এডমিন, শিক্ষক অথবা অনুমোদিত অভিভাবক অ্যাকাউন্ট'
                    : 'Super Admin, Teacher, or approved Guardian credentials'
                  : language === 'bn'
                    ? 'নিবন্ধনের পর এডমিন অনুমোদন করলে অ্যাকাউন্ট সক্রিয় হবে'
                    : 'Creates a Pending Approval request for Admin review'}
              </p>
            </div>
          </div>
          <Link href="/setup-admin" className="mt-2 inline-block text-xs font-semibold text-[#0F6E52] hover:underline">
            {language === 'bn' ? 'প্রথম Admin account তৈরি করুন' : 'Set up the first Admin account'}
          </Link>

          {/* Auth Mode Tabs */}
          <div
            className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-[#E2E7E1] bg-[#F7F8F6] p-1"
            role="tablist"
            aria-label={language === 'bn' ? 'অ্যাকাউন্ট প্রবেশ ও নিবন্ধন' : 'Sign In and Guardian Signup'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'signin'}
              onClick={() => setActiveTab('signin')}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'signin'
                  ? 'bg-[#0F6E52] text-white shadow-2xs'
                  : 'text-[#4A5C55] hover:text-[#16211D]'
              }`}
            >
              {language === 'bn' ? 'লগইন (Sign In)' : 'Sign In'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'guardian_signup'}
              onClick={() => setActiveTab('guardian_signup')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'guardian_signup'
                  ? 'bg-[#0F6E52] text-white shadow-2xs'
                  : 'text-[#4A5C55] hover:text-[#16211D]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{language === 'bn' ? 'অভিভাবক নিবন্ধন' : 'Guardian Signup'}</span>
            </button>
          </div>

          {activeTab === 'signin' ? (
            <>
              {formNotice ? (
                <div
                  role="status"
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950"
                >
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <p>{formNotice}</p>
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="login-identifier"
                    className="mb-1.5 block text-sm font-semibold text-[#16211D]"
                  >
                    {language === 'bn' ? 'মোবাইল নম্বর' : 'Mobile number'}
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
                    <input
                      id="login-identifier"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={
                        language === 'bn'
                        ? '017XXXXXXXX'
                          : '+88017XXXXXXXX'
                      }
                      className="w-full rounded-xl border border-[#D4DDD5] bg-white py-2.5 pr-3 pl-10 text-sm text-[#16211D] focus:border-[#0F6E52] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-sm font-semibold text-[#16211D]"
                  >
                    {language === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#D4DDD5] bg-white py-2.5 pr-11 pl-10 text-sm text-[#16211D] focus:border-[#0F6E52] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? language === 'bn'
                            ? 'পাসওয়ার্ড লুকান'
                            : 'Hide password'
                          : language === 'bn'
                            ? 'পাসওয়ার্ড দেখুন'
                            : 'Show password'
                      }
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#55665F] hover:bg-slate-100 hover:text-[#16211D]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#22332D]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#CBD5CE] accent-[#0F6E52]"
                    />
                    <span>{language === 'bn' ? 'আমাকে মনে রাখুন' : 'Remember me'}</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setResetNotice(null);
                      setForgotOpen(true);
                    }}
                    className="font-semibold text-[#0F6E52] hover:underline"
                  >
                    {language === 'bn' ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#0F6E52] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B5640]"
                >
                  {language === 'bn' ? 'লগইন করুন' : 'Sign In'}
                </button>
              </form>
            </>
          ) : (
            <div className="mt-5 space-y-4">
              {/* Approval Workflow Notice (NO Student ID / Admission Code / Child Linking) */}
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-emerald-950">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6E52]" />
                <p>
                  {language === 'bn'
                    ? 'মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে আবেদন করুন; SMS OTP লাগবে না। এডমিন পরিচয় যাচাই করে অনুমোদন ও প্রতিষ্ঠানিক প্রোফাইল যুক্ত করলে লগইন চালু হবে।'
                    : 'Register with a mobile number and password; no SMS OTP is required. Admin must verify you, approve the request, and link an institutional profile before access starts.'}
                </p>
              </div>

              {signupError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900"
                >
                  {signupError}
                </div>
              ) : null}

              {submittedRequest ? (
                <div
                  role="status"
                  className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950"
                >
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-4 w-4 text-amber-700" />
                    <span>
                      {language === 'bn'
                        ? 'আবেদন জমা হয়েছে — এডমিনের অনুমোদন অপেক্ষমাণ (Pending Approval)'
                        : 'Request Submitted — Pending Admin Approval'}
                    </span>
                  </div>
                  <p className="leading-relaxed">
                    {language === 'bn'
                      ? `${submittedRequest.fullName} (@${submittedRequest.username}) এর ${submittedRequest.appRole === 'teacher' ? 'শিক্ষক' : 'অভিভাবক'} আবেদন সংরক্ষিত হয়েছে। এডমিন অনুমোদনের পর একই নম্বর ও পাসওয়ার্ডে লগইন করা যাবে।`
                      : `${submittedRequest.appRole === 'teacher' ? 'Teacher' : 'Guardian'} request for ${submittedRequest.fullName} (@${submittedRequest.username}) is pending Admin approval. After approval, sign in with the same number and password.`}
                  </p>
                  <Link
                    href="/guardians"
                    className="inline-flex items-center gap-1 font-bold text-[#0F6E52] hover:underline"
                  >
                    <span>
                      {language === 'bn'
                        ? (submittedRequest.appRole === 'teacher' ? 'শিক্ষক আবেদন দেখুন' : 'অভিভাবক আবেদন দেখুন')
                        : (submittedRequest.appRole === 'teacher' ? 'Open Teacher Requests' : 'Open Guardian Approvals')}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : null}

              <form onSubmit={handleGuardianSignup} className="space-y-3.5">
                <label className="block text-xs font-semibold text-[#16211D]">
                  {language === 'bn' ? 'অ্যাকাউন্টের ধরন' : 'Account type'}
                  <select value={signupRole} onChange={(event) => setSignupRole(event.target.value as 'guardian' | 'teacher')} className="mt-1 w-full rounded-xl border border-[#D4DDD5] bg-white px-3 py-2.5 text-sm">
                    <option value="guardian">{language === 'bn' ? 'অভিভাবক' : 'Guardian'}</option>
                    <option value="teacher">{language === 'bn' ? 'শিক্ষক' : 'Teacher'}</option>
                  </select>
                </label>
                <div>
                    <label
                      htmlFor="guardian-mobile"
                      className="mb-1 block text-xs font-semibold text-[#16211D]"
                    >
                      {language === 'bn' ? 'মোবাইল নম্বর' : 'Mobile Number'} *
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
                      <input
                        id="guardian-mobile"
                        type="tel"
                        required
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        placeholder="017XX-XXXXXX"
                        className="w-full rounded-xl border border-[#D4DDD5] bg-white py-2.5 pr-3 pl-10 text-sm focus:border-[#0F6E52] focus:outline-none"
                      />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="guardian-password"
                      className="mb-1 block text-xs font-semibold text-[#16211D]"
                    >
                      {language === 'bn' ? 'পাসওয়ার্ড' : 'Password'} *
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
                      <input
                        id="guardian-password"
                        type={showSignupPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-[#D4DDD5] bg-white py-2.5 pr-10 pl-10 text-sm focus:border-[#0F6E52] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword((prev) => !prev)}
                        aria-label={
                          showSignupPassword
                            ? language === 'bn'
                              ? 'পাসওয়ার্ড লুকান'
                              : 'Hide password'
                            : language === 'bn'
                              ? 'পাসওয়ার্ড দেখুন'
                              : 'Show password'
                        }
                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-[#55665F] hover:bg-slate-100"
                      >
                        {showSignupPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="guardian-confirm-password"
                      className="mb-1 block text-xs font-semibold text-[#16211D]"
                    >
                      {language === 'bn' ? 'পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm Password'} *
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
                      <input
                        id="guardian-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-[#D4DDD5] bg-white py-2.5 pr-10 pl-10 text-sm focus:border-[#0F6E52] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? language === 'bn'
                              ? 'নিশ্চিতকরণ পাসওয়ার্ড লুকান'
                              : 'Hide confirm password'
                            : language === 'bn'
                              ? 'নিশ্চিতকরণ পাসওয়ার্ড দেখুন'
                              : 'Show confirm password'
                        }
                        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-[#55665F] hover:bg-slate-100"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#0F6E52] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B5640]"
                >
                  {language === 'bn' ? 'অ্যাকাউন্টের আবেদন জমা দিন' : 'Submit account request'}
                </button>
              </form>
            </div>
          )}

        </div>
      </div>

      {/* Forgot Password UI Modal */}
      <ModalDrawer
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title={language === 'bn' ? 'পাসওয়ার্ড পুনরুদ্ধার' : 'Reset password'}
        subtitle={language === 'bn' ? 'নিবন্ধিত মোবাইল নম্বরে OTP পাঠানো হবে' : 'Send an OTP to your registered mobile number'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          {resetNotice ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
              {resetNotice}
            </div>
          ) : null}
          <div>
            <label htmlFor="forgot-identifier" className="mb-1.5 block text-xs font-semibold text-[#16211D]">
              {language === 'bn' ? 'মোবাইল নম্বর' : 'Mobile number'}
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
              <input id="forgot-identifier" type="tel" required value={resetIdentifier} onChange={(e) => setResetIdentifier(e.target.value)} placeholder="017XXXXXXXX" className="w-full rounded-xl border border-[#D4DDD5] py-2.5 pr-3 pl-9 text-sm" />
            </div>
          </div>
          {resetStep === 'otp' ? (
            <>
              <label className="block text-xs font-semibold text-[#16211D]">{language === 'bn' ? 'SMS OTP' : 'SMS OTP'}
                <input inputMode="numeric" autoComplete="one-time-code" value={resetOtp} onChange={(e) => setResetOtp(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DDD5] px-3 py-2.5 text-sm" required />
              </label>
              <label className="block text-xs font-semibold text-[#16211D]">{language === 'bn' ? 'নতুন পাসওয়ার্ড' : 'New password'}
                <input type="password" autoComplete="new-password" value={resetNewPassword} onChange={(e) => setResetNewPassword(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D4DDD5] px-3 py-2.5 text-sm" minLength={8} required />
              </label>
            </>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="rounded-lg border border-[#D4DDD5] px-4 py-2 text-xs font-semibold text-[#55665F]"
            >
              {pickText(UI_LABELS.close, language)}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0F6E52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5640]"
            >
              {resetStep === 'otp' ? (language === 'bn' ? 'পাসওয়ার্ড বদলান' : 'Reset password') : (language === 'bn' ? 'OTP পাঠান' : 'Send OTP')}
            </button>
          </div>
        </form>
      </ModalDrawer>
    </div>
  );
}
