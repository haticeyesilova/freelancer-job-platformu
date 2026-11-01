/**
 * Container başlangıcında çalışır:
 *  1) Şema migrasyonlarını uygular (idempotent)
 *  2) İlan tablosu eksikse örnek 50 ilanı yükler (idempotent upsert)
 * Hata durumunda sunucunun açılmasını engellemez.
 */
import { Pool } from 'pg';
import fs from 'node:fs';
import bcrypt from 'bcryptjs';

const url = process.env.DATABASE_URL;
if (!url) {
  console.log('[ensure-db] DATABASE_URL yok, atlanıyor.');
  process.exit(0);
}

const pool = new Pool({ connectionString: url });

const MIGRATIONS = [
  // E-posta + şifre ile giriş (eski DB'lerde bu kolon yoktu)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS rating NUMERIC(2,1) NOT NULL DEFAULT 0`,
  // Kullanıcının kendi kurguladığı profil alanları (giriş sorgusu bunları okur)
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
  // Favoriler (giriş yapan kullanıcı -> iş)
  `CREATE TABLE IF NOT EXISTS favorites (
     user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     job_id     INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (user_id, job_id)
   )`,
  `CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS reviews (
     id          SERIAL PRIMARY KEY,
     job_id      INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
     reviewer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     reviewee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     stars       INTEGER NOT NULL CHECK (stars >= 1 AND stars <= 5),
     comment     TEXT NOT NULL DEFAULT '',
     created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS location VARCHAR(120) NOT NULL DEFAULT 'Remote'`,
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS schedule VARCHAR(40) NOT NULL DEFAULT 'Full-time'`,
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS employment_type VARCHAR(40) NOT NULL DEFAULT 'Full day'`,
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS work_style VARCHAR(40) NOT NULL DEFAULT 'Remote'`,
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS experience_level VARCHAR(20) NOT NULL DEFAULT 'Mid'`,
  `CREATE INDEX IF NOT EXISTS idx_jobs_budget ON jobs(budget)`,
  `CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs(created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_jobs_filters ON jobs(location, schedule, employment_type, work_style)`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_job ON reviews(job_id)`,
  `DELETE FROM jobs a USING jobs b WHERE a.id > b.id AND a.title = b.title`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_title_unique ON jobs(title)`,
  // Ön yazı minimum uzunluk 50 -> 20
  `ALTER TABLE proposals DROP CONSTRAINT IF EXISTS proposals_cover_letter_check`,
  `ALTER TABLE proposals ADD CONSTRAINT proposals_cover_letter_check CHECK (char_length(cover_letter) >= 20)`,
];

