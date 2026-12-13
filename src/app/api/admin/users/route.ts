import { NextResponse } from 'next/server';
import { adminService } from '@/services/AdminService';

export async function GET() {
  const users = adminService.listUsers();
  return NextResponse.json({ users });
}
