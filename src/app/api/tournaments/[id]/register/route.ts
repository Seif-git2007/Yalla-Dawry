import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/services/AuthService';
import { tournamentService } from '@/services/TournamentService';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await authService.getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Sign in as a verified Player to register for a tournament.' },
        { status: 401 }
      );
    }
    const { id } = await context.params;
    const { teamId, customTeamName } = await req.json();
    const tournament = tournamentService.registerPlayerForTeam(user, id, teamId, customTeamName);
    return NextResponse.json({ tournament });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Tournament registration failed.' },
      { status: 400 }
    );
  }
}
