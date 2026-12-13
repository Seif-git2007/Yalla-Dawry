import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/services/AuthService';
import { matchService } from '@/services/MatchService';

export async function GET() {
  const matches = matchService.listMatches();
  return NextResponse.json({ matches });
}

export async function POST(req: NextRequest) {
  try {
    const user = await authService.getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in as a verified Organizer first.' }, { status: 401 });
    }
    const body = await req.json();
    const match = matchService.createMatch(user, body);
    return NextResponse.json({ match }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Match creation failed.' },
      { status: 400 }
    );
  }
}
