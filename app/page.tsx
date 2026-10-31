'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Search, Code2, PenTool, Megaphone, Languages, Clapperboard, Bot, Music, Briefcase, MessagesSquare, Star, Server, Smartphone, Palette, Cloud, CreditCard, Layers, Video } from 'lucide-react';
import { getProfession } from '@/lib/job-meta';

const PROF_ICONS: Record<string, any> = {
  code: Code2, server: Server, smartphone: Smartphone, palette: Palette,
  search: Search, bot: Bot, cloud: Cloud, card: CreditCard,
  layers: Layers, video: Video, briefcase: Briefcase,
};

const CATS = [
  { label: 'Programming & Tech', icon: Code2, q: 'react' },
  { label: 'Graphics & Design', icon: PenTool, q: 'figma' },
  { label: 'Digital Marketing', icon: Megaphone, q: 'seo' },
  { label: 'Writing & Translation', icon: Languages, q: 'content' },
  { label: 'Video & Animation', icon: Clapperboard, q: 'video' },
  { label: 'AI Services', icon: Bot, q: 'python' },
  { label: 'Music & Audio', icon: Music, q: 'audio' },
  { label: 'Business', icon: Briefcase, q: 'business' },
  { label: 'Consulting', icon: MessagesSquare, q: 'consulting' },
];

const PEOPLE: Record<string, { bg: string; name: string; role: string; pos: string }> = {
  jenny: { bg: 'linear-gradient(135deg,#a8b04b,#5c6b2f)', name: 'Jenny', role: 'Voiceover & Singer', pos: 'left-[4%] top-[12%] w-[130px]' },
  jordan: { bg: 'linear-gradient(135deg,#e8a0bf,#b0527a)', name: 'Jordan', role: 'Production Assistant', pos: 'right-[2%] top-[30%] w-[150px]' },
  colin: { bg: 'linear-gradient(135deg,#7a4a52,#3d2429)', name: 'Colin', role: 'Creative Director', pos: 'left-[1%] bottom-[8%] w-[120px]' },
  vera: { bg: 'linear-gradient(135deg,#4a6741,#1e3325)', name: 'Veronika', role: 'Translator', pos: 'right-[16%] top-[6%] w-[90px] hidden md:block' },
  scarlett: { bg: 'linear-gradient(135deg,#3f7d5d,#1d3a2b)', name: 'Scarlett', role: 'Vocalist', pos: 'right-[8%] bottom-[4%] w-[120px] hidden md:block' },
};

const TRUSTED = ['Meta', 'Google', 'NETFLIX', 'P&G', 'PayPal', 'Payoneer'];

type Gig = { id: number; title: string; budget: string; skills: string[]; client_name: string; proposal_count: number };

