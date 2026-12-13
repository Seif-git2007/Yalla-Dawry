import { NextRequest, NextResponse } from 'next/server';
import { tournamentService } from '@/services/TournamentService';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const tournament = tournamentService.getTournamentById(id);
  if (!tournament) {
    return NextResponse.json({ error: 'Tournament not found.' }, { status: 404 });
  }
  return NextResponse.json({ tournament });
}
