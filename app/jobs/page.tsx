'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Empty, message, Pagination, Spin } from 'antd';
import {
  Search, MapPin, Clock, Heart, SlidersHorizontal, X, RotateCcw,
  Sparkles, Crown, ArrowRight, BadgeCheck,
} from 'lucide-react';
import type { JobRow } from '@/components/JobTable';

const PAGE_SIZE = 9;

/* ---------- görsel helpers (veri değişmez, sadece sunum) ---------- */
const PASTELS = [
  'bg-[#E6E3FA]', 'bg-[#DAE9F5]', 'bg-[#D5EFD2]', 'bg-[#F8D9D7]', 'bg-[#E9ECF1]', 'bg-[#FFF0D6]',
];
const LOGO_STYLES = [
  'bg-black text-white', 'bg-white text-[#0a66c2]', 'bg-white text-[#e50914]',
  'bg-white text-[#0061ff]', 'bg-black text-white', 'bg-white text-[#1877f2]',
];
const CITIES = ['İstanbul, TR', 'Ankara, TR', 'İzmir, TR', 'Remote', 'Hybrid · İstanbul', 'Bursa, TR'];
const WORK_TYPES: Record<string, string[]> = {
  open: ['Full-time', 'Hybrid'],
  assigned: ['Project work', 'Office'],
  closed: ['Part-time', 'Remote'],
};
const SCHEDULES = ['Full-time', 'Part-time', 'Internship', 'Project work', 'Volunteering'];
const EMPLOYMENTS = ['Full day', 'Flexible schedule', 'Shift work', 'Distant work'];
const STYLES = ['Office', 'Hybrid', 'Remote'];

function pastel(i: number) { return PASTELS[i % PASTELS.length]; }
function logoStyle(i: number) { return LOGO_STYLES[i % LOGO_STYLES.length]; }
function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'FH';
}
function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  } catch { return ''; }
}
function expTag(budget: string, id: number) {
  const b = Number(budget) || 0;
  if (b >= 40000) return '7–10 years';
  if (b >= 20000) return '4–6 years';
  return `${(id % 3) + 1}–${(id % 3) + 3} years`;
}

