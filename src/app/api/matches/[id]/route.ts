import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/services/AuthService';
import { matchService } from '@/services/MatchService';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = matchService.getMatchWithOrganizer(id);
  if (!result) {
    return NextResponse.json({ error: 'Match not found.' }, { status: 404 });
  }
  return NextResponse.json({ match: result.match, organizer: result.organizer });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await authService.getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in as Organizer first.' }, { status: 401 });
    }
    const { id } = await context.params;
    const { action, patch } = await req.json();
    const match = matchService.updateOrCancelMatch(user, id, action, patch);
    return NextResponse.json({ match });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not update match.' },
      { status: 400 }
    );
  }
}
