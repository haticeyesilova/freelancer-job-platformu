import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { SESSION_COOKIE } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { email, password } = body as { email?: string; password?: string };
  if (!email || !password) {
    return NextResponse.json({ error: 'E-posta ve şifre zorunlu.' }, { status: 400 });
  }
  const res = await db.query(
    'SELECT id, name, email, role, skills, password_hash FROM users WHERE email = $1',
    [String(email).trim().toLowerCase()]
  );
  if (res.rowCount === 0) {
    return NextResponse.json({ error: 'Bu e-postayla kayıt bulunamadı.' }, { status: 401 });
  }
  const row = res.rows[0];
  // Eski demo hesapların password_hash'i yok: ilk girişte verilen şifreyi kaydet (hesap sahiplenme).
  if (!row.password_hash) {
    if (String(password).length < 6) {
      return NextResponse.json({ error: 'Şifre en az 6 karakter olmalı.' }, { status: 400 });
    }
    const fresh = await bcrypt.hash(String(password), 10);
    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [fresh, row.id]);
  } else {
    const ok = await bcrypt.compare(String(password), row.password_hash);
    if (!ok) {
      return NextResponse.json({ error: 'Şifre hatalı.' }, { status: 401 });
    }
  }
  const { password_hash: _ph, ...user } = row;
  const out = NextResponse.json({ user });
  out.cookies.set({
    name: SESSION_COOKIE, value: String(user.id), httpOnly: true,
    sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30,
  });
  return out;
}
