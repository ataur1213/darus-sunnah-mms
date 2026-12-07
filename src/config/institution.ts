import type { InstitutionSettings } from '@/types/domain';
import { DEFAULT_GRADE_SCALE } from '@/lib/exam-grading';

export const DEFAULT_INSTITUTION_SETTINGS: InstitutionSettings = {
  name: {
    bn: 'উত্তর পানবর হাফেজ নেছার উদ্দিন দারুসসুন্নাহ এতিমখানা',
    en: 'Uttar Panbor Hafez Nesar Uddin Darus Sunnah Etimkhana',
  },
  shortName: {
    bn: 'দারুসসুন্নাহ এমএমএস',
    en: 'Darus Sunnah MMS',
  },
  address: {
    bn: 'উত্তর পানবর, পিরোজপুর, বাংলাদেশ',
    en: 'Uttar Panbor, Pirojpur, Bangladesh',
  },
  phone: '+880 1711-000420',
  email: 'info@darussunnah-mms.edu.bd',
  establishedYear: '2012',
  academicYear: '2026',
  defaultLanguage: 'bn',
  allowPublicRegistration: false,
  guardianSignupRequiresAdminApproval: true,
  enableOrphanCareTracking: true,
  enableDailyHifzReport: true,
  attendanceCutoffTime: '08:30',
  geofence: {
    latitude: 22.5812,
    longitude: 89.9752,
    allowedRadiusMeters: 100,
    maxAcceptableAccuracyMeters: 120,
  },
  gradeScale: DEFAULT_GRADE_SCALE,
};
