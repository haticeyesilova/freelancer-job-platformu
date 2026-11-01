import { cookies } from 'next/headers';
import Link from 'next/link';
import { db } from '@/lib/db';
import { PROFILE_COLUMNS, toProfileData } from '@/lib/profile';
import ProfileView, { type ProfileReview } from '@/components/ProfileView';
import { SESSION_COOKIE } from '@/lib/auth';

export default async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = Number(rawId);

  if (!Number.isInteger(id) || id <= 0) {
    return <p className="py-10 text-center text-slate-500">Geçersiz kullanıcı.</p>;
  }

  const cookieStore = await cookies();
  const viewerId = Number(cookieStore.get(SESSION_COOKIE)?.value ?? 0);

  let profile = null;
  let stats = { completedJobs: 0, totalProposals: 0, reviewCount: 0 };
  let reviews: ProfileReview[] = [];
  let hidden = false;

  try {
    const res = await db.query(`SELECT ${PROFILE_COLUMNS} FROM users WHERE id = $1`, [id]);
    if (res.rowCount === 0) {
      return <p className="py-10 text-center text-slate-500">Kullanıcı bulunamadı.</p>;
    }
    profile = toProfileData(res.rows[0]);

    if (!profile.profile_public && viewerId !== profile.id) {
      hidden = true;
    } else {
      const [statsRes, reviewsRes] = await Promise.all([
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
      const s = statsRes.rows[0];
      stats = {
        completedJobs: Number(s?.completed_jobs ?? 0),
        totalProposals: Number(s?.total_proposals ?? 0),
        reviewCount: Number(s?.review_count ?? 0),
      };
      reviews = reviewsRes.rows.map((r) => ({
        stars: Number(r.stars),
        comment: String(r.comment ?? ''),
        created_at: r.created_at ? String(r.created_at) : undefined,
        reviewer_name: String(r.reviewer_name ?? ''),
      }));
    }
  } catch (e) {
    console.error('[profile]', e);
    return <p className="py-10 text-center text-slate-500">Profil yüklenemedi. Lütfen tekrar deneyin.</p>;
  }

  if (hidden) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <p className="text-4xl">🔒</p>
        <h1 className="mt-2 text-2xl font-black">Bu profil gizli</h1>
        <p className="mt-1 text-sm text-[#62646a]">Kullanıcı profilini herkese kapatmış.</p>
        <Link href="/jobs" className="mt-5 inline-block rounded-lg bg-[#1DBF73] px-5 py-2.5 text-sm font-bold text-white">
          İşlere dön
        </Link>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="space-y-4">
      <Link href="/jobs" className="inline-block text-sm font-semibold text-slate-500 hover:text-[#1DBF73]">
        ← İşlere dön
      </Link>
      <ProfileView profile={profile} stats={stats} reviews={reviews} />
    </div>
  );
}
