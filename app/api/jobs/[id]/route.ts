import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const jobId = Number(id);
  const res = await db.query(
    `SELECT j.*, u.name AS client_name, COUNT(p.id)::int AS proposal_count
     FROM jobs j
     JOIN users u ON u.id = j.client_id
     LEFT JOIN proposals p ON p.job_id = j.id
     WHERE j.id = $1
     GROUP BY j.id, u.name`,
    [jobId]
  );
  if (res.rowCount === 0) return NextResponse.json({ error: 'İş bulunamadı.' }, { status: 404 });
  return NextResponse.json(res.rows[0]);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });
  const { id } = await params;
  const jobId = Number(id);

  const found = await db.query('SELECT * FROM jobs WHERE id = $1', [jobId]);
  if (found.rowCount === 0) return NextResponse.json({ error: 'İş bulunamadı.' }, { status: 404 });
  if (found.rows[0].client_id !== user.id) return NextResponse.json({ error: 'Sadece iş sahibi güncelleyebilir.' }, { status: 403 });

  const body = await req.json();
  const allowed: Record<string, unknown> = {};
  if (body.title !== undefined) {
    if (String(body.title).trim().length < 5) return NextResponse.json({ error: 'Başlık en az 5 karakter.' }, { status: 400 });
    allowed.title = String(body.title).trim();
  }
  if (body.description !== undefined) allowed.description = String(body.description);
  if (body.budget !== undefined) {
    if (Number(body.budget) <= 0) return NextResponse.json({ error: 'Bütçe 0’dan büyük olmalı.' }, { status: 400 });
    allowed.budget = Number(body.budget);
  }
  if (body.status !== undefined) {
    if (!['open', 'assigned', 'closed'].includes(body.status)) return NextResponse.json({ error: 'Geçersiz durum.' }, { status: 400 });
    // Durum makinesi: assigned -> closed, open -> closed izinli; closed geri açılmaz; open -> assigned sadece accept ile
    const cur = found.rows[0].status as string;
    if (cur === 'closed') return NextResponse.json({ error: 'Kapalı iş güncellenemez.' }, { status: 400 });
    if (body.status === 'assigned') return NextResponse.json({ error: 'Atama sadece teklif kabulü ile olur.' }, { status: 400 });
    allowed.status = body.status;
  }
  if (Object.keys(allowed).length === 0) return NextResponse.json({ error: 'Güncellenecek alan yok.' }, { status: 400 });

  const keys = Object.keys(allowed);
  const setSql = keys.map((k, idx) => `${k} = $${idx + 1}`).join(', ');
  const res = await db.query(`UPDATE jobs SET ${setSql} WHERE id = $${keys.length + 1} RETURNING *`, [...keys.map(k => allowed[k]), jobId]);
  return NextResponse.json(res.rows[0]);
}
