import { NextResponse } from 'next/server';
import { authService, AuthService } from '@/services/AuthService';
import { storeRepository } from '@/repositories/JsonFileRepository';

export async function GET() {
  const user = await authService.getSessionUser();
  const store = storeRepository.read();
  const notifications = user
    ? store.notifications.filter((n) => n.userId === user.id || n.userId === 'ALL')
    : [];

  return NextResponse.json({
    user: user ? AuthService.sanitizeUser(user) : null,
    notifications,
  });
}
