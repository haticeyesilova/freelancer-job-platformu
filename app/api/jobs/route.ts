import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { validateJob } from '@/lib/validation';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const skills = (sp.get('skills') ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const minBudget = Number(sp.get('minBudget') ?? 0) || 0;
  const status = sp.get('status') ?? 'open';
  const search = (sp.get('search') ?? '').trim();
  const page = Math.max(1, Number(sp.get('page') ?? 1) || 1);
  const limit = Math.min(50, Math.max(1, Number(sp.get('limit') ?? 10) || 10));
  const offset = (page - 1) * limit;

  const where: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  if (skills.length > 0) { where.push(`j.skills @> $${i}::text[]`); params.push(skills); i++; }
  if (minBudget > 0) { where.push(`j.budget >= $${i}`); params.push(minBudget); i++; }
  if (status !== 'all') { where.push(`j.status = $${i}`); params.push(status); i++; }
  if (search) { where.push(`(j.title ILIKE $${i} OR j.description ILIKE $${i})`); params.push(`%${search}%`); i++; }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRes = await db.query(`SELECT COUNT(*)::int AS total FROM jobs j ${whereSql}`, params);
  const total = countRes.rows[0].total as number;

  // N+1 YOK: proposal_count tek sorguda LEFT JOIN + GROUP BY ile gelir
  const dataRes = await db.query(
    `SELECT j.id, j.title, j.budget, j.skills, j.status, j.created_at,
            u.name AS client_name, COUNT(p.id)::int AS proposal_count
     FROM jobs j
     JOIN users u ON u.id = j.client_id
     LEFT JOIN proposals p ON p.job_id = j.id
     ${whereSql}
     GROUP BY j.id, u.name
     ORDER BY j.created_at DESC
     LIMIT $${i} OFFSET $${i + 1}`,
    [...params, limit, offset]
  );

  return NextResponse.json({ data: dataRes.rows, pagination: { page, limit, total } });
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });
  if (user.role !== 'freelancer' && user.role !== 'client') return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });
  if (user.role !== 'client') return NextResponse.json({ error: 'Sadece işveren ilan açabilir.' }, { status: 403 });

  const body = await req.json();
  const err = validateJob(body);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const res = await db.query(
    `INSERT INTO jobs (client_id, title, description, budget, skills)
     VALUES ($1, $2, $3, $4, $5) RETURNING id, title, status, created_at`,
    [user.id, String(body.title).trim(), String(body.description).trim(), Number(body.budget), Array.isArray(body.skills) ? body.skills : []]
  );
  return NextResponse.json(res.rows[0], { status: 201 });
}
