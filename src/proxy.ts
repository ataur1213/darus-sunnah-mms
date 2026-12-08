import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

export async function proxy(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  const user = session?.user as ({
    id: string;
    accountStatus?: string;
    banned?: boolean;
  }) | undefined;

  if (!user || user.accountStatus !== 'active' || user.banned) {
    const login = new URL('/login', request.url);
    if (user?.accountStatus === 'pending_approval') login.searchParams.set('status', 'pending');
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api/auth|api/mms-state|api/setup-admin|api/guardian-registration|setup-admin|login|_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/).*)'],
};
