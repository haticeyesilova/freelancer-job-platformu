import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';

/** İşverenin tüm ilanlarına gelen teklifler (tek listede). */
export async function GET(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });
  if (user.role !== 'client') {
    return NextResponse.json({ error: 'Bu sayfa sadece işverenler için.' }, { status: 403 });
  }

  const res = await db.query(
    `SELECT p.*, j.title AS job_title, j.status AS job_status, j.budget AS job_budget,
            u.name AS freelancer_name, u.skills AS freelancer_skills
     FROM proposals p
     JOIN jobs j ON j.id = p.job_id
     JOIN users u ON u.id = p.freelancer_id
     WHERE j.client_id = $1
     ORDER BY p.created_at DESC`,
    [user.id]
  );

  return NextResponse.json({ data: res.rows });
}
