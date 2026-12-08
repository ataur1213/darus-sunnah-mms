import { timingSafeEqual } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { initialAdminClaim, user } from '@/lib/db/schema';

export async function POST(request: Request) {
  const setupKey = process.env.INITIAL_ADMIN_SETUP_KEY;
  const suppliedKey = request.headers.get('x-initial-admin-key') ?? '';
  if (!setupKey || setupKey.length < 32 || suppliedKey.length !== setupKey.length ||
      !timingSafeEqual(Buffer.from(suppliedKey), Buffer.from(setupKey))) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  let body: { phoneNumber?: unknown; name?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const digits = typeof body.phoneNumber === 'string' ? body.phoneNumber.replace(/\D/g, '') : '';
  const phoneNumber = /^01[3-9]\d{8}$/.test(digits)
    ? `+88${digits}`
    : /^8801[3-9]\d{8}$/.test(digits)
      ? `+${digits}`
      : null;
  if (!phoneNumber) return NextResponse.json({ error: 'Enter a valid Bangladesh mobile number.' }, { status: 400 });

  const [existingAdmin] = await db.select({ id: user.id }).from(user).where(eq(user.appRole, 'super_admin')).limit(1);
  const [claim] = await db.select({ id: initialAdminClaim.id }).from(initialAdminClaim).limit(1);
  if (existingAdmin || claim) return NextResponse.json({ error: 'Initial administrator setup has already been used.' }, { status: 409 });

  if (typeof body.name !== 'string' || body.name.trim().length < 2 ||
      body.name.trim().length > 100 || typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 128) {
    return NextResponse.json({ error: 'Enter a name and a password of at least 8 characters.' }, { status: 400 });
  }

  const [reserved] = await db.insert(initialAdminClaim)
    .values({ id: 'initial-admin' })
    .onConflictDoNothing()
    .returning({ id: initialAdminClaim.id });
  if (!reserved) return NextResponse.json({ error: 'Initial administrator setup has already been used.' }, { status: 409 });

  let createdUserId: string | undefined;
  try {
    const context = await auth.$context;
    const createdUser = await context.internalAdapter.createUser({
      name: body.name.trim(),
      email: `${phoneNumber.replace(/\D/g, '')}@accounts.darus-sunnah.invalid`,
      emailVerified: false,
      phoneNumber,
      phoneNumberVerified: false,
      appRole: 'super_admin',
      accountStatus: 'active',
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
    return NextResponse.json({ status: 'created' }, { status: 201 });
  } catch {
    if (createdUserId) {
      try {
        const context = await auth.$context;
        await context.internalAdapter.deleteUser(createdUserId);
      } catch {
        // Keep the single-use claim if cleanup cannot be confirmed.
        return NextResponse.json({ error: 'Admin setup failed during cleanup. Keep the setup key and contact support.' }, { status: 500 });
      }
    }
    await db.delete(initialAdminClaim).where(eq(initialAdminClaim.id, 'initial-admin'));
    return NextResponse.json({ error: 'Admin account could not be created. Check the database and retry with the setup key.' }, { status: 500 });
  }
}