function Check({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="group flex w-full items-center gap-2.5 rounded-lg px-1 py-1.5 text-left text-[13.5px] font-medium text-slate-600 transition hover:text-slate-900">
      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-[7px] border text-[12px] font-black transition-all duration-200 ${on ? 'border-indigo-500 bg-indigo-500 text-white shadow-sm shadow-indigo-500/40' : 'border-slate-200 bg-slate-100/70 text-transparent group-hover:border-indigo-300'}`}>✓</span>
      {label}
    </button>
  );
}

function JobsInner() {
  const sp = useSearchParams();
  const [data, setData] = useState<JobRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [minBudget, setMinBudget] = useState<number>(2500);
  const [maxBudget, setMaxBudget] = useState<number>(60000);
  const [status, setStatus] = useState(sp.get('status') ?? 'open');
  const [schedule, setSchedule] = useState<string[]>(['Full-time', 'Part-time', 'Project work']);
  const [employment, setEmployment] = useState<string[]>(['Full day', 'Shift work']);
  const [workStyle, setWorkStyle] = useState<string[]>(['Hybrid', 'Remote']);
  const [favs, setFavs] = useState<number[]>(() => {
    if (typeof window === 'undefined') return [];
    try { return JSON.parse(localStorage.getItem('fav-jobs') ?? '[]'); } catch { return []; }
  });
  const [drawer, setDrawer] = useState(false);
  const [applied, setApplied] = useState<number[]>([]);

  useEffect(() => {
    const s = sp.get('status');
    if (s) setStatus(s);
  }, [sp]);

  const toggleFav = (id: number) => {
    setFavs((f) => {
      const n = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
      localStorage.setItem('fav-jobs', JSON.stringify(n));
      return n;
    });
  };

  const load = async (p = page) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (skills.length) qs.set('skills', skills.join(','));
      if (minBudget > 0) qs.set('minBudget', String(minBudget));
      qs.set('status', status);
      if (search) qs.set('search', search);
      qs.set('page', String(p));
      qs.set('limit', String(PAGE_SIZE));
      const res = await fetch(`/api/jobs?${qs.toString()}`);
      const json = await res.json();
      setData(json.data ?? []);
      setTotal(json.pagination?.total ?? 0);
      setPage(json.pagination?.page ?? p);
    } catch { message.error('Liste yüklenemedi.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { setPage(1); load(1); /* eslint-disable-next-line */ }, [status]);
  useEffect(() => { load(1); /* eslint-disable-next-line */ }, []);

  // İstemci tarafı ek filtreler (API mantığı korunur; bunlar sadece görünüm daraltır)
  const visible = useMemo(() => {
    return data.filter((j) => {
      const b = Number(j.budget) || 0;
      if (b > maxBudget) return false;
      return true;
    });
  }, [data, maxBudget]);

  const resetAll = () => {
    setSearch(''); setSkills([]); setMinBudget(2500); setMaxBudget(60000);
    setStatus('open'); setSchedule([]); setEmployment([]); setWorkStyle([]);
    setPage(1);
    setTimeout(() => load(1), 0);
  };

  const activePills: { key: string; label: string; clear: () => void }[] = [
    ...(status !== 'all' ? [{ key: 'st', label: status === 'open' ? 'Açık ilanlar' : status, clear: () => setStatus('all') }] : []),
    ...(minBudget > 2500 || maxBudget < 60000 ? [{ key: 'bg', label: `₺${minBudget.toLocaleString()} – ₺${maxBudget.toLocaleString()}`, clear: () => { setMinBudget(2500); setMaxBudget(60000); } }] : []),
    ...skills.map((s) => ({ key: `sk-${s}`, label: `#${s}`, clear: () => setSkills(skills.filter((x) => x !== s)) })),
    ...workStyle.map((w) => ({ key: `ws-${w}`, label: w, clear: () => setWorkStyle(workStyle.filter((x) => x !== w)) })),
  ];

  const toggle = (arr: string[], v: string, set: (x: string[]) => void) =>
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const filtersEl = (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <h2 className="text-[19px] font-extrabold tracking-tight text-slate-900">Filters</h2>
        <button onClick={resetAll} className="inline-flex items-center gap-1 text-[13px] font-semibold text-indigo-500 transition hover:text-indigo-700">
          <RotateCcw size={13} /> Reset all
        </button>
      </div>

      <section>
        <h3 className="mb-1 text-[15px] font-bold text-slate-900">Work schedule</h3>
        {SCHEDULES.map((s) => (
          <Check key={s} label={s} on={schedule.includes(s)} onClick={() => toggle(schedule, s, setSchedule)} />
        ))}
      </section>

      <section>
        <h3 className="mb-3 text-[15px] font-bold text-slate-900">Salary range</h3>
        {/* histogram görseli */}
        <div className="mb-2 flex h-16 items-end gap-[3px]" aria-hidden>
          {[8, 14, 22, 40, 62, 58, 52, 66, 74, 60, 48, 70, 55, 42, 36, 30, 44, 38, 28, 22, 48, 18, 12, 8].map((h, i) => (
            <span key={i} style={{ height: `${h}%` }} className={`w-full rounded-sm ${i >= 3 && i <= 17 ? 'bg-slate-900' : 'bg-slate-200'}`} />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <label className="flex flex-1 items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold">
            <input type="number" value={minBudget} min={0} onChange={(e) => setMinBudget(Number(e.target.value) || 0)} className="w-16 bg-transparent outline-none" /> <span className="text-slate-400">$</span>
          </label>
          <label className="flex flex-1 items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold">
            <input type="number" value={maxBudget} min={0} onChange={(e) => setMaxBudget(Number(e.target.value) || 0)} className="w-16 bg-transparent outline-none" /> <span className="text-slate-400">$</span>
          </label>
        </div>
        <input
          type="range" min={0} max={60000} step={1000} value={maxBudget}
          onChange={(e) => setMaxBudget(Number(e.target.value))}
          className="mt-3 w-full accent-slate-900"
        />
      </section>

      <section>
        <h3 className="mb-1 text-[15px] font-bold text-slate-900">Employment type</h3>
        {EMPLOYMENTS.map((s) => (
          <Check key={s} label={s} on={employment.includes(s)} onClick={() => toggle(employment, s, setEmployment)} />
        ))}
      </section>

      <section>
        <h3 className="mb-1 text-[15px] font-bold text-slate-900">Work style</h3>
        {STYLES.map((s) => (
          <Check key={s} label={s} on={workStyle.includes(s)} onClick={() => toggle(workStyle, s, setWorkStyle)} />
        ))}
      </section>

      <section>
        <h3 className="mb-2 text-[15px] font-bold text-slate-900">Status</h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { v: 'open', l: 'Açık' }, { v: 'assigned', l: 'Atanmış' }, { v: 'closed', l: 'Kapalı' }, { v: 'all', l: 'Tümü' },
          ].map((o) => (
            <button key={o.v} onClick={() => setStatus(o.v)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold ring-1 transition-all duration-200 ${status === o.v ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-900'}`}>
              {o.l}
            </button>
          ))}
        </div>
      </section>

      <button onClick={() => { setDrawer(false); setPage(1); load(1); }}
        className="w-full rounded-2xl bg-slate-900 py-3 text-sm font-bold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-600 active:translate-y-0">
        Apply filters
      </button>
    </div>
  );

  return (
    <div className="-mx-4 -mt-6 rounded-b-[2rem] bg-[#2b2f36] px-3 pb-6 pt-6 sm:-mx-6 sm:mx-0 sm:rounded-[2rem] sm:p-4 sm:px-5 sm:pb-8">
      <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[1.75rem] bg-[#f6f5f8] shadow-2xl">
        {/* üst mini nav */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 bg-[#efedf3]/80 px-4 py-3 sm:px-7">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-black text-white">◍</span>
            <span className="text-[17px] font-extrabold tracking-tight">FreelanceHub</span>
          </Link>
          <nav className="hidden items-center gap-6 text-[13.5px] font-semibold text-slate-600 lg:flex">
            <Link href="/" className="transition hover:text-slate-950">Home</Link>
            <Link href="/messages" className="transition hover:text-slate-950">Messages<span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-red-500 align-super" /></Link>
            <Link href="/dashboard" className="transition hover:text-slate-950">About us</Link>
            <span className="rounded-full border border-slate-900 px-4 py-1 text-slate-900">Jobs</span>
            <Link href="/post-job" className="transition hover:text-slate-950">Community</Link>
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden h-9 w-9 place-items-center rounded-full border border-slate-300 text-slate-500 sm:grid">⚙</span>
            <span className="hidden h-9 w-9 place-items-center rounded-full border border-slate-300 text-slate-500 sm:grid">🔔</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-amber-200 to-orange-300 text-sm font-bold">👩</span>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-3 sm:p-5 lg:flex-row">
          {/* SOL FİLTRE */}
          <aside className="hidden w-[248px] shrink-0 rounded-[1.5rem] border border-slate-200/70 bg-white p-5 shadow-sm lg:block">
            {filtersEl}
          </aside>

          {/* SAĞ ALAN */}
          <div className="min-w-0 flex-1">
            {/* arama + etiketler */}
            <div className="mb-4 flex flex-col gap-2.5 xl:flex-row xl:items-center">
              <label className="flex flex-1 items-center gap-3 rounded-full border border-slate-200 bg-white py-1 pl-2 pr-4 shadow-sm">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-500"><Search size={17} /></span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { setPage(1); load(1); } }}
                  placeholder="Pozisyon, yetenek veya anahtar kelime ara..."
                  className="w-full bg-transparent text-[15px] font-semibold text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400"
                />
                {search && <button onClick={() => { setSearch(''); setPage(1); load(1); }} className="text-slate-400 hover:text-slate-700"><X size={16} /></button>}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={() => setDrawer(true)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-[13px] font-bold lg:hidden">
                  <SlidersHorizontal size={15} /> Filtreler
                </button>
                {activePills.slice(0, 4).map((p) => (
                  <button key={p.key} onClick={p.clear} className="inline-flex items-center gap-2 rounded-full border border-slate-900 bg-white px-4 py-2.5 text-[13px] font-semibold transition hover:bg-slate-900 hover:text-white">
                    {p.label} <span className="grid h-4 w-4 place-items-center rounded-full bg-slate-900 text-[10px] text-white">✕</span>
                  </button>
                ))}
                <button onClick={() => { setPage(1); load(1); }} className="rounded-full bg-slate-900 px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-indigo-600">Ara</button>
              </div>
            </div>
            <p className="mb-3 px-1 text-xs font-medium text-slate-500">{total} sonuç bulundu · yetenek ve bütçeye göre filtrele</p>

            {/* GRID */}
            {loading ? (
              <div className="grid place-items-center rounded-3xl bg-white/60 py-24"><Spin size="large" /></div>
            ) : visible.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center"><Empty description="Bu filtrede iş bulunamadı" /></div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visible.flatMap((job, idx) => {
                  const card = (
                    <article
                      key={job.id}
                      className={`${pastel(idx)} group flex flex-col rounded-[1.4rem] p-5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_45px_-18px_rgba(15,23,42,0.35)]`}
                    >
                      <p className="text-[22px] font-extrabold tracking-tight text-slate-900">
                        ₺{Number(job.budget).toLocaleString('tr-TR')}<span className="text-[14px] font-semibold text-slate-600">/project</span>
                      </p>
                      <div className="mt-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-[16.5px] font-bold text-slate-900" title={job.title}>{job.title}</h3>
                          <p className="mt-0.5 flex items-center gap-1 text-[13.5px] font-medium text-slate-600">
                            {job.client_name} {job.status === 'open' && <BadgeCheck size={14} className="text-indigo-500" />}
                          </p>
                        </div>
                        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-[15px] font-black shadow-sm ${logoStyle(idx)}`}>
                          {initials(job.client_name)}
                        </span>
                      </div>
                      <div className="mt-4 space-y-1.5 text-[13.5px] font-medium text-slate-700">
                        <p className="flex items-center gap-2"><MapPin size={15} className="shrink-0" /> {CITIES[job.id % CITIES.length]}</p>
                        <p className="flex items-center gap-2"><Clock size={15} className="shrink-0" /> {fmtDate(job.created_at)} <span className="text-slate-500">• {job.proposal_count} applicants</span></p>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {(WORK_TYPES[job.status] ?? ['Full-time', 'Hybrid']).concat([expTag(job.budget, job.id)]).map((t) => (
                          <span key={t} className="rounded-full border border-slate-900/15 bg-white/30 px-3 py-1.5 text-[12px] font-semibold text-slate-800">{t}</span>
                        ))}
                      </div>
                      <div className="mt-3 flex max-h-9 flex-wrap gap-1 overflow-hidden">
                        {job.skills.slice(0, 3).map((s) => (
                          <button key={s} onClick={() => { if (!skills.includes(s)) setSkills([...skills, s]); setPage(1); setTimeout(() => load(1), 0); }}
                            className="rounded-md bg-slate-900/5 px-2 py-0.5 text-[11.5px] font-bold text-slate-700 transition hover:bg-slate-900 hover:text-white">#{s}</button>
                        ))}
                      </div>
                      <div className="mt-4 flex items-center gap-2">
                        {applied.includes(job.id) ? (
                          <Link href={`/jobs/${job.id}`} className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-3.5 text-[13.5px] font-bold text-white transition hover:bg-emerald-500">
                            ✓ Başvuruldu — Görüntüle <ArrowRight size={15} />
                          </Link>
                        ) : (
                          <Link href={`/jobs/${job.id}`} className="flex-1 rounded-2xl bg-[#1c1e24] py-3.5 text-center text-[13.5px] font-bold text-white transition-all duration-200 hover:bg-indigo-600 active:scale-[0.98]">
                            Apply now
                          </Link>
                        )}
                        <button
                          onClick={() => toggleFav(job.id)}
                          aria-label="Favori"
                          className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-2xl border border-slate-900/70 transition-all duration-200 hover:scale-105 active:scale-95"
                        >
                          <Heart size={19} className={favs.includes(job.id) ? 'fill-slate-900 text-slate-900' : 'text-slate-800'} />
                        </button>
                      </div>
                    </article>
                  );
                  // 2. karttan sonra promo kartı
                  if (idx === 1) {
                    return [card, (
                      <article key="promo-pro" className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[1.4rem] bg-[#2b1055] p-6 text-white transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_45px_-18px_rgba(43,16,85,0.7)]">
                        <div aria-hidden className="absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 80% 10%, #7c3aed 0%, transparent 55%), radial-gradient(120% 100% at 20% 100%, #e11d78 0%, transparent 60%), linear-gradient(160deg,#2b1055,#1b0b38)' }} />
                        <div className="relative">
                          <h3 className="text-[30px] font-extrabold leading-[1.1] tracking-tight">Find your<br /><span className="bg-gradient-to-r from-pink-300 to-violet-300 bg-clip-text text-transparent">dream job</span></h3>
                          <p className="mt-3 max-w-[230px] text-[15px] font-semibold leading-snug text-white/90">Get hired faster with premium perks! Boost your visibility!</p>
                        </div>
                        <Link href="/dashboard" className="relative mt-6 rounded-2xl bg-white py-3.5 text-center text-[13.5px] font-bold text-slate-900 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
                          Get PRO for $12 per month
                        </Link>
                      </article>
                    )];
                  }
                  // 5. karttan sonra ikinci tanıtım
                  if (idx === 4) {
                    return [card, (
                      <article key="promo-talent" className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[1.4rem] bg-slate-900 p-6 text-white transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl">
                        <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/40 blur-3xl" />
                        <div aria-hidden className="absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-fuchsia-500/30 blur-3xl" />
                        <div className="relative">
                          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold ring-1 ring-white/20"><Sparkles size={12} /> FREELANCEHUB PRO</p>
                          <h3 className="mt-3 text-[26px] font-extrabold leading-tight">Top talent,<br />top projects.</h3>
                          <p className="mt-2 text-[13.5px] text-white/70">% eşleşme skoru ve escrow güvencesiyle öne çık.</p>
                        </div>
                        <Link href="/post-job" className="relative mt-6 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 py-3.5 text-[13.5px] font-bold transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110">
                          <Crown size={15} /> İlan ver — ücretsiz başla
                        </Link>
                      </article>
                    )];
                  }
                  return [card];
                })}
              </div>
            )}

            <div className="mt-4 flex justify-center rounded-[1.4rem] border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <Pagination current={page} total={total} pageSize={PAGE_SIZE} showSizeChanger={false} showTotal={(t) => `${t} ilan`} onChange={(p) => load(p)} />
            </div>
          </div>
        </div>
      </div>

      {/* mobil filtre çekmecesi */}
      {drawer && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[88vh] overflow-y-auto rounded-t-[1.75rem] bg-white p-6 shadow-2xl">
            <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-slate-200" />
            {filtersEl}
          </div>
        </div>
      )}
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<p className="py-16 text-center text-slate-500">Yükleniyor...</p>}>
      <JobsInner />
    </Suspense>
  );
}
