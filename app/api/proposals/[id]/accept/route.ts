import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });

  const { id } = await params;
  const proposalId = Number(id);

  const found = await db.query(
    `SELECT p.id, p.job_id, p.status, j.client_id, j.status AS job_status
     FROM proposals p JOIN jobs j ON j.id = p.job_id WHERE p.id = $1`,
    [proposalId]
  );
  if (found.rowCount === 0) return NextResponse.json({ error: 'Teklif bulunamadı.' }, { status: 404 });
  const row = found.rows[0];
  if (row.client_id !== user.id) return NextResponse.json({ error: 'Sadece işveren kabul edebilir.' }, { status: 403 });
  if (row.job_status !== 'open') return NextResponse.json({ error: 'İş zaten atandı/kapandı.' }, { status: 400 });
  if (row.status !== 'pending') return NextResponse.json({ error: 'Teklif beklemede değil.' }, { status: 400 });

  const client = await (db as unknown as { connect: () => Promise<{ query: (t: string, p?: unknown[]) => Promise<unknown>; release: () => void }> }).connect();
  try {
    await client.query('BEGIN');
    await client.query(`UPDATE proposals SET status = 'accepted' WHERE id = $1`, [proposalId]);
    await client.query(`UPDATE proposals SET status = 'rejected' WHERE job_id = $1 AND id <> $2 AND status = 'pending'`, [row.job_id, proposalId]);
    await client.query(`UPDATE jobs SET status = 'assigned' WHERE id = $1`, [row.job_id]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }

  const count = await db.query(`SELECT COUNT(*)::int AS c FROM proposals WHERE job_id = $1 AND status = 'rejected'`, [row.job_id]);
  return NextResponse.json({ ok: true, job_id: row.job_id, accepted_proposal_id: proposalId, rejected_count: count.rows[0].c });
}
