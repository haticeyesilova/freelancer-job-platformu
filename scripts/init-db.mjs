import fs from 'node:fs';
import { Pool } from 'pg';

const url = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/proje08_freelance';
const pool = new Pool({ connectionString: url });

// 1) Şema (varsa dokunmaz, yoksa oluşturur)
const schema = fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
await pool.query(schema);
console.log('applied db/schema.sql');

// 2) Migrasyonlar (mevcut DB'ye yeni kolonları ekler)
await import('./migrate.mjs');

// 3) Örnek veri (50 ilan) — başlığa göre idempotent upsert
await import('./seed-jobs.mjs');

// 4) Test kullanıcılarına örnek profiller
await import('./seed-profiles.mjs');

await pool.end();
console.log('init done');
