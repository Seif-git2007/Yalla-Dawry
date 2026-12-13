import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/services/AuthService';
import { matchService } from '@/services/MatchService';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await authService.getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Sign in with a verified Player account to join matches.' },
      { status: 401 }
    );
  }
  const { id } = await context.params;
  let position = undefined;
  let preferredTeam: 'A' | 'B' | undefined = undefined;
  try {
    const body = await req.json();
    position = body?.position;
    if (body?.team === 'A' || body?.team === 'B') {
      preferredTeam = body.team;
    }
  } catch {
    // Optional body
  }

  const outcome = matchService.registerPlayer(user, id, position, preferredTeam);
  if (!outcome.ok) {
    return NextResponse.json(
      {
        error: outcome.message,
        code: outcome.code,
        conflictingMatch: outcome.conflictingMatch,
      },
      { status: outcome.statusCode }
    );
  }

  return NextResponse.json({ match: outcome.match });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await authService.getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
    }
    const { id } = await context.params;
    const match = matchService.withdrawPlayer(user, id);
    return NextResponse.json({ match });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not leave match.' },
      { status: 400 }
    );
  }
}
