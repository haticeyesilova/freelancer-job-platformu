import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { validateProposal } from '@/lib/validation';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });
  const { id } = await params;
  const jobId = Number(id);
  const job = await db.query('SELECT id, client_id FROM jobs WHERE id = $1', [jobId]);
  if (job.rowCount === 0) return NextResponse.json({ error: 'İş bulunamadı.' }, { status: 404 });
  if (job.rows[0].client_id !== user.id) return NextResponse.json({ error: 'Sadece işveren görebilir.' }, { status: 403 });
  const res = await db.query(
    `SELECT p.*, u.name AS freelancer_name FROM proposals p JOIN users u ON u.id = p.freelancer_id WHERE p.job_id = $1 ORDER BY p.created_at DESC`,
    [jobId]
  );
  return NextResponse.json({ data: res.rows });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Teklif vermek için giriş yapmalısın.' }, { status: 401 });

  const { id } = await params;
  const jobId = Number(id);
  const body = await req.json().catch(() => ({}));
  const { price, cover_letter } = body;

  const err = validateProposal({ price, cover_letter });
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const job = await db.query('SELECT id, status, client_id FROM jobs WHERE id = $1', [jobId]);
  if (job.rowCount === 0) return NextResponse.json({ error: 'İş bulunamadı.' }, { status: 404 });
  if (job.rows[0].status !== 'open') return NextResponse.json({ error: 'Bu iş tekliflere kapalı.' }, { status: 400 });
  if (job.rows[0].client_id === user.id) return NextResponse.json({ error: 'Kendi işinize teklif veremezsiniz.' }, { status: 403 });

  try {
    const res = await db.query(
      `INSERT INTO proposals (job_id, freelancer_id, price, cover_letter)
       VALUES ($1, $2, $3, $4) RETURNING id, job_id, freelancer_id, price, status`,
      [jobId, user.id, price, String(cover_letter).trim()]
    );
    return NextResponse.json(res.rows[0], { status: 201 });
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e && (e as { code: string }).code === '23505') {
      return NextResponse.json({ error: 'Bu işe zaten teklif verdiniz.' }, { status: 409 });
    }
    if (typeof e === 'object' && e !== null && 'code' in e && (e as { code: string }).code === '23514') {
      return NextResponse.json({ error: 'Ön yazı çok kısa.' }, { status: 400 });
    }
    throw e;
  }
}