async function waitForDb(attempts = 15) {
  for (let i = 1; i <= attempts; i++) {
    try {
      await pool.query('SELECT 1');
      return true;
    } catch {
      console.log(`[ensure-db] veritabanı hazır değil (deneme ${i}/${attempts})...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  return false;
}

async function main() {
  if (!(await waitForDb())) {
    console.log('[ensure-db] veritabanına ulaşılamadı, migrasyon atlanıyor.');
    await pool.end();
    return;
  }

  // 1) Şema — tablolar yoksa oluştur, varsa dokunma
  try {
    const { rows } = await pool.query(
      `SELECT COUNT(*)::int AS c FROM information_schema.tables WHERE table_schema='public' AND table_name='jobs'`
    );
    if (rows[0].c === 0) {
      const schema = fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
      await pool.query(schema);
      console.log('[ensure-db] şema oluşturuldu (db/schema.sql).');
    } else {
      console.log('[ensure-db] şema mevcut, migrasyonlara geçiliyor.');
    }
  } catch (e) {
    console.error('[ensure-db] şema hatası:', e.message);
  }

  // 2) Migrasyonlar — her biri bağımsız; biri hata verse diğerleri devam eder
  let applied = 0;
  for (const sql of MIGRATIONS) {
    try {
      await pool.query(sql);
      applied++;
    } catch (e) {
      console.error('[ensure-db] migrasyon hatası:', e.message);
    }
  }
  console.log(`[ensure-db] migrasyonlar uygulandı (${applied}/${MIGRATIONS.length}).`);

  // 2) Seed — yalnızca ilan tablosu eksikse
  try {
    const { rows } = await pool.query('SELECT COUNT(*)::int AS c FROM jobs');
    const count = rows[0].c;
    if (count < 50) {
      console.log(`[ensure-db] ilan sayısı ${count}, seed çalıştırılıyor...`);
      const jobs = JSON.parse(fs.readFileSync(new URL('../db/jobs.seed.json', import.meta.url), 'utf8'));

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
        const r = await pool.query(
          `INSERT INTO users (name, email, role, skills) VALUES ($1,$2,'client','{}')
           ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
          [name, email]
        );
        clientIds.set(name, r.rows[0].id);
      }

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
        const r = await pool.query(
          `INSERT INTO users (name, email, role, skills) VALUES ($1,$2,'freelancer',$3)
           ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
          [name, email, skills]
        );
        freelancerIds.push(r.rows[0].id);
      }

      for (const j of jobs) {
        const clientId = clientIds.get(j.client) ?? clientIds.get('Acme Ltd');
        const createdAt = new Date(Date.now() - j.days_ago * 86400000).toISOString();
        await pool.query(
          `INSERT INTO jobs (client_id, title, description, budget, skills, status,
                             location, schedule, employment_type, work_style, experience_level, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           ON CONFLICT (title) DO UPDATE SET
             description = EXCLUDED.description, budget = EXCLUDED.budget, skills = EXCLUDED.skills,
             status = EXCLUDED.status, location = EXCLUDED.location, schedule = EXCLUDED.schedule,
             employment_type = EXCLUDED.employment_type, work_style = EXCLUDED.work_style,
             experience_level = EXCLUDED.experience_level`,
          [clientId, j.title, j.description, j.budget, j.skills, j.status,
           j.location, j.schedule, j.employment_type, j.work_style, j.experience_level, createdAt]
        );
      }

      const jobIds = (await pool.query('SELECT id FROM jobs ORDER BY id')).rows.map((r) => r.id);
      for (let i = 0; i < jobIds.length; i++) {
        const n = (i * 7) % 5;
        for (let k = 0; k < n; k++) {
          await pool.query(
            `INSERT INTO proposals (job_id, freelancer_id, price, cover_letter) VALUES ($1,$2,$3,$4)
             ON CONFLICT (job_id, freelancer_id) DO NOTHING`,
            [jobIds[i], freelancerIds[(i + k) % freelancerIds.length], 3000 + ((i * 37 + k * 911) % 27000),
             `Bu ilan için benzer projelerde çalıştım; ${i + k}. deneyimime dayanarak istenen kapsamı 3 hafta içinde teslim edebilirim, ilk görüşmede detayları paylaşayım.`]
          );
        }
      }
      const after = (await pool.query('SELECT COUNT(*)::int AS c FROM jobs')).rows[0].c;
      console.log(`[ensure-db] seed tamamlandı. Toplam ilan: ${after}`);
    } else {
      console.log(`[ensure-db] ilanlar zaten yüklü (${count}), seed atlanıyor.`);
    }
  } catch (e) {
    console.error('[ensure-db] seed hatası:', e.message);
  }

  // 3) Demo hesapların şifresi: 123456 (yalnızca şifresi olmayanlar)
  try {
    const hash = await bcrypt.hash('123456', 10);
    const r = await pool.query(
      `UPDATE users SET password_hash = $1 WHERE password_hash IS NULL OR password_hash = ''`,
      [hash]
    );
    if (r.rowCount) console.log(`[ensure-db] demo şifreleri tanımlandı (${r.rowCount} hesap).`);
  } catch (e) {
    console.error('[ensure-db] şifre seed hatası:', e.message);
  }

  await pool.end();
}

main().catch((e) => {
  console.error('[ensure-db] beklenmeyen hata:', e.message);
  process.exit(0); // sunucunun açılmasını engelleme
});
