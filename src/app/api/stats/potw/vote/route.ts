import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/services/AuthService';
import { playerStatsService } from '@/services/PlayerStatsService';

export async function POST(req: NextRequest) {
  try {
    const user = await authService.getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Sign in with a verified account to vote for Player of the Week.' },
        { status: 401 }
      );
    }
    const { nomineePlayerId } = await req.json();
    const result = playerStatsService.votePlayerOfTheWeek(user, nomineePlayerId);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Vote failed.' },
      { status: 400 }
    );
  }
}
