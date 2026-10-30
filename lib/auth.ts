import { NextRequest } from 'next/server';
import { db } from './db';

export type DemoUser = {
  id: number;
  name: string;
  email: string;
  role: 'client' | 'freelancer';
  skills: string[];
};

export const SESSION_COOKIE = 'fh_session';

/** Cookie'deki kullanıcı id'sini okur (imzasız demo oturumu). */
export function getSessionUserId(req: NextRequest): number | null {
  // 1) httpOnly cookie (gerçek giriş)
  const cookie = req.cookies.get(SESSION_COOKIE)?.value;
  if (cookie) {
    const id = Number(cookie);
    if (Number.isInteger(id) && id > 0) return id;
  }
  // 2) Geriye uyumluluk: eski demo header
  const raw = req.headers.get('x-user-id') ?? req.nextUrl.searchParams.get('userId');
  const id = Number(raw);
  if (Number.isInteger(id) && id > 0) return id;
  return null;
}

export async function getUser(req: NextRequest): Promise<DemoUser | null> {
  const id = getSessionUserId(req);
  if (!id) return null;
  const res = await db.query('SELECT id, name, email, role, skills FROM users WHERE id = $1', [id]);
  if (res.rowCount === 0) return null;
  return res.rows[0] as DemoUser;
}

export function requireRole(user: DemoUser | null, role: 'client' | 'freelancer') {
  if (!user) return { error: 'Giriş gerekli.', status: 401 } as const;
  if (user.role !== role) return { error: `Bu işlem için ${role} rolü gerekli.`, status: 403 } as const;
  return null;
}
