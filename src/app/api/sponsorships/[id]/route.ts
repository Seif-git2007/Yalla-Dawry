import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/services/AuthService';
import { sponsorshipService } from '@/services/SponsorshipService';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await authService.getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in as a verified Organizer first.' }, { status: 401 });
    }
    const { id } = await context.params;
    const { decision } = await req.json();
    const request = sponsorshipService.respondToRequest(user, id, decision);
    return NextResponse.json({ request });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not respond to sponsorship request.' },
      { status: 400 }
    );
  }
}
