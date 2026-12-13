import { NextRequest, NextResponse } from 'next/server';
import { adminService } from '@/services/AdminService';
import { authService } from '@/services/AuthService';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await authService.getSessionUser();
    if (!admin) {
      return NextResponse.json({ error: 'Sign in as System Administrator first.' }, { status: 401 });
    }
    const { id } = await context.params;
    const { decision, reason } = await req.json();
    const updated = adminService.verifyUser(admin, id, decision, reason);
    return NextResponse.json({ user: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Verification update failed.' },
      { status: 400 }
    );
  }
}
