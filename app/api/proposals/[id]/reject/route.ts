import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });
  const { id } = await params;
  const proposalId = Number(id);
  const found = await db.query(
    `SELECT p.id, p.status, j.client_id FROM proposals p JOIN jobs j ON j.id = p.job_id WHERE p.id = $1`,
    [proposalId]
  );
  if (found.rowCount === 0) return NextResponse.json({ error: 'Teklif bulunamadı.' }, { status: 404 });
  if (found.rows[0].client_id !== user.id) return NextResponse.json({ error: 'Sadece işveren reddedebilir.' }, { status: 403 });
  if (found.rows[0].status !== 'pending') return NextResponse.json({ error: 'Teklif beklemede değil.' }, { status: 400 });
  await db.query(`UPDATE proposals SET status = 'rejected' WHERE id = $1`, [proposalId]);
  return NextResponse.json({ ok: true, id: proposalId });
}
