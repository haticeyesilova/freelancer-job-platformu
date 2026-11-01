import { NextRequest } from 'next/server';
import { db } from './db';
import { PROFILE_COLUMNS, toProfileData, type ProfileData } from './profile';

export type DemoUser = ProfileData;

export const SESSION_COOKIE = 'fh_session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

/** Oturum çerezini tüm auth route'larında aynı ayarlarla üretir. */
export function sessionCookieOptions(secure = process.env.NODE_ENV === 'production') {
  return {
    name: SESSION_COOKIE,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure,
    path: '/',
    maxAge: SESSION_MAX_AGE,
  };
}

/**
 * İstek gerçekten HTTPS üzerinden mi geldi? Coolify/Cloudflare gibi ters
 * proxy'lerde NODE_ENV=production olsa bile domain http ile açılabilir;
 * bu durumda secure çerez tarayıcıda saklanmaz ve giriş "yapılmamış" görünür.
 */
export function isSecureRequest(req: NextRequest): boolean {
  const forwarded = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  return forwarded === 'https' || req.nextUrl.protocol === 'https:';
}

/** Yalnızca httpOnly oturum çerezindeki kullanıcı id'sini okur. */
export function getCookieUserId(req: NextRequest): number | null {
  const cookie = req.cookies.get(SESSION_COOKIE)?.value;
  if (!cookie) return null;
  const id = Number(cookie);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Cookie'deki kullanıcı id'sini okur (imzasız demo oturumu). */
export function getSessionUserId(req: NextRequest): number | null {
  // 1) httpOnly cookie (gerçek giriş)
  const cookieId = getCookieUserId(req);
  if (cookieId) return cookieId;
  // 2) Geriye uyumluluk: eski demo header
  const raw = req.headers.get('x-user-id') ?? req.nextUrl.searchParams.get('userId');
  const id = Number(raw);
  if (Number.isInteger(id) && id > 0) return id;
  return null;
}

export async function getUser(req: NextRequest): Promise<DemoUser | null> {
  const id = getSessionUserId(req);
  if (!id) return null;
  let res;
  try {
    res = await db.query(`SELECT ${PROFILE_COLUMNS} FROM users WHERE id = $1`, [id]);
  } catch (error) {
    // Profil kolonları henüz eklenmemiş olabilir (migration bekliyor).
    // Giriş akışının kilitlenmemesi için temel kolonlarla devam et.
    console.error('[auth] profile columns unavailable, using core columns:', error);
    res = await db.query(
      'SELECT id, name, email, role, skills, created_at FROM users WHERE id = $1',
      [id]
    );
  }
  if (res.rowCount === 0) return null;
  return toProfileData(res.rows[0]);
}

export function requireRole(user: DemoUser | null, role: 'client' | 'freelancer') {
  if (!user) return { error: 'Giriş gerekli.', status: 401 } as const;
  if (user.role !== role) return { error: `Bu işlem için ${role} rolü gerekli.`, status: 403 } as const;
  return null;
}
