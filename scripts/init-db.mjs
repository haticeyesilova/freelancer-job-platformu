import fs from 'node:fs';
import { Pool } from 'pg';

const url = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/proje08_freelance';
const pool = new Pool({ connectionString: url });

for (const f of ['db/schema.sql', 'db/seed.sql']) {
  const sql = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  await pool.query(sql);
  console.log(`applied ${f}`);
}
await pool.end();
console.log('done');
