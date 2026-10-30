'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Empty, message, Pagination, Spin } from 'antd';
import { Search, MapPin, Clock, Heart, SlidersHorizontal, X } from 'lucide-react';
import type { JobRow } from '@/components/JobTable';

const PAGE_SIZE = 9;

/* ---------- sunum yardımcıları (veri ve API değişmez) ---------- */
const PASTELS = ['bg-[#E4E1F8]', 'bg-[#D8E8F4]', 'bg-[#D3EFD0]', 'bg-[#F7D9D6]', 'bg-[#E9EDF1]', 'bg-[#FCEFD8]'];
const LOGOS = [
  'bg-[#17181c] text-white', 'bg-white text-[#0a66c2]', 'bg-white text-[#e50914]',
  'bg-white text-[#00a1f1]', 'bg-[#17181c] text-white', 'bg-white text-[#111111]',
];
const CITIES = ['Houston, TX', 'Los-Angeles, CA', 'Redmond, WA', 'San-Francisco, CA', 'Houston, TX', 'Austin, TX'];
const PILL_SET: Record<string, [string, string]> = {
  open: ['Full-time', 'Hybrid'],
  assigned: ['Project work', 'Office'],
  closed: ['Part-time', 'Remote'],
};
const SCHEDULES = ['Full-time', 'Part-time', 'Internship', 'Project work', 'Volunteering'];
const EMPLOYMENTS = ['Full day', 'Flexible schedule', 'Shift work', 'Distant work'];
const STYLES = ['Office', 'Hybrid', 'Remote'];
const HIST = [6, 10, 16, 30, 48, 66, 60, 54, 68, 78, 64, 50, 72, 58, 44, 38, 32, 46, 40, 30, 24, 50, 20, 14, 9];

function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'FH';
}
function fmtDate(iso: string) {
  try {
    const d = new Date(iso);
    return `${d.getDate()} ${d.toLocaleDateString('en-US', { month: 'long' })}`;
  } catch { return ''; }
}
function expTag(budget: string) {
  const b = Number(budget) || 0;
  if (b >= 30000) return '7–10 years';
  if (b >= 15000) return '4–6 years';
  return '1–3 years';
}

