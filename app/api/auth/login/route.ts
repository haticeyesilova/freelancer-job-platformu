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
  const ok = row.password_hash
    ? await bcrypt.compare(String(password), row.password_hash)
    : false;
  if (!ok) {
    return NextResponse.json(
      { error: 'Şifre hatalı. (Eski demo hesabıysa önce yeni hesap oluşturun.)' },
      { status: 401 }
    );
  }
  const { password_hash: _ph, ...user } = row;
  const out = NextResponse.json({ user });
  out.cookies.set({
    name: SESSION_COOKIE, value: String(user.id), httpOnly: true,
    sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30,
  });
  return out;
}
