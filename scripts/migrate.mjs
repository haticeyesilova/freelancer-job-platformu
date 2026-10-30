import { Pool } from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL tanımlı değil.');
  process.exit(1);
}

const pool = new Pool({ connectionString: url });

/** Idempotent şema migrasyonu — mevcut DB'ye yeni kolonları ekler. */
const MIGRATIONS = [
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS location VARCHAR(120) NOT NULL DEFAULT 'Remote'`,
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS schedule VARCHAR(40) NOT NULL DEFAULT 'Full-time'`,
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS employment_type VARCHAR(40) NOT NULL DEFAULT 'Full day'`,
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS work_style VARCHAR(40) NOT NULL DEFAULT 'Remote'`,
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS experience_level VARCHAR(20) NOT NULL DEFAULT 'Mid'`,
  `CREATE INDEX IF NOT EXISTS idx_jobs_budget ON jobs(budget)`,
  `CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs(created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_jobs_filters ON jobs(location, schedule, employment_type, work_style)`,
  `CREATE TABLE IF NOT EXISTS reviews (
     id          SERIAL PRIMARY KEY,
     job_id      INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
     reviewer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     reviewee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     stars       INTEGER NOT NULL CHECK (stars >= 1 AND stars <= 5),
     comment     TEXT NOT NULL DEFAULT '',
     created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_job ON reviews(job_id)`,
  // Upsert için benzersiz başlık (önce tekilleştir)
  `DELETE FROM jobs a USING jobs b WHERE a.id > b.id AND a.title = b.title`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_title_unique ON jobs(title)`,
];

for (const sql of MIGRATIONS) {
  await pool.query(sql);
}
console.log(`migrations applied (${MIGRATIONS.length})`);
await pool.end();
