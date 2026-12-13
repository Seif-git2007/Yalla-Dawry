import { NextRequest, NextResponse } from 'next/server';
import { tournamentEngine } from '@/engine/TournamentEngine';
import { authService } from '@/services/AuthService';
import { tournamentService } from '@/services/TournamentService';

export async function GET() {
  const tournaments = tournamentService.listTournaments();
  const formats = tournamentEngine.getAvailableFormats();
  return NextResponse.json({ tournaments, formats });
}

export async function POST(req: NextRequest) {
  try {
    const user = await authService.getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in as a verified Organizer first.' }, { status: 401 });
    }
    const body = await req.json();
    const tournament = tournamentService.createTournament(user, body);
    return NextResponse.json({ tournament }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Tournament creation failed.' },
      { status: 400 }
    );
  }
}
