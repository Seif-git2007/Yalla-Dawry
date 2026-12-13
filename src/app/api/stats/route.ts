import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/services/AuthService';
import { playerStatsService, StatsPeriod } from '@/services/PlayerStatsService';

export async function GET(req: NextRequest) {
  const periodParam = req.nextUrl.searchParams.get('period');
  const period: StatsPeriod = periodParam === 'monthly' ? 'monthly' : 'all-time';
  const currentUser = await authService.getSessionUser();
  const stats = playerStatsService.getPublicStats(period, currentUser?.id);
  return NextResponse.json(stats);
}
