import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  const res = await db.query(
    `SELECT id, name, email, role FROM users ORDER BY id ASC LIMIT 100`
  );
  return NextResponse.json({ data: res.rows });
}
