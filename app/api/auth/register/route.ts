import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { SESSION_COOKIE } from '@/lib/auth';

function sessionCookie(id: number) {
  return {
    name: SESSION_COOKIE,
    value: String(id),
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  };
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { name, email, password, role } = body as {
    name?: string; email?: string; password?: string; role?: string;
  };
  if (!name || String(name).trim().length < 2) {
    return NextResponse.json({ error: 'İsim en az 2 karakter olmalı.' }, { status: 400 });
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
    return NextResponse.json({ error: 'Geçerli bir e-posta girin.' }, { status: 400 });
  }
  if (!password || String(password).length < 6) {
    return NextResponse.json({ error: 'Şifre en az 6 karakter olmalı.' }, { status: 400 });
  }
  if (role !== 'client' && role !== 'freelancer') {
    return NextResponse.json({ error: 'Rol seçin: işveren veya freelancer.' }, { status: 400 });
  }
  const hash = await bcrypt.hash(String(password), 10);
  try {
    const res = await db.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, skills`,
      [String(name).trim(), String(email).trim().toLowerCase(), hash, role]
    );
    const user = res.rows[0];
    const res2 = NextResponse.json({ user });
    res2.cookies.set(sessionCookie(user.id));
    return res2;
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e && (e as { code: string }).code === '23505') {
      return NextResponse.json({ error: 'Bu e-posta zaten kayıtlı. Giriş yapın.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Kayıt başarısız.' }, { status: 500 });
  }
}
