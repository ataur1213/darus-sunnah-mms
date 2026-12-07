import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { account, user } from '@/lib/db/schema';

function normalizePhone(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const digits = value.replace(/\D/g, '');
  if (/^01[3-9]\d{8}$/.test(digits)) return `+88${digits}`;
  if (/^8801[3-9]\d{8}$/.test(digits)) return `+${digits}`;
  return null;
}

export async function POST(request: Request) {
  let body: { step?: unknown; phoneNumber?: unknown; code?: unknown; fullName?: unknown; username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const phoneNumber = normalizePhone(body.phoneNumber);
  if (!phoneNumber || !['send_otp', 'complete'].includes(String(body.step))) {
    return NextResponse.json({ error: 'Enter a valid Bangladesh mobile number.' }, { status: 400 });
  }

  if (body.step === 'send_otp') {
    const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.phoneNumber, phoneNumber)).limit(1);
    if (!existing) {
      try {
        await auth.api.sendPhoneNumberOTP({ body: { phoneNumber }, headers: request.headers });
      } catch {
        return NextResponse.json({ error: 'Could not send the OTP. Try again later.' }, { status: 502 });
      }
    }
    return NextResponse.json({ status: 'if_eligible_otp_sent' });
  }

  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(username) || fullName.length < 2 || fullName.length > 100 ||
      typeof body.password !== 'string' || body.password.length < 8 || typeof body.code !== 'string') {
    return NextResponse.json({ error: 'Check the name, username, OTP and password.' }, { status: 400 });
  }

  try {
    await auth.api.consumePhoneNumberOTP({ body: { phoneNumber, code: body.code }, headers: request.headers });
  } catch {
    return NextResponse.json({ error: 'The OTP is invalid or expired.' }, { status: 400 });
  }

  let createdUserId: string | undefined;
  try {
    const [existing] = await db.select().from(user).where(eq(user.phoneNumber, phoneNumber)).limit(1);
    if (existing && (existing.appRole !== 'guardian' || existing.accountStatus !== 'pending_approval')) {
      return NextResponse.json({ error: 'This mobile number is already registered.' }, { status: 409 });
    }

    let guardianUser = existing;
    const context = await auth.$context;
    if (!guardianUser) {
      guardianUser = await context.internalAdapter.createUser({
        name: fullName,
        email: `${phoneNumber.replace(/\D/g, '')}@accounts.darus-sunnah.invalid`,
        emailVerified: false,
        phoneNumber,
        phoneNumberVerified: true,
        appRole: 'guardian',
        accountStatus: 'pending_approval',
        username,
        role: 'user',
      }, { method: 'admin' });
      createdUserId = guardianUser.id;
    } else {
      const [existingUsername] = await db.select({ id: user.id }).from(user).where(and(eq(user.username, username), eq(user.phoneNumber, phoneNumber))).limit(1);
      if (!existingUsername) {
        const [usernameOwner] = await db.select({ id: user.id }).from(user).where(eq(user.username, username)).limit(1);
        if (usernameOwner) return NextResponse.json({ error: 'That username is already in use.' }, { status: 409 });
        guardianUser = (await db.update(user).set({ name: fullName, username, phoneNumberVerified: true, updatedAt: new Date() }).where(eq(user.id, existing.id)).returning())[0];
      }
    }

    const [credential] = await db.select({ id: account.id }).from(account)
      .where(and(eq(account.userId, guardianUser.id), eq(account.providerId, 'credential'))).limit(1);
    if (credential) return NextResponse.json({ error: 'This account is already set up. Sign in or reset its password.' }, { status: 409 });

    const password = await context.password.hash(body.password);
    await context.internalAdapter.createAccount({
      accountId: guardianUser.id,
      providerId: 'credential',
      userId: guardianUser.id,
      password,
    });
    return NextResponse.json({ status: 'pending_approval' }, { status: 201 });
  } catch {
    if (createdUserId) {
      try {
        const context = await auth.$context;
        await context.internalAdapter.deleteUser(createdUserId);
      } catch {
        // Keep the account pending if cleanup fails; no active access is granted.
      }
    }
    return NextResponse.json({ error: 'Registration could not be completed. Try again.' }, { status: 500 });
  }
}
