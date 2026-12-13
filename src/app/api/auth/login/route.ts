import { NextRequest, NextResponse } from 'next/server';
import { authService, SESSION_COOKIE_NAME } from '@/services/AuthService';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    const user = authService.login(email || '', password || '');
    const res = NextResponse.json({ user });
    res.cookies.set(SESSION_COOKIE_NAME, user.id, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Login failed.' },
      { status: 401 }
    );
  }
}
