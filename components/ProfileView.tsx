import Link from 'next/link';
import {
  Briefcase, CalendarDays, GraduationCap, Languages as LanguagesIcon,
  Link2, MapPin, Sparkles, Star, Wallet,
} from 'lucide-react';
import { accentOf, type ProfileData, type ProfileStats } from '@/lib/profile';

export type ProfileReview = {
  stars: number;
  comment: string;
  created_at?: string;
  reviewer_name?: string;
};

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={13}
          className={i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
        />
      ))}
    </span>
  );
}

export default function ProfileView({
  profile: p,
  stats,
  reviews = [],
  preview = false,
}: {
  profile: ProfileData;
  stats?: ProfileStats;
  reviews?: ProfileReview[];
  preview?: boolean;
}) {
  const accent = accentOf(p.accent);
  const isClient = p.role === 'client';
  const rating = Number(p.rating ?? 0);
  const memberSince = p.created_at
    ? new Date(p.created_at).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className={`relative bg-gradient-to-r ${accent.gradient} px-6 pb-6 pt-8 text-white sm:px-8`}>
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-end">
          <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/15 text-4xl font-black ring-4 ring-white/30 backdrop-blur">
            {p.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.avatar_url} alt={p.name} className="h-full w-full object-cover" />
            ) : (
              (p.name || '?').trim().charAt(0).toLocaleUpperCase('tr')
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{p.name || 'İsimsiz kullanıcı'}</h1>
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold ring-1 ring-white/25">
                {isClient ? 'İşveren' : 'Freelancer'}
              </span>
            </div>
            <p className="mt-1 text-sm font-semibold text-white/90">
              {p.headline || (isClient ? 'Proje sahibi' : 'Freelance uzman')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
              {p.location && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 ring-1 ring-white/20">
                  <MapPin size={12} /> {p.location}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 ring-1 ring-white/20">
                <Sparkles size={12} /> {p.availability || 'Müsait'}
              </span>
              {p.experience_years > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 ring-1 ring-white/20">
                  <Briefcase size={12} /> {p.experience_years} yıl deneyim
                </span>
              )}
              {p.hourly_rate !== null && p.hourly_rate !== undefined && !isClient && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 ring-1 ring-white/20">
                  <Wallet size={12} /> {p.hourly_rate} ₺ / saat
                </span>
              )}
            </div>
          </div>
          {!preview && (
            <div className="flex gap-2 self-stretch sm:self-auto">
              {p.website && (
                <a href={p.website} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold ring-1 ring-white/25 transition hover:bg-white/25">
                  <Link2 size={14} /> Web
                </a>
              )}
              {p.portfolio_url && (
                <a href={p.portfolio_url} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold ring-1 ring-white/25 transition hover:bg-white/25">
                  <Link2 size={14} /> Portfolyo
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_260px]">
        <div className="min-w-0 space-y-6">
          <section>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Ön yazı</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-700">
              {p.bio || 'Henüz ön yazı eklenmedi. Profilini düzenleyerek kendini tanıtabilirsin.'}
            </p>
          </section>

          {p.skills.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Yetkinlikler</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {p.skills.map((s) => (
                  <span key={s} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ${accent.chip}`}>
                    {s}
                  </span>
                ))}
              </div>
            </section>
          )}

          {p.experience.length > 0 && (
            <section>
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Briefcase size={13} /> Deneyim
              </h2>
              <ul className="mt-2 space-y-2">
                {p.experience.map((x, i) => (
                  <li key={i} className="flex gap-2 text-[14px] leading-relaxed text-slate-700">
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${accent.dot}`} />{x}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.education.length > 0 && (
            <section>
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <GraduationCap size={13} /> Eğitim
              </h2>
              <ul className="mt-2 space-y-2">
                {p.education.map((x, i) => (
                  <li key={i} className="flex gap-2 text-[14px] leading-relaxed text-slate-700">
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${accent.dot}`} />{x}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.languages.length > 0 && (
            <section>
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <LanguagesIcon size={13} /> Diller
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {p.languages.map((x) => (
                  <span key={x} className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-600">{x}</span>
                ))}
              </div>
            </section>
          )}

          {p.custom_sections.map((s, i) => (
            <section key={i}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">{s.title || 'Bölüm'}</h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-700">{s.content}</p>
            </section>
          ))}

          {reviews.length > 0 && (
            <section>
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Star size={13} /> Değerlendirmeler
              </h2>
              <div className="mt-2 space-y-2">
                {reviews.map((r, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold">{r.reviewer_name ?? 'Kullanıcı'}</p>
                      <Stars value={r.stars} />
                    </div>
                    {r.comment && <p className="mt-1 text-sm text-slate-600">{r.comment}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="h-fit space-y-3 rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200">
          <div>
            <p className="flex items-center gap-1.5 text-2xl font-black">
              {rating > 0 ? rating.toFixed(1) : '—'} <Stars value={rating} />
            </p>
            <p className="text-xs text-slate-500">
              {stats?.reviewCount ? `${stats.reviewCount} değerlendirme` : 'Henüz değerlendirme yok'}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <p className="text-lg font-black">{stats?.completedJobs ?? 0}</p>
              <p className="text-[11px] font-semibold text-slate-500">Tamamlanan iş</p>
            </div>
            <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <p className="text-lg font-black">{stats?.totalProposals ?? 0}</p>
              <p className="text-[11px] font-semibold text-slate-500">Verilen teklif</p>
            </div>
          </div>
          {memberSince && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <CalendarDays size={13} /> {memberSince} tarihinden beri üye
            </p>
          )}
          {!preview && (
            <Link href="/profile" className="block rounded-xl bg-slate-900 py-2.5 text-center text-sm font-bold text-white transition hover:bg-black">
              Kendi profilini düzenle
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
