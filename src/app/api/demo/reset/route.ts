import { NextResponse } from 'next/server';
import { storeRepository } from '@/repositories/JsonFileRepository';

export async function POST() {
  storeRepository.reset();
  return NextResponse.json({ ok: true, message: 'Demo dataset reset to clean seed state.' });
}
