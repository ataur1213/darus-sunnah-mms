'use client';

import { useState, type FormEvent } from 'react';
import { Award, CheckCircle2, Crosshair, Database, MapPin, ShieldAlert, ShieldCheck, Sliders } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import { getSupabaseEnvConfig } from '@/lib/supabase/config';
import { captureCurrentBrowserGps } from '@/lib/geofence';
import { formatNum, pickText } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import type { GradeScaleRule, UserRole } from '@/types/domain';

export default function SettingsPage() {
  const { language, settings, updateSettings, setLanguage } = useApp();
  const supabaseEnv = getSupabaseEnvConfig();

  const [nameBn, setNameBn] = useState(settings.name.bn);
  const [nameEn, setNameEn] = useState(settings.name.en);
  const [academicYear, setAcademicYear] = useState(settings.academicYear);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [orphanTracking, setOrphanTracking] = useState(settings.enableOrphanCareTracking);
  const [hifzReport, setHifzReport] = useState(settings.enableDailyHifzReport);
  const [geoLat, setGeoLat] = useState(String(settings.geofence.latitude));
  const [geoLng, setGeoLng] = useState(String(settings.geofence.longitude));
  const [geoRadius, setGeoRadius] = useState(settings.geofence.allowedRadiusMeters);
  const [geoMaxAccuracy, setGeoMaxAccuracy] = useState(
    settings.geofence.maxAcceptableAccuracyMeters
  );
  const [geoDetectStatus, setGeoDetectStatus] = useState<string | null>(null);
  const [geoDetecting, setGeoDetecting] = useState(false);
  const [gradeScale, setGradeScale] = useState<GradeScaleRule[]>(settings.gradeScale);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const parsedLat = Number(geoLat);
    const parsedLng = Number(geoLng);
    updateSettings({
      name: { bn: nameBn, en: nameEn },
      academicYear,
      phone,
      email,
      enableOrphanCareTracking: orphanTracking,
      enableDailyHifzReport: hifzReport,
      geofence: {
        latitude: Number.isFinite(parsedLat) ? parsedLat : settings.geofence.latitude,
        longitude: Number.isFinite(parsedLng) ? parsedLng : settings.geofence.longitude,
        allowedRadiusMeters: Math.max(20, Number(geoRadius) || 100),
        maxAcceptableAccuracyMeters: Math.max(20, Number(geoMaxAccuracy) || 120),
      },
      gradeScale,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleDetectCurrentCoords = async () => {
    setGeoDetecting(true);
    setGeoDetectStatus(null);
    const res = await captureCurrentBrowserGps();
    setGeoDetecting(false);
    if (!res.ok || !res.reading) {
      setGeoDetectStatus(
        res.errorMessage ? pickText(res.errorMessage, language) : 'GPS error'
      );
      return;
    }
    setGeoLat(res.reading.latitude.toFixed(6));
    setGeoLng(res.reading.longitude.toFixed(6));
    setGeoDetectStatus(
      language === 'bn'
        ? `বর্তমান অবস্থান পাওয়া গেছে (±${formatNum(Math.round(res.reading.accuracyMeters), language)} মি.)`
        : `Captured current location (±${Math.round(res.reading.accuracyMeters)}m)`
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={language === 'bn' ? 'সিস্টেম সেটিংস' : 'System Settings'}
        subtitle={
          language === 'bn'
            ? 'প্রতিষ্ঠানের তথ্য, ভাষা, ভূমিকাভিত্তিক অনুমতি এবং ভবিষ্যৎ Supabase সংযোগ প্রস্তুতি'
            : 'Institution profile, bilingual defaults, RBAC matrix, and Phase 02 Supabase readiness'
        }
      />

      {saved ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>
            {language === 'bn'
              ? 'সেটিংস অস্থায়ীভাবে হালনাগাদ হয়েছে (সেশন প্রিভিউ)।'
              : 'Settings updated in temporary client state.'}
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Institution Profile Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-[#E2E7E1] bg-white p-5 text-sm"
        >
          <div className="flex items-center gap-2 border-b border-[#EEF2EE] pb-3">
            <Sliders className="h-5 w-5 text-[#0F6E52]" />
            <h2 className="text-base font-bold text-[#16211D]">
              {language === 'bn' ? 'প্রতিষ্ঠানের তথ্য ও কনফিগারেশন' : 'Institution Configuration'}
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'প্রতিষ্ঠানের নাম (বাংলা)' : 'Institution Name (Bengali)'}
            </label>
            <input
              type="text"
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'প্রতিষ্ঠানের নাম (ইংরেজি)' : 'Institution Name (English)'}
            </label>
            <input
              type="text"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শিক্ষাবর্ষ' : 'Academic Year'}
              </label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'ফোন' : 'Phone'}
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'ডিফল্ট ভাষা' : 'Interface Language'}
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'bn' | 'en')}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                <option value="bn">বাংলা (ডিফল্ট)</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'অফিসিয়াল ইমেইল' : 'Official Email'}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>

          <div className="space-y-2 rounded-xl bg-[#FAFBF9] p-3.5 text-xs">
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={orphanTracking}
                onChange={(e) => setOrphanTracking(e.target.checked)}
                className="h-4 w-4 accent-[#0F6E52]"
              />
              <span>
                {language === 'bn'
                  ? 'এতিমখানা আবাসিক ও সহায়তা তহবিল ট্র্যাকিং সক্রিয় রাখুন'
                  : 'Enable Orphan Care & Residential tracking badges'}
              </span>
            </label>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={hifzReport}
                onChange={(e) => setHifzReport(e.target.checked)}
                className="h-4 w-4 accent-[#0F6E52]"
              />
              <span>
                {language === 'bn'
                  ? 'হিফজ বিভাগের দৈনিক সবক-সাতসবক-আমুখতা প্রতিবেদন চালু রাখুন'
                  : 'Enable daily Hifz Sabaq/Sabaqi/Manzil progress logs'}
              </span>
            </label>
          </div>

          {/* Admin GPS Geofencing Configuration */}
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#0F6E52]" />
                <h3 className="text-xs font-bold text-[#16211D]">
                  {language === 'bn'
                    ? 'শিক্ষক হাজিরা — GPS Geofencing সেটিংস (Admin)'
                    : 'Teacher Attendance — GPS Geofencing Config (Admin)'}
                </h3>
              </div>
              <button
                type="button"
                disabled={geoDetecting}
                onClick={handleDetectCurrentCoords}
                className="inline-flex items-center gap-1 rounded-lg border border-[#0F6E52]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F6E52] hover:bg-emerald-50 disabled:opacity-50"
              >
                <Crosshair className="h-3 w-3" />
                <span>
                  {geoDetecting
                    ? language === 'bn'
                      ? 'অবস্থান খুঁজছে...'
                      : 'Locating...'
                    : language === 'bn'
                      ? 'বর্তমান GPS বসান'
                      : 'Use Current GPS'}
                </span>
              </button>
            </div>

            {geoDetectStatus ? (
              <p className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#16211D]">
                {geoDetectStatus}
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#22332D]">
                  {language === 'bn' ? 'মাদরাসার Latitude' : 'Madrasa Latitude'}
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={geoLat}
                  onChange={(e) => setGeoLat(e.target.value)}
                  className="w-full rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#22332D]">
                  {language === 'bn' ? 'মাদরাসার Longitude' : 'Madrasa Longitude'}
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={geoLng}
                  onChange={(e) => setGeoLng(e.target.value)}
                  className="w-full rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#22332D]">
                  {language === 'bn'
                    ? 'অনুমোদিত ব্যাসার্ধ (মিটার, ডিফল্ট ১০০)'
                    : 'Allowed Radius (meters, default 100)'}
                </label>
                <input
                  type="number"
                  min={20}
                  max={5000}
                  required
                  value={geoRadius}
                  onChange={(e) => setGeoRadius(Number(e.target.value) || 100)}
                  className="w-full rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#22332D]">
                  {language === 'bn'
                    ? 'সর্বোচ্চ গ্রহণযোগ্য GPS Accuracy (মি.)'
                    : 'Max GPS Accuracy Limit (m)'}
                </label>
                <input
                  type="number"
                  min={20}
                  max={1000}
                  required
                  value={geoMaxAccuracy}
                  onChange={(e) => setGeoMaxAccuracy(Number(e.target.value) || 120)}
                  className="w-full rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-2 text-[11px] leading-relaxed text-amber-950">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
              <p>
                {language === 'bn'
                  ? 'নিরাপত্তা সীমাবদ্ধতা: শুধুমাত্র ব্রাউজার GPS দিয়ে ১০০% Fake GPS প্রতিরোধ সম্ভব নয়। Phase 02+ ব্যাকএন্ডে সার্ভার-সাইড ভ্যালিডেশন ও অ্যানোমালি যাচাই যুক্ত করা হবে।'
                  : 'Security limitation: Browser GPS alone cannot 100% prevent GPS spoofing. Phase 02+ backend will enforce server-side coordinate & timestamp validation.'}
              </p>
            </div>
          </div>

          {/* Admin Grade Scale Configuration */}
          <div className="space-y-2.5 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-4">
            <div className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-[#0F6E52]" />
              <h3 className="text-xs font-bold text-[#16211D]">
                {language === 'bn'
                  ? 'পরীক্ষার গ্রেড স্কেল কনফিগারেশন (Admin)'
                  : 'Examination Grade Scale Configuration (Admin)'}
              </h3>
            </div>
            <div className="space-y-1.5 text-xs">
              {gradeScale.map((rule, idx) => (
                <div
                  key={rule.id}
                  className="grid grid-cols-12 items-center gap-2 rounded-lg border border-[#E2E7E1] bg-white px-2.5 py-1.5"
                >
                  <span className="col-span-5 font-semibold text-[#16211D]">{rule.grade}</span>
                  <div className="col-span-4 flex items-center gap-1">
                    <span className="text-[10px] text-[#55665F]">Min %:</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={rule.minPercentage}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setGradeScale((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, minPercentage: val } : item
                          )
                        );
                      }}
                      className="w-16 rounded border border-[#D4DDD5] px-1.5 py-0.5 text-xs"
                    />
                  </div>
                  <div className="col-span-3 flex items-center gap-1">
                    <span className="text-[10px] text-[#55665F]">GP:</span>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={5}
                      value={rule.gradePoint}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setGradeScale((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, gradePoint: val } : item
                          )
                        );
                      }}
                      className="w-14 rounded border border-[#D4DDD5] px-1.5 py-0.5 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="rounded-lg bg-[#0F6E52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5640]"
          >
            {language === 'bn' ? 'সেটিংস সংরক্ষণ করুন (প্রিভিউ)' : 'Save Settings (Preview)'}
          </button>
        </form>

        {/* Architecture & Security Readiness */}
        <div className="space-y-5">
          <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
            <div className="flex items-center gap-2 border-b border-[#EEF2EE] pb-3">
              <Database className="h-5 w-5 text-[#0F6E52]" />
              <h2 className="text-base font-bold text-[#16211D]">
                {language === 'bn' ? 'Supabase ডাটাবেস ও নিরাপত্তা প্রস্তুতি' : 'Supabase & RLS Readiness'}
              </h2>
            </div>

            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-lg bg-[#FAFBF9] px-3 py-2">
                <dt className="text-[#55665F]">
                  {language === 'bn' ? 'বর্তমান ধাপ' : 'Current Phase'}
                </dt>
                <dd className="font-bold text-[#0F6E52]">
                  {language === 'bn' ? 'Phase 01 — UI ও নমুনা তথ্য' : 'Phase 01 — Foundation UI & Sample Data'}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-[#FAFBF9] px-3 py-2">
                <dt className="text-[#55665F]">
                  {language === 'bn' ? 'Supabase এনভায়রনমেন্ট' : 'Supabase Env Status'}
                </dt>
                <dd className="font-semibold text-[#16211D]">
                  {supabaseEnv.isConfigured
                    ? language === 'bn'
                      ? 'কনফিগার করা আছে'
                      : 'Configured'
                    : language === 'bn'
                      ? 'Phase 02-এর জন্য অপেক্ষমাণ'
                      : 'Pending Phase 02 Setup'}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-[#FAFBF9] px-3 py-2">
                <dt className="text-[#55665F]">
                  {language === 'bn' ? 'এডমিন ও শিক্ষক নিবন্ধন' : 'Admin & Teacher Public Signup'}
                </dt>
                <dd className="font-bold text-rose-700">
                  {language === 'bn' ? 'নিষ্ক্রিয় (বন্ধ)' : 'Disabled'}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-[#FAFBF9] px-3 py-2">
                <dt className="text-[#55665F]">
                  {language === 'bn' ? 'অভিভাবক নিবন্ধন নীতি' : 'Guardian Registration Policy'}
                </dt>
                <dd className="font-semibold text-[#0F6E52]">
                  {language === 'bn'
                    ? 'এডমিন অনুমোদনসাপেক্ষ (সন্তান সংযুক্তি পরবর্তীতে)'
                    : 'Pending Admin Approval (Child linking deferred)'}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-[#FAFBF9] px-3 py-2">
                <dt className="text-[#55665F]">
                  {language === 'bn' ? 'শিক্ষার্থী অপসারণ নীতি' : 'Student Deletion Policy'}
                </dt>
                <dd className="font-semibold text-[#16211D]">
                  {language === 'bn' ? 'আর্কাইভ / নিষ্ক্রিয় (ইতিহাস সংরক্ষিত)' : 'Soft-Archive Only (History Preserved)'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
            <div className="flex items-center gap-2 border-b border-[#EEF2EE] pb-3">
              <ShieldCheck className="h-5 w-5 text-[#0F6E52]" />
              <h2 className="text-base font-bold text-[#16211D]">
                {language === 'bn' ? 'ভূমিকা ও অনুমতি নীতি (RBAC)' : 'Role Permissions Matrix'}
              </h2>
            </div>
            <div className="mt-3 space-y-2.5 text-xs">
              {(['super_admin', 'teacher', 'guardian'] as UserRole[]).map((roleKey) => {
                const def = ROLE_DEFINITIONS[roleKey];
                return (
                  <div key={roleKey} className="rounded-lg border border-[#EEF2EE] bg-[#FAFBF9] p-3">
                    <p className="font-bold text-[#16211D]">{pickText(def.label, language)}</p>
                    <p className="mt-0.5 text-[#55665F]">{pickText(def.capabilities.scopeNote, language)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
