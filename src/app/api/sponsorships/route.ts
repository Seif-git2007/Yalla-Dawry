import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/services/AuthService';
import { sponsorshipService } from '@/services/SponsorshipService';

export async function GET() {
  const requests = sponsorshipService.listRequests();
  return NextResponse.json({ requests });
}

export async function POST(req: NextRequest) {
  try {
    const user = await authService.getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in as a verified Sponsor first.' }, { status: 401 });
    }
    const body = await req.json();
    const request = sponsorshipService.createRequest(user, body);
    return NextResponse.json({ request }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not submit sponsorship request.' },
      { status: 400 }
    );
  }
}
