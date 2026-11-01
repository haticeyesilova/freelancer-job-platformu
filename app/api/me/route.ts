import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUser, getCookieUserId } from '@/lib/auth';
import { PROFILE_COLUMNS, toProfileData, validateProfileInput } from '@/lib/profile';

export async function GET(req: NextRequest) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });
  return NextResponse.json({ user });
}

/** Giriş yapan kullanıcı yalnızca kendi profilini düzenleyebilir. */
export async function PATCH(req: NextRequest) {
  const id = getCookieUserId(req);
  if (!id) return NextResponse.json({ error: 'Giriş gerekli.' }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 });
  }

  const parsed = validateProfileInput(body as Record<string, unknown>);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const v = parsed.value;

  try {
    const res = await db.query(
      `UPDATE users SET
         name = $2,
         headline = $3,
         bio = $4,
         location = $5,
         hourly_rate = $6,
         experience_years = $7,
         availability = $8,
         website = $9,
         portfolio_url = $10,
         languages = $11,
         education = $12,
         experience = $13,
         skills = $14,
         custom_sections = $15::jsonb,
         accent = $16,
         avatar_url = $17,
         profile_public = $18
       WHERE id = $1
       RETURNING ${PROFILE_COLUMNS}`,
      [
        id, v.name, v.headline, v.bio, v.location, v.hourly_rate,
        v.experience_years, v.availability, v.website, v.portfolio_url,
        v.languages, v.education, v.experience, v.skills,
        JSON.stringify(v.custom_sections), v.accent, v.avatar_url, v.profile_public,
      ]
    );
    if (res.rowCount === 0) {
      return NextResponse.json({ error: 'Kullanıcı bulunamadı.' }, { status: 404 });
    }
    return NextResponse.json({ user: toProfileData(res.rows[0]) });
  } catch (e) {
    console.error('[api/me PATCH]', e);
    return NextResponse.json({ error: 'Profil kaydedilemedi. Lütfen tekrar deneyin.' }, { status: 500 });
  }
}
