import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { PROFILE_COLUMNS, toProfileData } from '@/lib/profile';
import { getCookieUserId } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Geçersiz kullanıcı.' }, { status: 400 });
  }

  const res = await db.query(`SELECT ${PROFILE_COLUMNS} FROM users WHERE id = $1`, [id]);
  if (res.rowCount === 0) {
    return NextResponse.json({ error: 'Kullanıcı bulunamadı.' }, { status: 404 });
  }
  const profile = toProfileData(res.rows[0]);

  const isSelf = getCookieUserId(req) === profile.id;
  if (!profile.profile_public && !isSelf) {
    return NextResponse.json({ error: 'Bu profil gizli.' }, { status: 403 });
  }

  const [stats, reviews] = await Promise.all([
    db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM jobs WHERE client_id = $1 AND status = 'closed') AS completed_jobs,
         (SELECT COUNT(*)::int FROM proposals WHERE freelancer_id = $1) AS total_proposals,
         (SELECT COUNT(*)::int FROM reviews WHERE reviewee_id = $1) AS review_count`,
      [id]
    ),
    db.query(
      `SELECT r.stars, r.comment, r.created_at, u.name AS reviewer_name
       FROM reviews r JOIN users u ON u.id = r.reviewer_id
       WHERE r.reviewee_id = $1
       ORDER BY r.created_at DESC LIMIT 10`,
      [id]
    ),
  ]);

  return NextResponse.json({
    user: profile,
    stats: stats.rows[0] ?? { completed_jobs: 0, total_proposals: 0, review_count: 0 },
    reviews: reviews.rows,
  });
}
