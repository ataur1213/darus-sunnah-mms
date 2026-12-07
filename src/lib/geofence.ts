import type {
  BilingualText,
  GeofenceConfig,
  GpsLocationSnapshot,
  GpsValidationStatus,
} from '@/types/domain';

export interface GeofenceValidationResult {
  ok: boolean;
  distanceMeters: number;
  validationStatus: GpsValidationStatus;
  errorReason?: 'low_accuracy' | 'outside_radius';
  errorMessage?: BilingualText;
}

export interface BrowserGpsReading {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  capturedAt: string;
}

export interface BrowserGpsResponse {
  ok: boolean;
  reading?: BrowserGpsReading;
  errorMessage?: BilingualText;
}

/**
 * Planned server-side validation payload for Phase 02+ backend verification.
 * Browser GPS alone cannot 100% prevent GPS spoofing; backend RPC/Edge validation
 * must verify coordinates, radius, timestamp skew, and teacher identity.
 */
export interface ServerGeofenceVerificationPayload {
  teacherId: string;
  action: 'check_in' | 'check_out';
  clientLatitude: number;
  clientLongitude: number;
  clientAccuracyMeters: number;
  clientCapturedAt: string;
}

const EARTH_RADIUS_METERS = 6371000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

export function validateGeofence(
  reading: BrowserGpsReading,
  geofence: GeofenceConfig
): GeofenceValidationResult {
  const distanceMeters = calculateDistanceMeters(
    reading.latitude,
    reading.longitude,
    geofence.latitude,
    geofence.longitude
  );

  if (reading.accuracyMeters > geofence.maxAcceptableAccuracyMeters) {
    return {
      ok: false,
      distanceMeters,
      validationStatus: 'rejected_outside',
      errorReason: 'low_accuracy',
      errorMessage: {
        bn: `জিপিএস নির্ভুলতা (Accuracy ±${Math.round(reading.accuracyMeters)} মি.) গ্রহণযোগ্য সীমার (${geofence.maxAcceptableAccuracyMeters} মি.) চেয়ে কম। অনুগ্রহ করে খোলা জায়গায় বা হাই-অ্যাকুরেসি জিপিএস চালু করে আবার চেষ্টা করুন।`,
        en: `GPS accuracy (±${Math.round(reading.accuracyMeters)}m) exceeds the acceptable limit (${geofence.maxAcceptableAccuracyMeters}m). Please enable High-Accuracy GPS and try again.`,
      },
    };
  }

  if (distanceMeters > geofence.allowedRadiusMeters) {
    return {
      ok: false,
      distanceMeters,
      validationStatus: 'rejected_outside',
      errorReason: 'outside_radius',
      errorMessage: {
        bn: `আপনি মাদরাসার নির্ধারিত এলাকার (${geofence.allowedRadiusMeters} মিটার) বাইরে রয়েছেন (বর্তমান দূরত্ব প্রায় ${distanceMeters} মিটার)। নির্ধারিত এলাকার বাইরে থেকে হাজিরা গ্রহণ করা যাবে না।`,
        en: `You are outside the madrasa geofence radius (${geofence.allowedRadiusMeters}m). Current distance is ~${distanceMeters}m; attendance cannot be accepted outside the allowed area.`,
      },
    };
  }

  return {
    ok: true,
    distanceMeters,
    validationStatus: 'verified_inside',
  };
}

export function toGpsSnapshot(
  reading: BrowserGpsReading,
  distanceMeters: number
): GpsLocationSnapshot {
  return {
    latitude: Number(reading.latitude.toFixed(6)),
    longitude: Number(reading.longitude.toFixed(6)),
    accuracyMeters: Math.round(reading.accuracyMeters),
    distanceMeters,
    capturedAt: reading.capturedAt,
  };
}

export function captureCurrentBrowserGps(): Promise<BrowserGpsResponse> {
  if (typeof window === 'undefined' || !('geolocation' in navigator)) {
    return Promise.resolve({
      ok: false,
      errorMessage: {
        bn: 'আপনার ব্রাউজার বা ডিভাইস জিপিএস লোকেশন সমর্থন করে না।',
        en: 'Your browser or device does not support GPS geolocation.',
      },
    });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          ok: true,
          reading: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracyMeters: position.coords.accuracy,
            capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
          },
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({
            ok: false,
            errorMessage: {
              bn: 'লোকেশন অনুমতি (Location Permission) প্রদান করা হয়নি। হাজিরা দেওয়ার জন্য ব্রাউজারে লোকেশন অনুমতি চালু করুন।',
              en: 'Location permission was denied. Please allow location access in your browser to submit attendance.',
            },
          });
          return;
        }
        if (err.code === err.TIMEOUT) {
          resolve({
            ok: false,
            errorMessage: {
              bn: 'জিপিএস লোকেশন পাওয়া যায়নি (সময় শেষ)। অনুগ্রহ করে জিপিএস চালু আছে কিনা যাচাই করে পুনরায় চেষ্টা করুন।',
              en: 'GPS location request timed out. Please ensure GPS is enabled and retry.',
            },
          });
          return;
        }
        resolve({
          ok: false,
          errorMessage: {
            bn: 'ডিভাইস থেকে সঠিক জিপিএস অবস্থান পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
            en: 'Unable to retrieve your current GPS position from this device.',
          },
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  });
}

export function getCurrentHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