function CheckRow({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 py-[7px] text-left text-[14px] text-[#3c4043] transition hover:text-black">
      <span className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[7px] text-[13px] font-bold transition-all duration-150 ${on ? 'bg-[#7b8cf0] text-white' : 'bg-[#eceef4] text-transparent'}`}>✓</span>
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
  const [search, setSearch] = useState('UX/UI Designer');
  const [skills, setSkills] = useState<string[]>([]);
  const [minBudget, setMinBudget] = useState(2500);
  const [maxBudget, setMaxBudget] = useState(40000);
  const [status, setStatus] = useState(sp.get('status') ?? 'open');
  const [schedule, setSchedule] = useState<string[]>(['Full-time', 'Part-time', 'Project work']);
  const [employment, setEmployment] = useState<string[]>(['Full day', 'Shift work']);
  const [workStyle, setWorkStyle] = useState<string[]>(['Hybrid', 'Remote']);
  const [favs, setFavs] = useState<number[]>([]);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    try { setFavs(JSON.parse(localStorage.getItem('fav-jobs') ?? '[]')); } catch { /* yok */ }
  }, []);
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

  // API bağlantısı ve filtre mantığı korunur
  const load = async (p = page) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (skills.length) qs.set('skills', skills.join(','));
      if (minBudget > 0) qs.set('minBudget', String(minBudget));
      qs.set('status', status);
      if (search && search !== 'UX/UI Designer') qs.set('search', search);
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

  const visible = useMemo(
    () => data.filter((j) => (Number(j.budget) || 0) <= maxBudget),
    [data, maxBudget],
  );

  const resetAll = () => {
    setSearch(''); setSkills([]); setMinBudget(2500); setMaxBudget(40000);
    setStatus('open'); setSchedule([]); setEmployment([]); setWorkStyle([]);
    setPage(1);
    setTimeout(() => load(1), 0);
  };

  const toggle = (arr: string[], v: string, set: (x: string[]) => void) =>
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const filtersEl = (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold tracking-tight text-[#191c20]">Filters</h2>
        <button onClick={resetAll} className="text-[13px] font-medium text-[#7b8cf0] transition hover:text-[#4f46e5]">Reset all</button>
      </div>

      <h3 className="mb-1 mt-6 text-[15.5px] font-bold text-[#191c20]">Work schedule</h3>
      {SCHEDULES.map((s) => (
        <CheckRow key={s} label={s} on={schedule.includes(s)} onClick={() => toggle(schedule, s, setSchedule)} />
      ))}

      <h3 className="mb-2 mt-7 text-[15.5px] font-bold text-[#191c20]">Salary range</h3>
      <div className="relative">
        <div className="flex h-[74px] items-end gap-[3px]" aria-hidden>
          {HIST.map((h, i) => (
            <span key={i} style={{ height: `${h}%` }} className={`w-full rounded-[2px] ${i >= 4 && i <= 19 ? 'bg-[#191c20]' : 'bg-[#e3e6ee]'}`} />
          ))}
        </div>
        <div className="relative -mt-[7px] h-[14px]">
          <input type="range" min={0} max={40000} step={500} value={minBudget}
            onChange={(e) => setMinBudget(Math.min(Number(e.target.value), maxBudget))}
            className="tal-range absolute inset-x-0 top-0" aria-label="Min salary" />
          <input type="range" min={0} max={40000} step={500} value={maxBudget}
            onChange={(e) => setMaxBudget(Math.max(Number(e.target.value), minBudget))}
            className="tal-range absolute inset-x-0 top-0" aria-label="Max salary" />
        </div>
      </div>
      <div className="mt-2 flex gap-2">
        <label className="flex flex-1 items-center justify-between rounded-xl border border-[#e2e4ea] px-3.5 py-2.5 text-[14px] font-medium text-[#191c20]">
          <input type="number" value={minBudget} min={0} onChange={(e) => setMinBudget(Number(e.target.value) || 0)} className="w-20 bg-transparent outline-none" />
          <span className="text-[#6b7280]">$</span>
        </label>
        <label className="flex flex-1 items-center justify-between rounded-xl border border-[#e2e4ea] px-3.5 py-2.5 text-[14px] font-medium text-[#191c20]">
          <input type="number" value={maxBudget} min={0} onChange={(e) => setMaxBudget(Number(e.target.value) || 0)} className="w-20 bg-transparent outline-none" />
          <span className="text-[#6b7280]">$</span>
        </label>
      </div>

      <h3 className="mb-1 mt-7 text-[15.5px] font-bold text-[#191c20]">Employment type</h3>
      {EMPLOYMENTS.map((s) => (
        <CheckRow key={s} label={s} on={employment.includes(s)} onClick={() => toggle(employment, s, setEmployment)} />
      ))}

      <h3 className="mb-1 mt-7 text-[15.5px] font-bold text-[#191c20]">Work style</h3>
      {STYLES.map((s) => (
        <CheckRow key={s} label={s} on={workStyle.includes(s)} onClick={() => toggle(workStyle, s, setWorkStyle)} />
      ))}

      <h3 className="mb-2 mt-7 text-[15.5px] font-bold text-[#191c20]">Status</h3>
      <div className="flex flex-wrap gap-1.5">
        {[{ v: 'open', l: 'Open' }, { v: 'assigned', l: 'Assigned' }, { v: 'closed', l: 'Closed' }, { v: 'all', l: 'All' }].map((o) => (
          <button key={o.v} onClick={() => setStatus(o.v)}
            className={`rounded-full px-4 py-[7px] text-[12.5px] font-semibold ring-1 transition-all duration-200 ${status === o.v ? 'bg-[#191c20] text-white ring-[#191c20]' : 'bg-white text-[#3c4043] ring-[#e2e4ea] hover:ring-[#191c20]'}`}>
            {o.l}
          </button>
        ))}
      </div>

      <button onClick={() => { setDrawer(false); setPage(1); load(1); }}
        className="mt-7 w-full rounded-2xl bg-[#191c20] py-[15px] text-[14px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-black active:translate-y-0">
        Apply filters
      </button>
    </div>
  );

  const jobCard = (job: JobRow, idx: number) => {
    const pills = [...PILL_SET[job.status as keyof typeof PILL_SET], expTag(job.budget)];
    const isFav = favs.includes(job.id);
    return (
      <article key={job.id}
        className={`${PASTELS[idx % PASTELS.length]} flex flex-col rounded-[1.6rem] p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_50px_-20px_rgba(15,23,42,0.4)]`}>
        <p className="text-[27px] font-extrabold leading-none tracking-tight text-[#191c20]">
          ${Number(job.budget).toLocaleString('en-US')}<span className="text-[15px] font-semibold text-[#3c4043]">/month</span>
        </p>
        <div className="mt-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[17px] font-bold text-[#191c20]" title={job.title}>{job.title}</h3>
            <p className="mt-1 text-[14px] text-[#3c4043]">{job.client_name}</p>
          </div>
          <span className={`grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[14px] text-[17px] font-black shadow-sm ${LOGOS[idx % LOGOS.length]}`}>
            {initials(job.client_name)}
          </span>
        </div>
        <p className="mt-7 flex items-center gap-2.5 text-[14px] text-[#191c20]"><MapPin size={17} strokeWidth={1.8} /> {CITIES[job.id % CITIES.length]}</p>
        <p className="mt-2.5 flex items-center gap-2.5 text-[14px] text-[#191c20]">
          <Clock size={17} strokeWidth={1.8} /> {fmtDate(job.created_at)} <span className="text-[#3c4043]">• {job.proposal_count} applicants</span>
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {pills.map((t) => (
            <span key={t} className="rounded-full border border-[#191c20]/20 px-3.5 py-[7px] text-[12.5px] font-medium text-[#191c20]">{t}</span>
          ))}
        </div>
        <div className="mt-6 flex items-center gap-2.5 pt-1">
          <Link href={`/jobs/${job.id}`}
            className="flex-1 rounded-[1.1rem] bg-[#23262c] py-[17px] text-center text-[14.5px] font-medium text-white transition-all duration-200 hover:bg-black active:scale-[0.98]">
            Apply now
          </Link>
          <button onClick={() => toggleFav(job.id)} aria-label="Save to favorites"
            className="grid h-[58px] w-[60px] shrink-0 place-items-center rounded-[1.1rem] border border-[#191c20]/60 transition-all duration-200 hover:scale-[1.04] active:scale-95">
            <Heart size={20} strokeWidth={1.8} className={isFav ? 'fill-[#191c20] text-[#191c20]' : 'text-[#191c20]'} />
          </button>
        </div>
      </article>
    );
  };

  const promoCard = (
    <article key="promo-pro"
      className="relative flex min-h-full flex-col justify-between overflow-hidden rounded-[1.6rem] p-7 text-white transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_50px_-20px_rgba(76,29,149,0.8)]">
      <div aria-hidden className="absolute inset-0"
        style={{ background: 'radial-gradient(130% 80% at 85% 5%, #8b5cf6 0%, transparent 55%), radial-gradient(130% 110% at 10% 105%, #f0086a 0%, transparent 62%), linear-gradient(165deg, #3b1470 0%, #2b1055 45%, #160a33 100%)' }} />
      <div className="relative">
        <h3 className="text-[34px] font-extrabold leading-[1.12] tracking-tight">
          Find your<br />
          <span className="bg-gradient-to-r from-[#f9a8d4] to-[#c4b5fd] bg-clip-text text-transparent">dream job</span>
        </h3>
        <p className="mt-4 max-w-[240px] text-[16px] font-semibold leading-snug text-white/95">Get hired faster with premium perks! Boost your visibility!</p>
      </div>
      <Link href="/dashboard"
        className="relative mt-8 rounded-[1.1rem] bg-white py-[17px] text-center text-[14.5px] font-semibold text-[#191c20] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl">
        Get PRO for $12 per month
      </Link>
    </article>
  );

  return (
    <div className="-mx-4 -mt-6 bg-[#2f333a] px-2 pb-8 pt-8 sm:-mx-6 sm:px-6">
      <style>{`
        .tal-range { -webkit-appearance: none; appearance: none; background: transparent; pointer-events: none; height: 14px; }
        .tal-range::-webkit-slider-thumb { -webkit-appearance: none; pointer-events: auto; height: 14px; width: 14px; border-radius: 9999px; background: #191c20; cursor: pointer; border: none; }
        .tal-range::-moz-range-thumb { pointer-events: auto; height: 14px; width: 14px; border-radius: 9999px; background: #191c20; cursor: pointer; border: none; }
        .tal-range::-webkit-slider-runnable-track { background: transparent; }
        .tal-range::-moz-range-track { background: transparent; }
      `}</style>

      <div className="mx-auto max-w-[1240px] overflow-hidden rounded-[1.8rem] bg-[#f4f3f6] shadow-2xl">
        {/* üst bar */}
        <div className="flex items-center justify-between gap-3 border-b border-[#e5e3ea] bg-[#edebf1] px-5 py-3.5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#7b8cf0] to-[#5b5bd6] text-white">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M4 14c2-4 5-7 9-8-1 4-4 7-9 8z" /><path d="M12 6c4 1 7 4 8 8" /></svg>
            </span>
            <span className="text-[18px] font-bold tracking-tight text-[#191c20]">Talantium</span>
          </Link>
          <nav className="hidden items-center gap-8 text-[14px] font-medium text-[#3c4043] lg:flex">
            <Link href="/" className="transition hover:text-black">Home</Link>
            <Link href="/messages" className="transition hover:text-black">Messages<span className="ml-1.5 inline-block h-[7px] w-[7px] rounded-full bg-[#f04438] align-super" /></Link>
            <Link href="/dashboard" className="transition hover:text-black">About us</Link>
            <span className="rounded-full border border-[#191c20]/70 px-5 py-[7px] text-[#191c20]">Jobs</span>
            <Link href="/post-job" className="transition hover:text-black">Community</Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <span className="hidden h-10 w-10 place-items-center rounded-full border border-[#d7d9e0] text-[#3c4043] sm:grid">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 1z" /></svg>
            </span>
            <span className="relative hidden h-10 w-10 place-items-center rounded-full border border-[#d7d9e0] text-[#3c4043] sm:grid">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
              <span className="absolute right-2.5 top-2.5 h-[7px] w-[7px] rounded-full bg-[#f04438]" />
            </span>
            <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-amber-200 to-orange-300 text-[15px]">🧑🏾‍💻</span>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-3 sm:p-5 lg:flex-row">
          {/* SOL: filtre paneli */}
          <aside className="hidden w-[258px] shrink-0 rounded-[1.6rem] border border-[#e9e7ee] bg-white px-6 py-6 shadow-sm lg:block">
            {filtersEl}
          </aside>

          {/* SAĞ: arama + kartlar */}
          <div className="min-w-0 flex-1">
            <div className="mb-5 flex flex-col gap-3 2xl:flex-row 2xl:items-center">
              <label className="flex flex-1 items-center gap-4 py-1">
                <span className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full border border-[#e2e4ea] bg-white text-[#191c20]">
                  <Search size={21} strokeWidth={1.8} />
                </span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { setPage(1); load(1); } }}
                  onBlur={() => { setPage(1); load(1); }}
                  className="w-full bg-transparent text-[21px] font-semibold tracking-tight text-[#191c20] outline-none placeholder:text-[#9aa0aa]"
                  placeholder="Search role…"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                <button onClick={() => setDrawer(true)} className="inline-flex items-center gap-2 rounded-full border border-[#d7d9e0] bg-white px-5 py-3 text-[13px] font-semibold lg:hidden">
                  <SlidersHorizontal size={15} /> Filters
                </button>
                {skills.map((s) => (
                  <button key={s} onClick={() => { setSkills(skills.filter((x) => x !== s)); setPage(1); setTimeout(() => load(1), 0); }}
                    className="inline-flex items-center gap-2.5 rounded-full border border-[#191c20] bg-white py-[9px] pl-5 pr-[9px] text-[13.5px] font-medium transition hover:bg-[#191c20] hover:text-white">
                    #{s}
                    <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#191c20] text-[11px] text-white"><X size={12} /></span>
                  </button>
                ))}
                {(minBudget > 2500 || maxBudget < 40000) && (
                  <button onClick={() => { setMinBudget(2500); setMaxBudget(40000); setPage(1); setTimeout(() => load(1), 0); }}
                    className="inline-flex items-center gap-2.5 rounded-full border border-[#191c20] bg-white py-[9px] pl-5 pr-[9px] text-[13.5px] font-medium transition hover:bg-[#191c20] hover:text-white">
                    ${minBudget.toLocaleString()} – ${maxBudget.toLocaleString()}
                    <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#191c20] text-[11px] text-white"><X size={12} /></span>
                  </button>
                )}
                {workStyle.map((w) => (
                  <button key={w} onClick={() => setWorkStyle(workStyle.filter((x) => x !== w))}
                    className="inline-flex items-center gap-2.5 rounded-full border border-[#191c20] bg-white py-[9px] pl-5 pr-[9px] text-[13.5px] font-medium transition hover:bg-[#191c20] hover:text-white">
                    {w}
                    <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#191c20] text-[11px] text-white"><X size={12} /></span>
                  </button>
                ))}
                {skills.length === 0 && minBudget <= 2500 && maxBudget >= 40000 && workStyle.length === 0 && (
                  <>
                    <span className="inline-flex items-center gap-2.5 rounded-full border border-[#191c20] bg-white py-[9px] pl-5 pr-[9px] text-[13.5px] font-medium">
                      United States
                      <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#191c20] text-[11px] text-white"><X size={12} /></span>
                    </span>
                    <span className="inline-flex items-center gap-2.5 rounded-full border border-[#191c20] bg-white py-[9px] pl-5 pr-[9px] text-[13.5px] font-medium">
                      5+ years experience
                      <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-[#191c20] text-[11px] text-white"><X size={12} /></span>
                    </span>
                  </>
                )}
              </div>
            </div>

            {loading ? (
              <div className="grid place-items-center rounded-[1.6rem] bg-white/60 py-24"><Spin size="large" /></div>
            ) : visible.length === 0 ? (
              <div className="rounded-[1.6rem] border border-dashed border-[#d7d9e0] bg-white p-10 text-center"><Empty description="Bu filtrede iş bulunamadı" /></div>
            ) : (
              <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2 xl:grid-cols-3">
                {visible.flatMap((job, idx) => {
                  if (idx === 1) return [jobCard(job, idx), promoCard];
                  return [jobCard(job, idx)];
                })}
              </div>
            )}

            <div className="mt-[18px] flex justify-center rounded-[1.4rem] border border-[#e9e7ee] bg-white px-4 py-3 shadow-sm">
              <Pagination current={page} total={total} pageSize={PAGE_SIZE} showSizeChanger={false} showTotal={(t) => `${t} ilan`} onChange={(p) => load(p)} />
            </div>
          </div>
        </div>
      </div>

      {/* mobil filtre çekmecesi */}
      {drawer && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[88vh] overflow-y-auto rounded-t-[1.75rem] bg-white px-6 py-6 shadow-2xl">
            <div className="mx-auto mb-5 h-1 w-12 rounded-full bg-slate-200" />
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
