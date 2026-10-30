import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });

  const res = await db.query(
    `SELECT j.id, j.title, j.budget, j.skills, j.status, j.created_at, j.location,
            j.schedule, j.employment_type, j.work_style, j.experience_level,
            u.name AS client_name, f.created_at AS favorited_at
     FROM favorites f
     JOIN jobs j ON j.id = f.job_id
     JOIN users u ON u.id = j.client_id
     WHERE f.user_id = $1
     ORDER BY f.created_at DESC`,
    [user.id]
  );
  return NextResponse.json({ ids: res.rows.map((r) => r.id), data: res.rows });
}

/** Favoriye ekle (tekrar çağrılsa da güvenli). */
export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Favoriye eklemek için giriş yapın.' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const jobId = Number(body?.jobId);
  if (!Number.isInteger(jobId) || jobId <= 0)
    return NextResponse.json({ error: 'Geçersiz iş.' }, { status: 400 });

  const job = await db.query('SELECT id FROM jobs WHERE id = $1', [jobId]);
  if (job.rowCount === 0) return NextResponse.json({ error: 'İş bulunamadı.' }, { status: 404 });

  await db.query(
    `INSERT INTO favorites (user_id, job_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [user.id, jobId]
  );
  return NextResponse.json({ ok: true, job_id: jobId, favorited: true }, { status: 201 });
}

/** Favoriden çıkar. */
export async function DELETE(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });

  const jobId = Number(req.nextUrl.searchParams.get('jobId'));
  if (!Number.isInteger(jobId) || jobId <= 0)
    return NextResponse.json({ error: 'Geçersiz iş.' }, { status: 400 });

  await db.query('DELETE FROM favorites WHERE user_id = $1 AND job_id = $2', [user.id, jobId]);
  return NextResponse.json({ ok: true, job_id: jobId, favorited: false });
}
