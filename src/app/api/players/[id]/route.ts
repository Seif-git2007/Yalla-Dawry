import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/services/AuthService';
import { playerStatsService } from '@/services/PlayerStatsService';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const data = playerStatsService.getPlayerProfile(id);
  if (!data) {
    return NextResponse.json({ error: 'Player not found.' }, { status: 404 });
  }
  return NextResponse.json(data);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await authService.getSessionUser();
    const { id } = await context.params;
    if (!user || user.id !== id) {
      return NextResponse.json({ error: 'You can only update your own profile.' }, { status: 403 });
    }
    const updates = await req.json();
    const updated = playerStatsService.updatePlayerProfile(user, updates);
    return NextResponse.json({ player: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Profile update failed.' },
      { status: 400 }
    );
  }
}
