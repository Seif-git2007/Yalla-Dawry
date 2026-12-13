import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/services/AuthService';
import { matchResultService } from '@/services/MatchResultService';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await authService.getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in as Organizer first.' }, { status: 401 });
    }
    const { id } = await context.params;
    const body = await req.json();
    const match = matchResultService.submitManualMatchResult(user, id, body);
    return NextResponse.json({ match });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not submit manual results.' },
      { status: 400 }
    );
  }
}
