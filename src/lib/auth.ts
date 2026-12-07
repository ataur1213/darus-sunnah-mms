import 'server-only';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { phoneNumber } from 'better-auth/plugins';
import { authSchema } from '@/lib/db/schema';
import { db } from '@/lib/db';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value && process.env.NEXT_PHASE === 'phase-production-build') {
    return name === 'BETTER_AUTH_SECRET'
      ? 'build-only-auth-secret-not-valid-at-runtime-00000000'
      : 'https://build.invalid';
  }
  if (!value) throw new Error(`${name} is required to use authentication.`);
  return value;
}

function toGatewayNumber(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (/^01[3-9]\d{8}$/.test(digits)) return `88${digits}`;
  if (/^8801[3-9]\d{8}$/.test(digits)) return digits;
  throw new Error('A valid Bangladesh mobile number is required.');
}

async function sendOtp(phone: string, code: string): Promise<void> {
  const response = await fetch('https://api.smsgat.com/v1/sms/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${requireEnv('SMSGAT_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: toGatewayNumber(phone),
      message: `Darus Sunnah verification code: ${code}. Do not share this code.`,
      type: 'NON_MASKING',
    }),
    cache: 'no-store',
  });
  const body = (await response.json().catch(() => null)) as { status?: string } | null;
  if (!response.ok || body?.status !== 'success') {
    throw new Error('The SMS gateway could not deliver the verification code.');
  }
}

export const auth = betterAuth({
  appName: 'Darus Sunnah MMS',
  baseURL: requireEnv('BETTER_AUTH_URL'),
  secret: requireEnv('BETTER_AUTH_SECRET'),
  trustedOrigins: [requireEnv('BETTER_AUTH_URL')],
  database: drizzleAdapter(db, { provider: 'pg', schema: authSchema }),
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8 },
  user: {
    additionalFields: {
      appRole: { type: 'string', required: false, defaultValue: 'guardian', input: false },
      accountStatus: { type: 'string', required: false, defaultValue: 'pending_approval', input: false },
      linkedRecordId: { type: 'string', required: false, input: false },
      username: { type: 'string', required: false, input: false },
    },
  },
  plugins: [
    phoneNumber({
      requireVerification: true,
      phoneNumberValidator: async (phone) => /^\+?8801[3-9]\d{8}$/.test(phone.replace(/\s/g, '')) || /^01[3-9]\d{8}$/.test(phone),
      sendOTP: ({ phoneNumber: phone, code }) => sendOtp(phone, code),
      sendPasswordResetOTP: ({ phoneNumber: phone, code }) => sendOtp(phone, code),
    }),
  ],
  advanced: {
    useSecureCookies: process.env.NODE_ENV === 'production',
  },
});

export type AuthSession = typeof auth.$Infer.Session;