export default function Home() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [gigs, setGigs] = useState<Gig[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/jobs?status=open&limit=8');
        const json = await res.json();
        setGigs(json.data ?? []);
      } catch { /* yoksay */ }
    })();
  }, []);

  return (
    <div className="space-y-10 pt-4">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0e3b22] px-6 py-14 text-center text-white sm:px-12 sm:py-20">
        {Object.entries(PEOPLE).map(([k, p]) => (
          <div key={k} className={`absolute ${p.pos} overflow-hidden rounded-xl shadow-xl`}
            style={{ background: p.bg, height: 150 }}>
            <div className="flex h-full items-start justify-center pt-7 text-white/85">
              <MessagesSquare size={44} strokeWidth={1.4} />
            </div>
            <div className="absolute bottom-1.5 left-2 text-left">
              <p className="text-[13px] font-bold leading-none">{p.name}</p>
              <p className="text-[10px] text-white/80">{p.role}</p>
            </div>
          </div>
        ))}

        <h1 className="relative mx-auto max-w-3xl text-4xl font-medium leading-[1.15] tracking-tight sm:text-[56px]">
          Find the right <span className="hero-serif">freelance</span><br />service, right away
        </h1>

        <form
          onSubmit={(e) => { e.preventDefault(); router.push(`/jobs?search=${encodeURIComponent(q)}`); }}
          className="relative mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-2xl bg-white p-2 shadow-2xl"
        >
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="What service are you looking for?"
            className="w-full bg-transparent px-4 py-3 text-[16px] text-[#222325] outline-none placeholder:text-[#95979d]"
          />
          <button aria-label="Ara"
            className="grid h-[48px] w-[56px] shrink-0 place-items-center rounded-xl bg-[#0e3b22] text-white transition hover:bg-black">
            <Search size={20} />
          </button>
        </form>

        <div className="relative mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[15px]">
          <span className="font-semibold text-white/60">Trusted by:</span>
          {TRUSTED.map((t) => (
            <span key={t} className="font-bold tracking-wide text-white/55">{t}</span>
          ))}
        </div>
      </section>

      {/* KATEGORİLER */}
      <section>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {CATS.map(({ label, icon: Icon, q: query }) => (
            <Link key={label} href={`/jobs?search=${encodeURIComponent(query)}`}
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.15)] transition hover:-translate-y-1 hover:shadow-lg">
              <Icon size={26} strokeWidth={1.6} className="text-[#222325] transition group-hover:text-[#1DBF73]" />
              <p className="mt-3 text-[13px] font-semibold leading-snug">{label}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* POPÜLER */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Popular services</h2>
          <Link href="/jobs" className="hidden text-sm font-semibold text-[#1DBF73] hover:underline sm:block">
            Tümünü gör →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {gigs.map((g) => {
            const prof = getProfession(g.title, g.skills);
            const Icon = PROF_ICONS[prof.icon] ?? Briefcase;
            return (
            <Link key={g.id} href={`/jobs/${g.id}`}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
              <div className={`flex h-36 flex-col items-center justify-center gap-2 bg-gradient-to-br ${prof.gradient} text-white`}>
                <Icon size={40} strokeWidth={1.5} />
                <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold ring-1 ring-white/30">{prof.label}</span>
              </div>
              <div className="p-4">
                <p className="text-xs font-semibold text-[#62646a]">{g.client_name} · <span className="inline-flex items-center gap-1 text-[#222325]"><Star size={12} className="fill-amber-400 text-amber-400" /> Yeni</span></p>
                <h3 className="mt-1 line-clamp-2 font-semibold leading-snug group-hover:text-[#1DBF73]">{g.title}</h3>
                <div className="mt-2 flex flex-wrap gap-1">
                  {(g.skills ?? []).slice(0, 3).map((s) => (
                    <span key={s} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-[#62646a]">#{s}</span>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs font-semibold text-[#62646a]">💬 {g.proposal_count} teklif</span>
                  <span className="font-extrabold">From ${Number(g.budget).toLocaleString('en-US')}</span>
                </div>
              </div>
            </Link>
            );
          })}
        </div>
      </section>

      {/* NASIL ÇALIŞIR + CTA */}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          ['İlanı yayınla', 'Başlık, bütçe ve yetenekleri gir. 30 saniyede yayında.'],
          ['Teklifleri topla', 'Freelancerlar fiyat + ön yazı ile başvurur.'],
          ['Tek tıkla ata', 'Kabul et → iş assigned olur, diğerleri reddedilir.'],
        ].map(([t, d], i) => (
          <div key={t} className="rounded-2xl bg-[#f5f5f5] p-6">
            <p className="text-sm font-bold text-[#1DBF73]">0{i + 1}</p>
            <h3 className="mt-1 text-lg font-bold">{t}</h3>
            <p className="mt-1 text-sm text-[#62646a]">{d}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-[#0e3b22] px-8 py-10 text-white sm:flex-row">
        <div>
          <h3 className="text-2xl font-bold">İşveren misin? İlk ilanını ücretsiz yayınla.</h3>
          <p className="mt-1 text-white/70">Dakikalar içinde teklif almaya başla.</p>
        </div>
        <Link href="/post-job" className="rounded-lg bg-[#1DBF73] px-8 py-3.5 font-bold text-white transition hover:bg-[#19a463]">
          İlan Ver
        </Link>
      </section>
    </div>
  );
}
