import fs from 'node:fs';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

if (!process.env.DATABASE_URL) {
  try {
    const env = fs.readFileSync(new URL('../.env', import.meta.url), 'utf8');
    const line = env.split('\n').find((l) => l.startsWith('DATABASE_URL='));
    if (line) process.env.DATABASE_URL = line.slice('DATABASE_URL='.length).trim();
  } catch {}
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const hash = await bcrypt.hash('123456', 10);
const r = await pool.query(`UPDATE users SET password_hash = $1 WHERE password_hash IS NULL OR password_hash = ''`, [hash]);
console.log('passwords set:', r.rowCount);
const c = await pool.query('SELECT COUNT(*)::int AS c FROM jobs');
console.log('jobs:', c.rows[0].c);
await pool.end();
