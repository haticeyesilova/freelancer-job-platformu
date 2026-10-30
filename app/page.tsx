import Link from 'next/link';
import { db } from '@/lib/db';

const GRADS = [
  'from-indigo-500 to-violet-500',
  'from-emerald-500 to-teal-500',
  'from-amber-500 to-orange-500',
  'from-rose-500 to-pink-500',
  'from-sky-500 to-blue-500',
  'from-fuchsia-500 to-purple-500',
];

export const dynamic = 'force-dynamic';

async function getFeatured() {
  try {
    const res = await db.query(
      `SELECT j.id, j.title, j.description, j.budget, j.skills, u.name AS client_name,
              COUNT(p.id)::int AS proposal_count
       FROM jobs j
       JOIN users u ON u.id = j.client_id
       LEFT JOIN proposals p ON p.job_id = j.id
       WHERE j.status = 'open'
       GROUP BY j.id, u.name
       ORDER BY j.created_at DESC
       LIMIT 6`
    );
    return res.rows;
  } catch {
    return [];
  }
}

export default async function Home() {
  const featured = await getFeatured();
  return (
    <div className="space-y-8">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 text-white sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-200 ring-1 ring-white/15">
            ● 50 aktif ilan · freelancerlar çevrimiçi
          </span>
          <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-5xl">
            İşini yayınla,<br />en iyi <span className="bg-gradient-to-r from-indigo-300 to-violet-300 bg-clip-text text-transparent">teklifi</span> kap.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Mini freelancer platformu: ilan yayınlama, filtreli arama, 3 adımlı teklif sihirbazı ve transaction&apos;lı atama akışı.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/jobs" className="rounded-full bg-indigo-600 px-6 py-3 text-center text-sm font-bold shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500">
              İşleri Keşfet →
            </Link>
            <Link href="/post-job" className="rounded-full bg-white/10 px-6 py-3 text-center text-sm font-bold ring-1 ring-white/20 transition hover:bg-white/20">
              Ücretsiz İlan Ver
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-4 text-center">
            {[['50', 'Aktif ilan'], ['%98', 'Memnuniyet'], ['7/24', 'Teklif akışı']].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                <p className="text-xl font-black sm:text-2xl">{v}</p>
                <p className="text-[11px] text-slate-400 sm:text-xs">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">Öne çıkan işler</h2>
            <p className="text-sm text-slate-500">Bütçe ve yetenek etiketleriyle hızlıca göz at</p>
          </div>
          <Link href="/jobs" className="hidden text-sm font-semibold text-indigo-600 hover:underline sm:block">Tümü →</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((f, i) => (
            <Link key={f.id} href={`/jobs/${f.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
              <div className={`h-1.5 bg-gradient-to-r ${GRADS[i % GRADS.length]}`} />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-slate-900 group-hover:text-indigo-700">{f.title}</h3>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    ${Number(f.budget).toLocaleString('en-US')}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">{f.description}</p>
                <p className="mt-2 text-xs font-semibold text-slate-400">{f.client_name} · 💬 {f.proposal_count} teklif</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(f.skills ?? []).slice(0, 4).map((t: string) => (
                    <span key={t} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">#{t}</span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* STEPS */}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          ['1️⃣', 'İlanı yayınla', 'Başlık, bütçe ve yetenekleri gir. 30 saniyede yayında.'],
          ['💬', 'Teklifleri topla', 'Freelancerlar 3 adımlı sihirbazla fiyat + ön yazı gönderir.'],
          ['⚡', 'Tek tıkla ata', 'Kabul et → transaction ile iş assigned olur, diğerleri reddedilir.'],
        ].map(([e, t, d]) => (
          <div key={t} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-2xl">{e}</p>
            <h3 className="mt-2 font-bold">{t}</h3>
            <p className="mt-1 text-sm text-slate-500">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
