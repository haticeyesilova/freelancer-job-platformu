import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { validateJob } from '@/lib/validation';
import { getCategory } from '@/lib/job-meta';

const csv = (v: string | null) =>
  (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const user = await getUser(req);
  const onlyMine = sp.get('mine') === '1';

  const skills = csv(sp.get('skills'));
  const schedules = csv(sp.get('schedule'));
  const employment = csv(sp.get('employment'));
  const workStyles = csv(sp.get('workStyle'));
  const locations = csv(sp.get('location'));
  const levels = csv(sp.get('experience'));

  const minBudget = Math.max(0, Number(sp.get('minBudget') ?? 0) || 0);
  const maxBudget = Math.max(0, Number(sp.get('maxBudget') ?? 0) || 0);
  const status = sp.get('status') ?? 'open';
  const search = (sp.get('search') ?? '').trim();
  const sort = sp.get('sort') ?? 'newest';
  const category = getCategory(sp.get('category') ?? '');

  const page = Math.max(1, Number(sp.get('page') ?? 1) || 1);
  const limit = Math.min(50, Math.max(1, Number(sp.get('limit') ?? 12) || 12));
  const offset = (page - 1) * limit;

  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    where.push(sql.replace(/\?/g, `$${params.length}`));
  };

  // Kategori: ilgili yeteneklere sahip VEYA başlığında kategori anahtar kelimesi geçen ilanlar
  let relevanceSql: string | null = null;
  if (category) {
    params.push(category.skills);
    const skillsParam = `$${params.length}`;
    const titleConds = category.titleKeys.map((k) => {
      params.push(`%${k}%`);
      return `j.title ILIKE $${params.length}`;
    });
    where.push(`(j.skills && ${skillsParam}::text[]${titleConds.length ? ` OR ${titleConds.join(' OR ')}` : ''})`);
    // Varsayılan sıralamada en çok eşleşen yeteneğe sahip ilanlar önce gelsin
    relevanceSql = `(SELECT COUNT(*) FROM unnest(j.skills) AS cs WHERE cs = ANY(${skillsParam}::text[])) DESC`;
  }

  if (skills.length) add('j.skills && ?::text[]', skills);
  if (onlyMine) {
    if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });
    add('j.client_id = ?', user.id);
  }
  if (schedules.length) add('j.schedule = ANY(?::text[])', schedules);
  if (employment.length) add('j.employment_type = ANY(?::text[])', employment);
  if (workStyles.length) add('j.work_style = ANY(?::text[])', workStyles);
  if (locations.length) add('j.location = ANY(?::text[])', locations);
  if (levels.length) add('j.experience_level = ANY(?::text[])', levels);
  if (minBudget > 0) add('j.budget >= ?', minBudget);
  if (maxBudget > 0) add('j.budget <= ?', maxBudget);
  if (status && status !== 'all') add('j.status = ?', status);
  if (search) {
    params.push(`%${search}%`);
    const p = `$${params.length}`;
    where.push(
      `(j.title ILIKE ${p} OR j.description ILIKE ${p} OR u.name ILIKE ${p} ` +
      `OR EXISTS (SELECT 1 FROM unnest(j.skills) AS s WHERE s ILIKE ${p}) ` +
      `OR j.location ILIKE ${p} OR j.schedule ILIKE ${p} OR j.work_style ILIKE ${p} ` +
      `OR j.employment_type ILIKE ${p} OR j.experience_level ILIKE ${p})`
    );
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const ORDER: Record<string, string> = {
    newest: 'j.created_at DESC',
    oldest: 'j.created_at ASC',
    budget_desc: 'j.budget DESC',
    budget_asc: 'j.budget ASC',
    proposals: 'proposal_count DESC',
  };
  const orderSql = ORDER[sort] ?? ORDER.newest;
  // Kategori seçiliyken ve varsayılan sıralamada önce kategoriye uygunluk
  const finalOrderSql = relevanceSql && sort === 'newest'
    ? `${relevanceSql}, ${orderSql}`
    : orderSql;

  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM jobs j JOIN users u ON u.id = j.client_id
     ${whereSql}`,
    params
  );
  const total = countRes.rows[0].total as number;

  // N+1 YOK: proposal_count tek sorguda LEFT JOIN + GROUP BY ile gelir
  const dataRes = await db.query(
    `SELECT j.id, j.title, j.budget, j.skills, j.status, j.created_at, j.client_id,
            j.location, j.schedule, j.employment_type, j.work_style, j.experience_level,
            u.name AS client_name, COUNT(p.id)::int AS proposal_count
     FROM jobs j
     JOIN users u ON u.id = j.client_id
     LEFT JOIN proposals p ON p.job_id = j.id
     ${whereSql}
     GROUP BY j.id, u.name
     ORDER BY ${finalOrderSql}
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  // Filtre panelindeki seçenekler için mevcut değerler (facet)
  const facetRes = await db.query(
    `SELECT
       (SELECT array_agg(DISTINCT location ORDER BY location) FROM jobs) AS locations,
       (SELECT array_agg(DISTINCT schedule ORDER BY schedule) FROM jobs) AS schedules,
       (SELECT array_agg(DISTINCT employment_type ORDER BY employment_type) FROM jobs) AS employment,
       (SELECT array_agg(DISTINCT work_style ORDER BY work_style) FROM jobs) AS work_styles,
       (SELECT array_agg(DISTINCT experience_level ORDER BY experience_level) FROM jobs) AS levels,
       (SELECT array_agg(DISTINCT s ORDER BY s) FROM jobs j2, unnest(j2.skills) AS s) AS all_skills,
       (SELECT COUNT(*)::int FROM jobs) AS all_total`
  );

  return NextResponse.json({
    data: dataRes.rows,
    pagination: { page, limit, total },
    facets: facetRes.rows[0],
  });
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
    `INSERT INTO jobs (client_id, title, description, budget, skills,
                       location, schedule, employment_type, work_style, experience_level)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING id, title, status, created_at`,
    [
      user.id,
      String(body.title).trim(),
      String(body.description).trim(),
      Number(body.budget),
      Array.isArray(body.skills) ? body.skills : [],
      String(body.location ?? 'Remote'),
      String(body.schedule ?? 'Full-time'),
      String(body.employmentType ?? body.employment_type ?? 'Full day'),
      String(body.workStyle ?? body.work_style ?? 'Remote'),
      String(body.experience ?? body.experience_level ?? 'Mid'),
    ]
  );
  return NextResponse.json(res.rows[0], { status: 201 });
}
