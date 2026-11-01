import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { sessionCookieOptions, isSecureRequest } from '@/lib/auth';
import { PROFILE_COLUMNS, toProfileData } from '@/lib/profile';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { name, email, password, role } = body as {
      name?: string; email?: string; password?: string; role?: string;
    };

    const cleanName = String(name ?? '').trim().replace(/\s+/g, ' ');
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    const rawPassword = String(password ?? '');
    const cleanRole = String(role ?? '').trim().toLowerCase();

    if (cleanName.length < 2) {
      return NextResponse.json({ error: 'İsim en az 2 karakter olmalı.' }, { status: 400 });
    }
    if (cleanName.length > 120) {
      return NextResponse.json({ error: 'İsim en fazla 120 karakter olabilir.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ error: 'Geçerli bir e-posta girin.' }, { status: 400 });
    }
    if (cleanEmail.length > 180) {
      return NextResponse.json({ error: 'E-posta çok uzun.' }, { status: 400 });
    }
    if (rawPassword.length < 6) {
      return NextResponse.json({ error: 'Şifre en az 6 karakter olmalı.' }, { status: 400 });
    }
    if (rawPassword.length > 72) {
      return NextResponse.json({ error: 'Şifre en fazla 72 karakter olabilir.' }, { status: 400 });
    }
    if (cleanRole !== 'client' && cleanRole !== 'freelancer') {
      return NextResponse.json({ error: 'Rol seçin: işveren veya freelancer.' }, { status: 400 });
    }

    const existing = await db.query('SELECT 1 FROM users WHERE LOWER(email) = $1', [cleanEmail]);
    if (existing.rowCount && existing.rowCount > 0) {
      return NextResponse.json({ error: 'Bu e-posta zaten kayıtlı. Giriş yapın.' }, { status: 409 });
    }

    const hash = await bcrypt.hash(rawPassword, 10);
    const headline = cleanRole === 'client' ? 'Proje sahibi' : 'Freelance Uzman';
    const res = await db.query(
      `INSERT INTO users (name, email, password_hash, role, headline) VALUES ($1, $2, $3, $4, $5)
       RETURNING ${PROFILE_COLUMNS}`,
      [cleanName, cleanEmail, hash, cleanRole, headline]
    );
    const user = toProfileData(res.rows[0]);
    const out = NextResponse.json({ user }, { status: 201 });
    out.cookies.set({ ...sessionCookieOptions(isSecureRequest(req)), value: String(user.id) });
    return out;
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e && (e as { code: string }).code === '23505') {
      return NextResponse.json({ error: 'Bu e-posta zaten kayıtlı. Giriş yapın.' }, { status: 409 });
    }
    console.error('[auth/register]', e);
    return NextResponse.json(
      { error: 'Kayıt oluşturulamadı. Lütfen tekrar deneyin.' },
      { status: 500 }
    );
  }
}
