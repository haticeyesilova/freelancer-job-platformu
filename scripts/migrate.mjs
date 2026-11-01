import { Pool } from 'pg';
import fs from 'node:fs';

// .env dosyasından DATABASE_URL yükle (yoksa process.env)
if (!process.env.DATABASE_URL) {
  try {
    const env = fs.readFileSync(new URL('../.env', import.meta.url), 'utf8');
    const line = env.split('\n').find((l) => l.startsWith('DATABASE_URL='));
    if (line) process.env.DATABASE_URL = line.slice('DATABASE_URL='.length).trim();
  } catch { /* .env yok */ }
}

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
  // Favoriler (giriş yapan kullanıcı -> iş)
  `CREATE TABLE IF NOT EXISTS favorites (
     user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     job_id     INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (user_id, job_id)
   )`,
  `CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id, created_at DESC)`,
  // Ön yazı minimum uzunluk 50 -> 20
  `ALTER TABLE proposals DROP CONSTRAINT IF EXISTS proposals_cover_letter_check`,
  `ALTER TABLE proposals ADD CONSTRAINT proposals_cover_letter_check CHECK (char_length(cover_letter) >= 20)`,
  // E-posta + şifre ile giriş
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT ''`,
  // Kullanıcının kendi kurguladığı profil alanları
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS headline VARCHAR(160) NOT NULL DEFAULT ''`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS location VARCHAR(120) NOT NULL DEFAULT ''`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC(10,2)`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS experience_years INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS availability VARCHAR(80) NOT NULL DEFAULT 'Müsait'`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS website VARCHAR(200) NOT NULL DEFAULT ''`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS portfolio_url VARCHAR(300) NOT NULL DEFAULT ''`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS languages TEXT[] NOT NULL DEFAULT '{}'`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS education TEXT[] NOT NULL DEFAULT '{}'`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS experience TEXT[] NOT NULL DEFAULT '{}'`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS custom_sections JSONB NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS accent VARCHAR(20) NOT NULL DEFAULT 'emerald'`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_public BOOLEAN NOT NULL DEFAULT true`,
  `ALTER TABLE users DROP CONSTRAINT IF EXISTS users_experience_years_check`,
  `ALTER TABLE users ADD CONSTRAINT users_experience_years_check CHECK (experience_years >= 0 AND experience_years <= 70)`,
];

for (const sql of MIGRATIONS) {
  await pool.query(sql);
}
console.log(`migrations applied (${MIGRATIONS.length})`);
await pool.end();
