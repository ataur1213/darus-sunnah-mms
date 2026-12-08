import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { user } from '@/lib/db/schema';

function normalizePhone(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const digits = value.replace(/\D/g, '');
  if (/^01[3-9]\d{8}$/.test(digits)) return `+88${digits}`;
  if (/^8801[3-9]\d{8}$/.test(digits)) return `+${digits}`;
  return null;
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Cross-origin registration is not allowed.' }, { status: 403 });
  }

  let body: { phoneNumber?: unknown; fullName?: unknown; username?: unknown; password?: unknown; appRole?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const phoneNumber = normalizePhone(body.phoneNumber);
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const appRole = body.appRole === 'teacher' ? 'teacher' : body.appRole === 'guardian' ? 'guardian' : null;
  if (!phoneNumber || !appRole || !/^[a-zA-Z0-9_.-]{3,24}$/.test(username) ||
      fullName.length < 2 || fullName.length > 100 ||
      typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 128) {
    return NextResponse.json({ error: 'Enter a valid Bangladesh mobile number, name, username, account type, and password (8–128 characters).' }, { status: 400 });
  }

  const [existingPhone] = await db.select({ id: user.id }).from(user).where(eq(user.phoneNumber, phoneNumber)).limit(1);
  if (existingPhone) return NextResponse.json({ error: 'This mobile number is already registered.' }, { status: 409 });
  const [existingUsername] = await db.select({ id: user.id }).from(user).where(eq(user.username, username)).limit(1);
  if (existingUsername) return NextResponse.json({ error: 'That username is already in use.' }, { status: 409 });

  let createdUserId: string | undefined;
  try {
    const context = await auth.$context;
    const createdUser = await context.internalAdapter.createUser({
      name: fullName,
      email: `${phoneNumber.replace(/\D/g, '')}@accounts.darus-sunnah.invalid`,
      emailVerified: false,
      phoneNumber,
      phoneNumberVerified: false,
      appRole,
      accountStatus: 'pending_approval',
      username,
      role: 'user',
    }, { method: 'admin' });
    createdUserId = createdUser.id;

    const password = await context.password.hash(body.password);
    await context.internalAdapter.createAccount({
      accountId: createdUser.id,
      providerId: 'credential',
      userId: createdUser.id,
      password,
    });
    return NextResponse.json({ status: 'pending_approval', requestId: createdUser.id }, { status: 201 });
  } catch {
    if (createdUserId) {
      try {
        const context = await auth.$context;
        await context.internalAdapter.deleteUser(createdUserId);
      } catch {
        // The pending account cannot access institutional data even if cleanup fails.
      }
    }
    return NextResponse.json({ error: 'Registration could not be completed. Try again.' }, { status: 500 });
  }
}
