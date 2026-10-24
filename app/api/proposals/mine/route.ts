import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });
  const res = await db.query(
    `SELECT p.*, j.title AS job_title FROM proposals p JOIN jobs j ON j.id = p.job_id WHERE p.freelancer_id = $1 ORDER BY p.created_at DESC`,
    [user.id]
  );
  return NextResponse.json({ data: res.rows });
}
