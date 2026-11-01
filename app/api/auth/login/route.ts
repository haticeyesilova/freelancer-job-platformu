import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { sessionCookieOptions, isSecureRequest } from '@/lib/auth';
import { PROFILE_COLUMNS, toProfileData } from '@/lib/profile';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { email, password } = body as { email?: string; password?: string };

    const normalizedEmail = String(email ?? '').trim().toLowerCase();
    const rawPassword = String(password ?? '');

    if (!normalizedEmail || !rawPassword) {
      return NextResponse.json({ error: 'E-posta ve şifre zorunlu.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Geçerli bir e-posta girin.' }, { status: 400 });
    }
    if (rawPassword.length > 200) {
      return NextResponse.json({ error: 'Şifre çok uzun.' }, { status: 400 });
    }

    let res;
    try {
      res = await db.query(
        `SELECT ${PROFILE_COLUMNS}, password_hash FROM users WHERE LOWER(email) = $1`,
        [normalizedEmail]
      );
    } catch (error) {
      // Profil kolonları migrate edilmemişse girişi engelleme: temel alanlarla devam et.
      console.error('[auth/login] profile columns unavailable, using core columns:', error);
      res = await db.query(
        `SELECT id, name, email, role, skills, created_at, password_hash
         FROM users WHERE LOWER(email) = $1`,
        [normalizedEmail]
      );
    }
    if (res.rowCount === 0) {
      return NextResponse.json({ error: 'Bu e-postayla kayıt bulunamadı. Kayıt olabilirsiniz.' }, { status: 401 });
    }

    const row = res.rows[0];
    if (!row.password_hash) {
      // Eski demo hesapların şifresi yok: ilk girişte verilen şifreyi kaydet.
      if (rawPassword.length < 6) {
        return NextResponse.json({ error: 'Şifre en az 6 karakter olmalı.' }, { status: 400 });
      }
      const fresh = await bcrypt.hash(rawPassword, 10);
      await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [fresh, row.id]);
    } else {
      const ok = await bcrypt.compare(rawPassword, row.password_hash);
      if (!ok) {
        return NextResponse.json({ error: 'Şifre hatalı.' }, { status: 401 });
      }
    }

    const user = toProfileData(row);
    const out = NextResponse.json({ user });
    out.cookies.set({ ...sessionCookieOptions(isSecureRequest(req)), value: String(user.id) });
    return out;
  } catch (error) {
    console.error('[auth/login]', error);
    return NextResponse.json(
      { error: 'Sunucuya ulaşılamadı. Lütfen tekrar deneyin.' },
      { status: 500 }
    );
  }
}
