'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { TODAY_ISO } from '@/data/sample-data';
import {
  captureCurrentBrowserGps,
  getCurrentHHMM,
  toGpsSnapshot,
  validateGeofence,
} from '@/lib/geofence';
import {
  ATTENDANCE_STATUS_LABELS,
  formatDateLocalized,
  formatNum,
  pickText,
} from '@/lib/i18n';
import { AttendanceBadge } from '@/components/ui/StatusBadge';
import type { AttendanceStatus, GpsValidationStatus } from '@/types/domain';

const SELF_STATUS_OPTIONS: AttendanceStatus[] = ['present', 'late', 'absent', 'leave'];

export function TeacherSelfAttendancePanel({ teacherId }: { teacherId: string }) {
  const {
    language,
    settings,
    teachers,
    teacherAttendance,
    submitTeacherSelfCheckIn,
    submitTeacherSelfCheckOut,
  } = useApp();

  const teacher = teachers.find((t) => t.id === teacherId);
  const [selectedStatus, setSelectedStatus] = useState<AttendanceStatus>('present');
  const [monthFilter, setMonthFilter] = useState<string>(TODAY_ISO.slice(0, 7));
  const [gpsLoading, setGpsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const todayEntry = useMemo(
    () =>
      teacherAttendance.find(
        (a) => a.teacherId === teacherId && a.date === TODAY_ISO
      ),
    [teacherAttendance, teacherId]
  );

  const myHistory = useMemo(
    () =>
      teacherAttendance
        .filter((a) => a.teacherId === teacherId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [teacherAttendance, teacherId]
  );

  const availableMonths = useMemo(() => {
    const months = new Set<string>([TODAY_ISO.slice(0, 7)]);
    for (const item of myHistory) {
      months.add(item.date.slice(0, 7));
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [myHistory]);

  const monthlyRecords = useMemo(
    () => myHistory.filter((item) => item.date.startsWith(monthFilter)),
    [monthFilter, myHistory]
  );

  const monthlySummary = useMemo(() => {
    const present = monthlyRecords.filter((r) => r.status === 'present').length;
    const late = monthlyRecords.filter((r) => r.status === 'late').length;
    const absent = monthlyRecords.filter((r) => r.status === 'absent').length;
    const leave = monthlyRecords.filter((r) => r.status === 'leave').length;
    const total = monthlyRecords.length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { present, late, absent, leave, total, rate };
  }, [monthlyRecords]);

  const validationLabel = (status?: GpsValidationStatus) => {
    if (status === 'verified_inside') {
      return {
        text: language === 'bn' ? 'GPS যাচাইকৃত' : 'GPS Verified',
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
    }
    if (status === 'manual_override') {
      return {
        text: language === 'bn' ? 'এডমিন ম্যানুয়াল' : 'Admin Manual',
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    }
    if (status === 'rejected_outside') {
      return {
        text: language === 'bn' ? 'সীমার বাইরে' : 'Outside Radius',
        cls: 'bg-rose-50 text-rose-800 border-rose-200',
      };
    }
    return {
      text: language === 'bn' ? 'নমুনা' : 'Sample',
      cls: 'bg-slate-100 text-slate-700 border-slate-200',
    };
  };

  const handleCheckIn = async () => {
    if (todayEntry) {
      setFeedback({
        type: 'error',
        text:
          language === 'bn'
            ? 'আজকের তারিখে ইতোমধ্যে Check-in করা হয়েছে। একই দিনে একাধিক Check-in অনুমোদিত নয়।'
            : 'Already checked in today. Multiple check-ins on the same day are not allowed.',
      });
      return;
    }

    setFeedback(null);
    setGpsLoading(true);
    const gpsResult = await captureCurrentBrowserGps();
    setGpsLoading(false);

    if (!gpsResult.ok || !gpsResult.reading) {
      setFeedback({
        type: 'error',
        text: gpsResult.errorMessage
          ? pickText(gpsResult.errorMessage, language)
          : 'GPS error',
      });
      return;
    }

    const validation = validateGeofence(gpsResult.reading, settings.geofence);
    if (!validation.ok) {
      setFeedback({
        type: 'error',
        text: validation.errorMessage
          ? pickText(validation.errorMessage, language)
          : 'Outside geofence',
      });
      return;
    }

    const snapshot = toGpsSnapshot(gpsResult.reading, validation.distanceMeters);
    const saved = submitTeacherSelfCheckIn({
      teacherId,
      date: TODAY_ISO,
      status: selectedStatus,
      checkInTime: getCurrentHHMM(),
      gps: snapshot,
      validationStatus: validation.validationStatus,
    });

    if (!saved.ok) {
      setFeedback({
        type: 'error',
        text: saved.error ? pickText(saved.error, language) : 'Unable to save',
      });
      return;
    }

    setFeedback({
      type: 'success',
      text:
        language === 'bn'
          ? `জিপিএস যাচাই সম্পন্ন (${formatNum(snapshot.distanceMeters, language)} মি., ±${formatNum(snapshot.accuracyMeters, language)} মি.) — আজকের হাজিরা ও Check-in সংরক্ষিত হয়েছে।`
          : `GPS verified (${snapshot.distanceMeters}m, ±${snapshot.accuracyMeters}m) — Check-in recorded for today.`,
    });
  };

  const handleCheckOut = async () => {
    if (!todayEntry) {
      setFeedback({
        type: 'error',
        text:
          language === 'bn'
            ? 'আগে আজকের Check-in সম্পন্ন করুন।'
            : 'Please complete Check-in first.',
      });
      return;
    }
    if (todayEntry.checkOutTime) {
      setFeedback({
        type: 'error',
        text:
          language === 'bn'
            ? 'আজকের Check-out ইতোমধ্যে সম্পন্ন হয়েছে।'
            : 'Check-out is already recorded for today.',
      });
      return;
    }

    setFeedback(null);
    setGpsLoading(true);
    const gpsResult = await captureCurrentBrowserGps();
    setGpsLoading(false);

    if (!gpsResult.ok || !gpsResult.reading) {
      setFeedback({
        type: 'error',
        text: gpsResult.errorMessage
          ? pickText(gpsResult.errorMessage, language)
          : 'GPS error',
      });
      return;
    }

    const validation = validateGeofence(gpsResult.reading, settings.geofence);
    if (!validation.ok) {
      setFeedback({
        type: 'error',
        text: validation.errorMessage
          ? pickText(validation.errorMessage, language)
          : 'Outside geofence',
      });
      return;
    }

    const snapshot = toGpsSnapshot(gpsResult.reading, validation.distanceMeters);
    const saved = submitTeacherSelfCheckOut({
      teacherId,
      date: TODAY_ISO,
      checkOutTime: getCurrentHHMM(),
      gps: snapshot,
    });

    if (!saved.ok) {
      setFeedback({
        type: 'error',
        text: saved.error ? pickText(saved.error, language) : 'Unable to save',
      });
      return;
    }

    setFeedback({
      type: 'success',
      text:
        language === 'bn'
          ? `জিপিএস যাচাই সম্পন্ন (${formatNum(snapshot.distanceMeters, language)} মি.) — আজকের Check-out সংরক্ষিত হয়েছে।`
          : `GPS verified (${snapshot.distanceMeters}m) — Check-out recorded for today.`,
    });
  };

  return (
    <section className="rounded-xl border border-[#E2E7E1] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF2EE] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Navigation className="h-5 w-5 text-[#0F6E52]" />
            <h2 className="text-base font-bold text-[#16211D]">
              {language === 'bn'
                ? 'শিক্ষকের নিজস্ব হাজিরা (GPS Geofencing)'
                : 'Teacher Self Attendance (GPS Geofencing)'}
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#55665F]">
            {language === 'bn'
              ? `শুধুমাত্র Check-in/Check-out-এর সময় ব্রাউজার GPS যাচাই হয় (অনুমোদিত এলাকা: ${formatNum(settings.geofence.allowedRadiusMeters, language)} মিটার) — সারাক্ষণ ট্র্যাকিং হয় না।`
              : `Browser GPS is checked only during Check-in/Check-out (Allowed radius: ${settings.geofence.allowedRadiusMeters}m) — no continuous tracking.`}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#0F6E52]">
          <MapPin className="h-3.5 w-3.5" />
          <span>
            {formatNum(settings.geofence.latitude.toFixed(4), language)},{' '}
            {formatNum(settings.geofence.longitude.toFixed(4), language)} •{' '}
            {formatNum(settings.geofence.allowedRadiusMeters, language)}m
          </span>
        </span>
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role="alert"
          className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
          )}
          <p>{feedback.text}</p>
        </div>
      ) : null}

      {/* Today's Check-in / Check-out Controls */}
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-3.5 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#55665F]">
                {language === 'bn' ? 'আজকের তারিখ' : "Today's Date"}:{' '}
                <span className="text-[#16211D]">{formatDateLocalized(TODAY_ISO, language)}</span>
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#16211D]">
                {teacher ? pickText(teacher.name, language) : ''}
              </p>
            </div>
            {todayEntry ? <AttendanceBadge status={todayEntry.status} /> : null}
          </div>

          {!todayEntry ? (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-[#22332D]">
                {language === 'bn' ? 'হাজিরার ধরন নির্বাচন করুন:' : 'Select Attendance Status:'}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SELF_STATUS_OPTIONS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSelectedStatus(st)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      selectedStatus === st
                        ? 'border-[#0F6E52] bg-[#0F6E52] text-white'
                        : 'border-[#D4DDD5] bg-white text-[#22332D] hover:bg-slate-50'
                    }`}
                  >
                    {pickText(ATTENDANCE_STATUS_LABELS[st], language)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 rounded-lg border border-[#E2E7E1] bg-white p-3 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-[#16211D]">
                <Clock className="h-3.5 w-3.5 text-[#0F6E52]" />
                <span>
                  {language === 'bn' ? 'Check-in:' : 'Check-in:'}{' '}
                  {todayEntry.checkInTime ? formatNum(todayEntry.checkInTime, language) : '—'}
                  {'  •  '}
                  {language === 'bn' ? 'Check-out:' : 'Check-out:'}{' '}
                  {todayEntry.checkOutTime ? formatNum(todayEntry.checkOutTime, language) : '—'}
                </span>
              </p>
              {todayEntry.checkInGps ? (
                <p className="text-[11px] text-[#55665F]">
                  GPS: {todayEntry.checkInGps.latitude}, {todayEntry.checkInGps.longitude} (±
                  {formatNum(todayEntry.checkInGps.accuracyMeters, language)}m,{' '}
                  {formatNum(todayEntry.checkInGps.distanceMeters, language)}m{' '}
                  {language === 'bn' ? 'দূরত্বে' : 'away'})
                </p>
              ) : null}
              <p className="flex items-center gap-1 text-[11px] font-medium text-[#0F6E52]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  {language === 'bn'
                    ? 'সংরক্ষিত হাজিরা ও GPS তথ্য শিক্ষক নিজে পরিবর্তন করতে পারবেন না'
                    : 'Recorded attendance & GPS data are locked and cannot be edited by teacher'}
                </span>
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={gpsLoading || Boolean(todayEntry)}
              onClick={handleCheckIn}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0F6E52] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B5640] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {gpsLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              <span>
                {todayEntry
                  ? language === 'bn'
                    ? 'Check-in সম্পন্ন'
                    : 'Checked In'
                  : language === 'bn'
                    ? 'Check-in (GPS যাচাই)'
                    : 'Check-in (Verify GPS)'}
              </span>
            </button>

            <button
              type="button"
              disabled={
                gpsLoading ||
                !todayEntry ||
                Boolean(todayEntry?.checkOutTime) ||
                todayEntry?.status === 'absent' ||
                todayEntry?.status === 'leave'
              }
              onClick={handleCheckOut}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#0F6E52] bg-white px-4 py-2 text-xs font-semibold text-[#0F6E52] transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {gpsLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              <span>
                {todayEntry?.checkOutTime
                  ? language === 'bn'
                    ? 'Check-out সম্পন্ন'
                    : 'Checked Out'
                  : language === 'bn'
                    ? 'Check-out (GPS যাচাই)'
                    : 'Check-out (Verify GPS)'}
              </span>
            </button>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-950">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
            <p>
              {language === 'bn'
                ? 'নিরাপত্তা নোট: শুধু ব্রাউজার GPS দিয়ে ১০০% Fake GPS প্রতিরোধ সম্ভব নয়; Phase 02-তে সার্ভার-সাইড যাচাই যুক্ত হবে।'
                : 'Security note: Browser GPS alone cannot 100% prevent fake GPS spoofing; server-side validation will run in Phase 02+.'}
            </p>
          </div>
        </div>

        {/* Monthly Summary & Personal Attendance History */}
        <div className="space-y-3 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#16211D]">
              <Calendar className="h-4 w-4 text-[#0F6E52]" />
              <span>{language === 'bn' ? 'মাসিক সারসংক্ষেপ ও ইতিহাস' : 'Monthly Summary & History'}</span>
            </h3>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label={language === 'bn' ? 'মাস নির্বাচন' : 'Select Month'}
              className="rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-1 text-xs font-medium"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatNum(m, language)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-5 gap-2 text-center text-xs">
            <div className="rounded-lg border border-[#E2E7E1] bg-white p-2">
              <p className="text-[10px] text-[#55665F]">{language === 'bn' ? 'উপস্থিত' : 'Present'}</p>
              <p className="mt-0.5 font-bold text-emerald-700">{formatNum(monthlySummary.present, language)}</p>
            </div>
            <div className="rounded-lg border border-[#E2E7E1] bg-white p-2">
              <p className="text-[10px] text-[#55665F]">{language === 'bn' ? 'বিলম্বে' : 'Late'}</p>
              <p className="mt-0.5 font-bold text-amber-700">{formatNum(monthlySummary.late, language)}</p>
            </div>
            <div className="rounded-lg border border-[#E2E7E1] bg-white p-2">
              <p className="text-[10px] text-[#55665F]">{language === 'bn' ? 'অনুপস্থিত' : 'Absent'}</p>
              <p className="mt-0.5 font-bold text-rose-700">{formatNum(monthlySummary.absent, language)}</p>
            </div>
            <div className="rounded-lg border border-[#E2E7E1] bg-white p-2">
              <p className="text-[10px] text-[#55665F]">{language === 'bn' ? 'ছুটি' : 'Leave'}</p>
              <p className="mt-0.5 font-bold text-sky-700">{formatNum(monthlySummary.leave, language)}</p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2">
              <p className="text-[10px] text-emerald-800">{language === 'bn' ? 'হার' : 'Rate'}</p>
              <p className="mt-0.5 font-bold text-[#0F6E52]">{formatNum(monthlySummary.rate, language)}%</p>
            </div>
          </div>

          <div className="max-h-56 divide-y divide-[#EEF2EE] overflow-y-auto rounded-lg border border-[#E2E7E1] bg-white">
            {monthlyRecords.length === 0 ? (
              <p className="p-3 text-xs text-[#55665F]">
                {language === 'bn'
                  ? 'এই মাসে কোনো হাজিরার রেকর্ড নেই।'
                  : 'No attendance records for this month.'}
              </p>
            ) : (
              monthlyRecords.map((rec) => {
                const vBadge = validationLabel(rec.validationStatus);
                return (
                  <div
                    key={rec.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#16211D]">
                        {formatDateLocalized(rec.date, language)}
                      </p>
                      <p className="text-[11px] text-[#55665F]">
                        {rec.checkInTime ? `${formatNum(rec.checkInTime, language)}` : '—'}
                        {rec.checkOutTime ? ` → ${formatNum(rec.checkOutTime, language)}` : ''}
                        {rec.checkInGps
                          ? ` • ${formatNum(rec.checkInGps.distanceMeters, language)}m`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${vBadge.cls}`}>
                        {vBadge.text}
                      </span>
                      <AttendanceBadge status={rec.status} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
