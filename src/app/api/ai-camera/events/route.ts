import { NextRequest, NextResponse } from 'next/server';
import { matchResultService } from '@/services/MatchResultService';

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const result = matchResultService.processAICameraPayload(payload);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'AI Camera event processing failed.' },
      { status: 400 }
    );
  }
}
