import fs from 'node:fs';
import { Pool } from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL tanımlı değil.');
  process.exit(1);
}
const pool = new Pool({ connectionString: url });

const jobs = JSON.parse(fs.readFileSync(new URL('../db/jobs.seed.json', import.meta.url), 'utf8'));

/* ---------- 1) İşveren (client) kullanıcıları ---------- */
const CLIENTS = [
  ['Acme Ltd', 'client@acme.test'],
  ['Nova Digital', 'contact@novadigital.test'],
  ['VeriSoft', 'jobs@verisoft.test'],
  ['Anadolu Teknoloji', 'hr@anadoluteknoloji.test'],
  ['BlueWave Studio', 'info@bluewavestudio.test'],
  ['E-Ticaret Group', 'ik@eticaretgroup.test'],
  ['Bulut Teknoloji', 'career@bulutteknoloji.test'],
  ['Kırmızı Ajans', 'hello@kirmiziajans.test'],
  ['Finans Labs', 'talent@finanslabs.test'],
  ['Sağlık Bilişim', 'proje@saglikbilisim.test'],
];

const clientIds = new Map();
for (const [name, email] of CLIENTS) {
  const res = await pool.query(
    `INSERT INTO users (name, email, role, skills) VALUES ($1, $2, 'client', '{}')
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [name, email]
  );
  clientIds.set(name, res.rows[0].id);
}
console.log(`clients ready: ${clientIds.size}`);

/* ---------- 2) Freelancer kullanıcıları (teklif sayıları için) ---------- */
const FREELANCERS = [
  ['Elif Demir', 'elif@test.com', ['react', 'nextjs', 'tailwind']],
  ['Mert Kaya', 'mert@test.com', ['node', 'postgresql', 'react']],
  ['Zeynep Arslan', 'zeynep@test.com', ['figma', 'seo', 'branding']],
  ['Burak Şen', 'burak@test.com', ['python', 'docker', 'devops']],
  ['Selin Yıldız', 'selin@test.com', ['typescript', 'antd', 'recharts']],
  ['Ozan Kılıç', 'ozan@test.com', ['mobile', 'flutter', 'reactnative']],
];
const freelancerIds = [];
for (const [name, email, skills] of FREELANCERS) {
  const res = await pool.query(
    `INSERT INTO users (name, email, role, skills) VALUES ($1, $2, 'freelancer', $3)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
    [name, email, skills]
  );
  freelancerIds.push(res.rows[0].id);
}
console.log(`freelancers ready: ${freelancerIds.length}`);

/* ---------- 3) İlanlar (başlığa göre idempotent upsert) ---------- */
let inserted = 0;
let updated = 0;
for (const j of jobs) {
  const clientId = clientIds.get(j.client) ?? clientIds.get('Acme Ltd');
  const createdAt = new Date(Date.now() - j.days_ago * 86400000).toISOString();
  const res = await pool.query(
    `INSERT INTO jobs (client_id, title, description, budget, skills, status,
                       location, schedule, employment_type, work_style, experience_level, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     ON CONFLICT (title) DO UPDATE SET
       description     = EXCLUDED.description,
       budget          = EXCLUDED.budget,
       skills          = EXCLUDED.skills,
       status          = EXCLUDED.status,
       location        = EXCLUDED.location,
       schedule        = EXCLUDED.schedule,
       employment_type = EXCLUDED.employment_type,
       work_style      = EXCLUDED.work_style,
       experience_level= EXCLUDED.experience_level
     RETURNING id, (xmax = 0) AS is_insert`,
    [
      clientId, j.title, j.description, j.budget, j.skills, j.status,
      j.location, j.schedule, j.employment_type, j.work_style, j.experience_level, createdAt,
    ]
  );
  if (res.rows[0].is_insert) inserted++; else updated++;
}
console.log(`jobs: +${inserted} inserted, ${updated} updated`);

/* ---------- 4) Teklifler (applicant sayıları) ---------- */
const allJobs = await pool.query('SELECT id FROM jobs ORDER BY id');
const jobIds = allJobs.rows.map((r) => r.id);
const cover = (i) =>
  `Bu ilan için benzer projelerde çalıştım; ${i}. deneyimime dayanarak istenen kapsamı 3 hafta içinde teslim edebilirim, ilk görüşmede detayları paylaşayım.`;

let proposals = 0;
for (let i = 0; i < jobIds.length; i++) {
  const jobId = jobIds[i];
  const count = (i * 7) % 5; // 0-4 arası deterministik dağılım
  for (let k = 0; k < count; k++) {
    const freelancerId = freelancerIds[(i + k) % freelancerIds.length];
    const res = await pool.query(
      `INSERT INTO proposals (job_id, freelancer_id, price, cover_letter)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (job_id, freelancer_id) DO NOTHING`,
      [jobId, freelancerId, 3000 + ((i * 37 + k * 911) % 27000), cover(i + k)]
    );
    proposals += res.rowCount;
  }
}
console.log(`proposals: +${proposals}`);

/* ---------- 5) Özet ---------- */
const total = await pool.query('SELECT COUNT(*)::int AS c FROM jobs');
const byStatus = await pool.query('SELECT status, COUNT(*)::int AS c FROM jobs GROUP BY status ORDER BY status');
console.log(`total jobs: ${total.rows[0].c}`);
console.log('by status:', byStatus.rows.map((r) => `${r.status}=${r.c}`).join(' '));

await pool.end();
console.log('seed done');
