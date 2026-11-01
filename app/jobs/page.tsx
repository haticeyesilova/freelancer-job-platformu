'use client';
import { Fragment, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { App, Empty, Pagination, Select, Spin } from 'antd';
import {
  Search, MapPin, Clock, SlidersHorizontal, X, Briefcase,
  Building2, Users, Check, RotateCcw, LayoutGrid, List,
  Code2, Server, Smartphone, Palette, Bot, Cloud, CreditCard, Layers, Video,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import FavoriteButton from '@/components/FavoriteButton';
import { getProfession, CATEGORIES, getCategory } from '@/lib/job-meta';
import { TURKISH_CITIES, POPULAR_SKILLS } from '@/lib/turkey';

const PROF_ICONS: Record<string, any> = {
  code: Code2, server: Server, smartphone: Smartphone, palette: Palette,
  search: Search, bot: Bot, cloud: Cloud, card: CreditCard,
  layers: Layers, video: Video, briefcase: Briefcase,
};

function ProfBadge({ title, skills, size = 'md' }: { title: string; skills: string[]; size?: 'md' | 'lg' }) {
  const p = getProfession(title, skills);
  const Icon = PROF_ICONS[p.icon] ?? Briefcase;
  const box = size === 'lg' ? 'h-[52px] w-[52px] rounded-[14px]' : 'h-[46px] w-[46px] rounded-[13px]';
  return (
    <span title={p.label} className={`grid ${box} shrink-0 place-items-center bg-gradient-to-br ${p.gradient} text-white shadow-sm`}>
      <Icon size={size === 'lg' ? 24 : 21} strokeWidth={1.9} />
    </span>
  );
}

const PAGE_SIZE = 12;

/* ---------- sabit option listeleri (facet'lerden gelen değerlerle birleştirilir) ---------- */
const SCHEDULES = ['Full-time', 'Part-time', 'Internship', 'Project work', 'Volunteering'];
const EMPLOYMENTS = ['Full day', 'Flexible schedule', 'Shift work', 'Distant work'];
const STYLES = ['Office', 'Hybrid', 'Remote'];
const LEVELS = ['Entry', 'Mid', 'Senior', 'Expert'];
const STATUSES = [
  { v: 'open', l: 'Open' },
  { v: 'assigned', l: 'Assigned' },
  { v: 'closed', l: 'Closed' },
  { v: 'all', l: 'All' },
];
const SORTS = [
  { value: 'newest', label: 'En yeni' },
  { value: 'oldest', label: 'En eski' },
  { value: 'budget_desc', label: 'Bütçe (yüksek → düşük)' },
  { value: 'budget_asc', label: 'Bütçe (düşük → yüksek)' },
  { value: 'proposals', label: 'En çok teklif' },
];

const BUDGET_MAX = 40000;

type JobRow = {
  id: number; title: string; budget: string; skills: string[];
  status: string; client_id?: number; client_name: string; proposal_count: number; created_at: string;
  location: string; schedule: string; employment_type: string;
  work_style: string; experience_level: string;
};

type Facets = {
  locations: string[]; schedules: string[]; employment: string[];
  work_styles: string[]; levels: string[]; all_skills: string[]; all_total: number;
};

const STATUS_STYLE: Record<string, string> = {
  open: 'bg-emerald-100 text-emerald-800',
  assigned: 'bg-amber-100 text-amber-800',
  closed: 'bg-slate-200 text-slate-600',
};

/* Kart zeminleri: referans tasarımdaki pastel palet (sırayla döner). */
const CARD_THEMES = ['#e8e3fb', '#d9f5d1', '#dce9f8', '#fadfdd', '#efeff3', '#fdeacd'];

/* Şirket adından deterministik "logo" stili — beyaz/koyu kare karolar. */
const LOGO_STYLES = [
  'bg-white text-[#111214]',
  'bg-white text-[#0b57d0]',
  'bg-[#111214] text-white',
  'bg-white text-[#e50914]',
  'bg-[#f2f2f5] text-[#5b4bf5]',
  'bg-[#1dbf73] text-white',
];
function logoStyle(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return LOGO_STYLES[h % LOGO_STYLES.length];
}

const LEVEL_LABELS: Record<string, string> = {
  Entry: 'Başlangıç',
  Mid: 'Orta',
  Senior: 'Kıdemli',
  Expert: 'Uzman',
};
const levelLabel = (v: string) => LEVEL_LABELS[v] ?? v;

function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'FH';
}

function relDate(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days <= 0) return 'Bugün';
  if (days === 1) return 'Dün';
  if (days < 30) return `${days} gün önce`;
  const months = Math.floor(days / 30);
  return `${months} ay önce`;
}

function fmtMoney(n: number) {
  return `$${n.toLocaleString('en-US')}`;
}

function CheckRow({ on, onClick, label, count }: { on: boolean; onClick: () => void; label: string; count?: number }) {
  return (
    <button onClick={onClick} className="group flex w-full items-center gap-3 py-[7px] text-left text-[14px] text-[#3c4043] transition hover:text-black">
      <span className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[7px] text-[13px] font-bold transition-all duration-150 ${on ? 'bg-[#7b8cf0] text-white' : 'bg-[#eceef4] text-transparent group-hover:bg-[#dfe2ee]'}`}>
        <Check size={13} strokeWidth={3} />
      </span>
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && <span className="text-[12px] font-medium text-[#9aa0aa]">{count}</span>}
    </button>
  );
}

function JobsInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const { message } = App.useApp();

  const [data, setData] = useState<JobRow[]>([]);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [view, setView] = useState<'grid' | 'list'>('grid');

  // Filtre durumu
  const [category, setCategory] = useState(sp.get('category') ?? '');
  const [search, setSearch] = useState(sp.get('search') ?? '');
  const [searchInput, setSearchInput] = useState(sp.get('search') ?? '');
  const [skills, setSkills] = useState<string[]>([]);
  const [schedule, setSchedule] = useState<string[]>([]);
  const [employment, setEmployment] = useState<string[]>([]);
  const [workStyle, setWorkStyle] = useState<string[]>([]);
  const [location, setLocation] = useState<string[]>([]);
  const [level, setLevel] = useState<string[]>([]);
  const [status, setStatus] = useState(sp.get('status') ?? 'open');
  const [mine, setMine] = useState(sp.get('mine') === '1');
  const [sort, setSort] = useState(sp.get('sort') ?? 'newest');
  const [minBudget, setMinBudget] = useState(0);
  const [maxBudget, setMaxBudget] = useState(BUDGET_MAX);

  const reqId = useRef(0);

  const urlCategory = sp.get('category') ?? '';
  const urlSearch = sp.get('search') ?? '';
  const urlStatus = sp.get('status') ?? 'open';
  const urlSort = sp.get('sort') ?? 'newest';
  const urlMine = sp.get('mine') === '1';

  // Explore menüsü / kategori kutuları gibi URL üzerinden gelen seçimleri uygula.
  // Sayfa yeniden mount olmadan başka bir kategori seçilirse durum burada senkronlanır.
  useEffect(() => {
    setCategory(urlCategory);
    setSearch(urlSearch);
    setSearchInput(urlSearch);
    setStatus(urlStatus);
    setSort(urlSort);
    setMine(urlMine);
  }, [urlCategory, urlSearch, urlStatus, urlSort, urlMine]);

  // Arama kutusu debounce ile API'ye gider
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async (p: number) => {
    const myId = ++reqId.current;
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (category) qs.set('category', category);
      if (skills.length) qs.set('skills', skills.join(','));
      if (schedule.length) qs.set('schedule', schedule.join(','));
      if (employment.length) qs.set('employment', employment.join(','));
      if (workStyle.length) qs.set('workStyle', workStyle.join(','));
      if (location.length) qs.set('location', location.join(','));
      if (level.length) qs.set('experience', level.join(','));
      if (minBudget > 0) qs.set('minBudget', String(minBudget));
      if (maxBudget < BUDGET_MAX) qs.set('maxBudget', String(maxBudget));
      if (status !== 'open') qs.set('status', status);
      if (search) qs.set('search', search);
      if (sort !== 'newest') qs.set('sort', sort);
      if (mine) qs.set('mine', '1');
      qs.set('page', String(p));
      qs.set('limit', String(PAGE_SIZE));

      const res = await fetch(`/api/jobs?${qs.toString()}`);
      const json = await res.json();
      if (myId !== reqId.current) return; // yarış koşulu koruması
      setData(json.data ?? []);
      setTotal(json.pagination?.total ?? 0);
      setPage(json.pagination?.page ?? p);
      if (json.facets) setFacets(json.facets);
    } catch {
      if (myId === reqId.current) message.error('Liste yüklenemedi.');
    } finally {
      if (myId === reqId.current) setLoading(false);
    }
  }, [category, skills, schedule, employment, workStyle, location, level, minBudget, maxBudget, status, search, sort, mine]);

  // Filtre değiştiğinde ilk sayfaya dön ve yeniden yükle
  useEffect(() => { load(1); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [load]);

    const toggle = (arr: string[], v: string, set: (x: string[]) => void) =>
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  /* ---------- filtre listeleri: sabit sıra + veriden gelen fazladan değerler ---------- */
  const merge = (base: string[], facet: string[] | undefined) => {
    if (!facet?.length) return base;
    const extra = facet.filter((v) => !base.includes(v));
    return [...base.filter((v) => facet.includes(v)), ...extra];
  };
  const scheduleOptions = useMemo(() => merge(SCHEDULES, facets?.schedules), [facets]);
  const employmentOptions = useMemo(() => merge(EMPLOYMENTS, facets?.employment), [facets]);
  const styleOptions = useMemo(() => merge(STYLES, facets?.work_styles), [facets]);
  const levelOptions = useMemo(() => merge(LEVELS, facets?.levels), [facets]);
  // Konum: 81 il + Remote her zaman listelensin
  const locationOptions = useMemo(() => merge([...TURKISH_CITIES, 'Remote'], facets?.locations), [facets]);
  // Yetenekler: popüler liste + verideki fazladan değerler
  const skillOptions = useMemo(() => merge(POPULAR_SKILLS, facets?.all_skills)?.slice(0, 60), [facets]);

  const activeCategory = useMemo(() => getCategory(category), [category]);

  // Kategori seçimi URL'e yazılır; böylece Explore'dan gelen seçimle aynı davranış olur.
  const selectCategory = (slug: string) => {
    setCategory(slug);
    const qs = new URLSearchParams();
    if (slug) qs.set('category', slug);
    if (mine) qs.set('mine', '1');
    if (status !== 'open') qs.set('status', status);
    if (sort !== 'newest') qs.set('sort', sort);
    router.replace(qs.toString() ? `/jobs?${qs.toString()}` : '/jobs', { scroll: false });
  };

  const activeCount =
    (category ? 1 : 0) + (mine ? 1 : 0) +
    skills.length + schedule.length + employment.length + workStyle.length +
    location.length + level.length +
    (status !== 'open' ? 1 : 0) + (search ? 1 : 0) +
    (minBudget > 0 || maxBudget < BUDGET_MAX ? 1 : 0);

  const resetAll = () => {
    setSearchInput(''); setSearch(''); setSkills([]);
    setSchedule([]); setEmployment([]); setWorkStyle([]); setLocation([]); setLevel([]);
    setStatus('open'); setSort('newest'); setMine(false);
    setMinBudget(0); setMaxBudget(BUDGET_MAX);
    setCategory('');
    if (category || urlCategory || sp.get('mine') || sp.get('status') || sp.get('sort')) {
      router.replace('/jobs', { scroll: false });
    }
  };

  /* ---------- aktif filtre etiketleri ---------- */
  const chips = useMemo(() => {
    const out: { key: string; label: string; onRemove: () => void }[] = [];
    if (mine) {
      out.push({ key: 'mine', label: 'İlanlarım', onRemove: () => setMine(false) });
    }
    if (activeCategory) {
      out.push({ key: 'category', label: activeCategory.label, onRemove: () => selectCategory('') });
    }
    if (search) out.push({ key: 'search', label: `"${search}"`, onRemove: () => { setSearchInput(''); setSearch(''); } });
    skills.forEach((s) => out.push({ key: `sk-${s}`, label: `#${s}`, onRemove: () => setSkills(skills.filter((x) => x !== s)) }));
    schedule.forEach((s) => out.push({ key: `sc-${s}`, label: s, onRemove: () => setSchedule(schedule.filter((x) => x !== s)) }));
    employment.forEach((s) => out.push({ key: `em-${s}`, label: s, onRemove: () => setEmployment(employment.filter((x) => x !== s)) }));
    workStyle.forEach((s) => out.push({ key: `ws-${s}`, label: s, onRemove: () => setWorkStyle(workStyle.filter((x) => x !== s)) }));
    location.forEach((s) => out.push({ key: `lo-${s}`, label: s, onRemove: () => setLocation(location.filter((x) => x !== s)) }));
    level.forEach((s) => out.push({ key: `lv-${s}`, label: s, onRemove: () => setLevel(level.filter((x) => x !== s)) }));
    if (minBudget > 0 || maxBudget < BUDGET_MAX) {
      out.push({
        key: 'budget',
        label: `${fmtMoney(minBudget)} – ${fmtMoney(maxBudget)}`,
        onRemove: () => { setMinBudget(0); setMaxBudget(BUDGET_MAX); },
      });
    }
    return out;
  }, [activeCategory, search, skills, schedule, employment, workStyle, location, level, minBudget, maxBudget, mine]);

  /* ---------- filtre paneli ---------- */
  const filtersEl = (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-[19px] font-bold tracking-tight text-[#191c20]">Filtreler</h2>
        {activeCount > 0 && (
          <button onClick={resetAll} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#7b8cf0] transition hover:text-[#4f46e5]">
            <RotateCcw size={13} /> Temizle
          </button>
        )}
      </div>

      <h3 className="mb-1 mt-6 text-[14px] font-bold uppercase tracking-wide text-[#8a90a0]">Çalışma şekli</h3>
      {styleOptions.map((s) => (
        <CheckRow key={s} label={s} on={workStyle.includes(s)} onClick={() => toggle(workStyle, s, setWorkStyle)} />
      ))}

      <h3 className="mb-1 mt-6 text-[14px] font-bold uppercase tracking-wide text-[#8a90a0]">Çalışma takvimi</h3>
      {scheduleOptions.map((s) => (
        <CheckRow key={s} label={s} on={schedule.includes(s)} onClick={() => toggle(schedule, s, setSchedule)} />
      ))}

      <h3 className="mb-1 mt-6 text-[14px] font-bold uppercase tracking-wide text-[#8a90a0]">Çalışma tipi</h3>
      {employmentOptions.map((s) => (
        <CheckRow key={s} label={s} on={employment.includes(s)} onClick={() => toggle(employment, s, setEmployment)} />
      ))}

      <h3 className="mb-1 mt-6 text-[14px] font-bold uppercase tracking-wide text-[#8a90a0]">Deneyim seviyesi</h3>
      {levelOptions.map((s) => (
        <CheckRow key={s} label={s} on={level.includes(s)} onClick={() => toggle(level, s, setLevel)} />
      ))}

      <h3 className="mb-2 mt-6 text-[14px] font-bold uppercase tracking-wide text-[#8a90a0]">Konum</h3>
      <div className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto pr-1">
        {locationOptions.map((s) => (
          <button key={s} onClick={() => toggle(location, s, setLocation)}
            className={`rounded-full px-3.5 py-[6px] text-[12.5px] font-semibold ring-1 transition ${location.includes(s) ? 'bg-[#191c20] text-white ring-[#191c20]' : 'bg-white text-[#3c4043] ring-[#e2e4ea] hover:ring-[#191c20]'}`}>
            {s}
          </button>
        ))}
      </div>

      <h3 className="mb-1 mt-6 text-[14px] font-bold uppercase tracking-wide text-[#8a90a0]">Yetenekler</h3>
      <div className="flex flex-wrap gap-1.5">
        {skillOptions.map((s) => (
          <button key={s} onClick={() => toggle(skills, s, setSkills)}
            className={`rounded-full px-3 py-[6px] text-[12px] font-semibold ring-1 transition ${skills.includes(s) ? 'bg-[#191c20] text-white ring-[#191c20]' : 'bg-white text-[#3c4043] ring-[#e2e4ea] hover:ring-[#191c20]'}`}>
            #{s}
          </button>
        ))}
      </div>

      <h3 className="mb-2 mt-6 text-[14px] font-bold uppercase tracking-wide text-[#8a90a0]">Maaç aralığı</h3>
      <div className="relative">
        <div className="flex h-[64px] items-end gap-[3px]" aria-hidden>
          {[6, 10, 16, 30, 48, 66, 60, 54, 68, 78, 64, 50, 72, 58, 44, 38, 32, 46, 40, 30, 24, 50, 20, 14, 9].map((h, i) => (
            <span key={i} style={{ height: `${h}%` }} className={`w-full rounded-[2px] ${i >= 4 && i <= 19 ? 'bg-[#191c20]' : 'bg-[#e3e6ee]'}`} />
          ))}
        </div>
        <div className="relative -mt-[7px] h-[14px]">
          <input type="range" min={0} max={BUDGET_MAX} step={500} value={minBudget}
            onChange={(e) => setMinBudget(Math.min(Number(e.target.value), maxBudget - 500))}
            className="tal-range absolute inset-x-0 top-0" aria-label="Min salary" />
          <input type="range" min={0} max={BUDGET_MAX} step={500} value={maxBudget}
            onChange={(e) => setMaxBudget(Math.max(Number(e.target.value), minBudget + 500))}
            className="tal-range absolute inset-x-0 top-0" aria-label="Max salary" />
        </div>
      </div>
      <div className="mt-2 flex gap-2">
        <label className="flex flex-1 items-center justify-between rounded-xl border border-[#e2e4ea] px-3.5 py-2.5 text-[14px] font-medium text-[#191c20] focus-within:border-[#7b8cf0]">
          <input type="number" value={minBudget} min={0} max={BUDGET_MAX} onChange={(e) => setMinBudget(Math.min(Number(e.target.value) || 0, maxBudget - 500))} className="w-20 bg-transparent outline-none" />
          <span className="text-[#6b7280]">$</span>
        </label>
        <label className="flex flex-1 items-center justify-between rounded-xl border border-[#e2e4ea] px-3.5 py-2.5 text-[14px] font-medium text-[#191c20] focus-within:border-[#7b8cf0]">
          <input type="number" value={maxBudget} min={0} max={BUDGET_MAX} onChange={(e) => setMaxBudget(Math.max(Number(e.target.value) || 0, minBudget + 500))} className="w-20 bg-transparent outline-none" />
          <span className="text-[#6b7280]">$</span>
        </label>
      </div>

      <h3 className="mb-1 mt-6 text-[14px] font-bold uppercase tracking-wide text-[#8a90a0]">Durum</h3>
      <div className="flex flex-wrap gap-1.5">
        {STATUSES.map((o) => (
          <button key={o.v} onClick={() => setStatus(o.v)}
            className={`rounded-full px-4 py-[7px] text-[12.5px] font-semibold ring-1 transition-all duration-200 ${status === o.v ? 'bg-[#191c20] text-white ring-[#191c20]' : 'bg-white text-[#3c4043] ring-[#e2e4ea] hover:ring-[#191c20]'}`}>
            {o.l}
          </button>
        ))}
      </div>

      <button onClick={() => setDrawer(false)}
        className="mt-7 w-full rounded-2xl bg-[#191c20] py-[15px] text-[14px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-black active:translate-y-0 lg:hidden">
        Sonuçları gör ({total})
      </button>
    </div>
  );

  /* ---------- ilan kartı ---------- */
  const jobCard = (job: JobRow, idx: number) => {
    const bg = CARD_THEMES[idx % CARD_THEMES.length];
    const statusBadge = job.status === 'assigned' ? 'Atandı' : job.status === 'closed' ? 'Kapalı' : null;

    return (
      <article key={job.id}
        onClick={() => router.push(`/jobs/${job.id}`)}
        className="group flex h-full cursor-pointer flex-col rounded-[26px] p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_44px_-24px_rgba(15,23,42,0.4)]"
        style={{ backgroundColor: bg }}>
        {/* ücret + şirket logosu */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[24px] font-semibold leading-none tracking-tight text-[#1c1c1e]">
              {fmtMoney(Number(job.budget))}
              <span className="ml-1.5 text-[12.5px] font-medium text-[#1c1c1e]/60">/month</span>
            </p>
            {statusBadge && (
              <span className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[job.status] ?? STATUS_STYLE.closed}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {statusBadge}
              </span>
            )}
          </div>
          <span title={job.client_name}
            className={`grid h-[54px] w-[54px] shrink-0 place-items-center rounded-[17px] text-[19px] font-black tracking-tight shadow-sm ring-1 ring-black/5 ${logoStyle(job.client_name)}`}>
            {initials(job.client_name)}
          </span>
        </div>

        {/* başlık + şirket */}
        <Link href={`/jobs/${job.id}`} className="mt-4 block">
          <h3 className="line-clamp-2 min-h-[46px] text-[17.5px] font-bold leading-snug tracking-tight text-[#1c1c1e]" title={job.title}>
            {job.title}
          </h3>
        </Link>
        <p className="mt-1 flex items-center gap-1.5 text-[13.5px] font-medium text-[#1c1c1e]/70">
          <Building2 size={14} strokeWidth={1.8} /> {job.client_name}
        </p>

        {/* konum / tarih / başvuru */}
        <div className="mt-5 space-y-2 text-[13px] font-medium text-[#1c1c1e]/75">
          <p className="flex items-center gap-2.5">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full ring-1 ring-[#1c1c1e]/25">
              <MapPin size={11} strokeWidth={2} />
            </span>
            {job.location}
          </p>
          <p className="flex items-center gap-2.5">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full ring-1 ring-[#1c1c1e]/25">
              <Clock size={11} strokeWidth={2} />
            </span>
            {relDate(job.created_at)} <span className="text-[#1c1c1e]/45">·</span> {job.proposal_count} başvuru
          </p>
        </div>

        {/* özellik etiketleri */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button onClick={(e) => { e.stopPropagation(); toggle(schedule, job.schedule, setSchedule); }}
            className={`rounded-full px-3.5 py-[6px] text-[12.5px] font-medium ring-1 transition ${schedule.includes(job.schedule) ? 'bg-[#1c1c1e] text-white ring-[#1c1c1e]' : 'bg-white/60 text-[#26262b] ring-black/10 hover:bg-white'}`}>
            {job.schedule}
          </button>
          <button onClick={(e) => { e.stopPropagation(); toggle(workStyle, job.work_style, setWorkStyle); }}
            className={`rounded-full px-3.5 py-[6px] text-[12.5px] font-medium ring-1 transition ${workStyle.includes(job.work_style) ? 'bg-[#1c1c1e] text-white ring-[#1c1c1e]' : 'bg-white/60 text-[#26262b] ring-black/10 hover:bg-white'}`}>
            {job.work_style}
          </button>
          <button onClick={(e) => { e.stopPropagation(); toggle(level, job.experience_level, setLevel); }}
            className={`rounded-full px-3.5 py-[6px] text-[12.5px] font-medium ring-1 transition ${level.includes(job.experience_level) ? 'bg-[#1c1c1e] text-white ring-[#1c1c1e]' : 'bg-white/60 text-[#26262b] ring-black/10 hover:bg-white'}`}>
            {levelLabel(job.experience_level)}
          </button>
        </div>

        {/* aksiyonlar */}
        <div className="mt-auto flex items-center gap-2 pt-6">
          <Link href={`/jobs/${job.id}`}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 rounded-[14px] bg-[#1c1c1e] py-[13px] text-center text-[14.5px] font-semibold text-white transition-all duration-200 hover:bg-black active:scale-[0.98]">
            Teklif ver
          </Link>
          <FavoriteButton jobId={job.id} variant="card" className="h-[46px] w-[46px] shrink-0" />
        </div>
      </article>
    );
  };

  /* ---------- öne çıkan / promo kartı (referans tasarımdaki ikinci kutu) ---------- */
  const promoCard = () => (
    <Link key="promo" href="/dashboard"
      className="group relative flex h-full min-h-[400px] flex-col overflow-hidden rounded-[26px] bg-[#150a2e] p-6 text-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_44px_-24px_rgba(15,23,42,0.5)]">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -left-12 -top-16 h-60 w-60 rounded-full bg-[#7a3cff] opacity-60 blur-3xl" />
        <div className="absolute -right-14 top-6 h-64 w-64 rounded-full bg-[#ff2f80] opacity-45 blur-3xl" />
        <div className="absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-[#2f6bff] opacity-50 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.2),transparent_50%)]" />
      </div>
      <div className="relative flex h-full flex-col">
        <h3 className="text-[31px] font-extrabold leading-[1.05] tracking-tight">
          Hayalindeki<br />işi bul
        </h3>
        <p className="mt-4 max-w-[235px] text-[14.5px] font-medium leading-snug text-white/85">
          Profilini öne çıkar, doğru işverenlerle daha hızlı eşleş.
        </p>
        <span className="mt-auto block w-full rounded-[14px] bg-white py-[13px] text-center text-[14.5px] font-semibold text-[#1c1c1e] transition group-hover:bg-white/90">
          Profilini güçlendir
        </span>
      </div>
    </Link>
  );

  const showPromo = activeCount === 0 && page === 1 && data.length > 0;

  const jobRow = (job: JobRow) => {
    return (
      <Link key={job.id} href={`/jobs/${job.id}`}
        className="flex flex-col gap-3 rounded-[1.2rem] border border-[#e9e7ee] bg-white p-4 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.06)] transition hover:border-[#d6d3e4] hover:shadow-md sm:flex-row sm:items-center">
        <ProfBadge title={job.title} skills={job.skills} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15.5px] font-bold text-[#191c20]">{job.title}</h3>
          <p className="mt-0.5 text-[13px] font-semibold text-[#5b5bd6]">{getProfession(job.title, job.skills).label} <span className="font-normal text-[#5a6170]">· {job.client_name} · {job.location} · {job.work_style}</span></p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {job.skills.slice(0, 3).map((s) => (
            <span key={s} className="rounded-md bg-[#f0eef7] px-2 py-[3px] text-[11.5px] font-semibold text-[#5b5bd6]">#{s}</span>
          ))}
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[job.status] ?? STATUS_STYLE.closed}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {job.status === 'open' ? 'Açık' : job.status === 'assigned' ? 'Atandı' : 'Kapalı'}
          </span>
          <span className="text-[15px] font-extrabold text-[#191c20]">{fmtMoney(Number(job.budget))}</span>
          <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#8a90a0]"><Users size={13} />{job.proposal_count}</span>
          <FavoriteButton jobId={job.id} className="h-9 w-9" size={16} />
        </div>
      </Link>
    );
  };

  return (
    <div className="relative -mt-6 bg-[#f4f3f6] sm:-mt-8">
      {/* tam genişlik arka plan; içerik ana kolonun içinde kalır (yatay taşma yok) */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-[100vw] -translate-x-1/2 bg-[#f4f3f6]" />
      <style>{`
        .tal-range { -webkit-appearance: none; appearance: none; background: transparent; pointer-events: none; height: 14px; }
        .tal-range::-webkit-slider-thumb { -webkit-appearance: none; pointer-events: auto; height: 14px; width: 14px; border-radius: 9999px; background: #191c20; cursor: pointer; border: none; }
        .tal-range::-moz-range-thumb { pointer-events: auto; height: 14px; width: 14px; border-radius: 9999px; background: #191c20; cursor: pointer; border: none; }
        .tal-range::-webkit-slider-runnable-track { background: transparent; }
        .tal-range::-moz-range-track { background: transparent; }
      `}</style>

      <div className="relative mx-auto max-w-[1500px] px-3 py-6 sm:px-6 sm:py-8">
        {/* sayfa başlığı */}
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-[#191c20] sm:text-[36px]">
              {mine ? 'İlanlarım' : activeCategory ? activeCategory.label : 'İlanlar'}
            </h1>
            <p className="mt-1 text-[14.5px] text-[#5a6170]">
              {activeCategory
                ? `${activeCategory.label} kategorisinde ${total} ilan listeleniyor.`
                : mine
                  ? `Hesabına ait ${total} ilan listeleniyor.`
                  : `${facets?.all_total ?? 0} ilan arasından filtreleyerek freelance projeni bul.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={sort}
              onChange={setSort}
              options={SORTS}
              className="min-w-[190px]"
              style={{ minWidth: 190 }}
            />
            <div className="flex items-center rounded-xl border border-[#e2e4ea] bg-white p-1">
              <button onClick={() => setView('grid')} aria-label="Izgara görünümü"
                className={`grid h-9 w-9 place-items-center rounded-lg transition ${view === 'grid' ? 'bg-[#191c20] text-white' : 'text-[#8a90a0] hover:text-[#191c20]'}`}>
                <LayoutGrid size={16} />
              </button>
              <button onClick={() => setView('list')} aria-label="Liste görünümü"
                className={`grid h-9 w-9 place-items-center rounded-lg transition ${view === 'list' ? 'bg-[#191c20] text-white' : 'text-[#8a90a0] hover:text-[#191c20]'}`}>
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* kategori seçimi */}
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => selectCategory('')}
            className={`shrink-0 rounded-full px-4 py-[9px] text-[13px] font-semibold ring-1 transition ${!category ? 'bg-[#191c20] text-white ring-[#191c20]' : 'bg-white text-[#3c4043] ring-[#e2e4ea] hover:ring-[#191c20]'}`}>
            Tümü
          </button>
          {CATEGORIES.map((c) => (
            <button key={c.slug} onClick={() => selectCategory(c.slug)}
              className={`shrink-0 rounded-full px-4 py-[9px] text-[13px] font-semibold ring-1 transition ${category === c.slug ? 'bg-[#191c20] text-white ring-[#191c20]' : 'bg-white text-[#3c4043] ring-[#e2e4ea] hover:ring-[#191c20]'}`}>
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex gap-4">
          <aside className="hidden w-[272px] shrink-0 lg:block">
            <div className="sticky top-[88px] max-h-[calc(100vh-110px)] overflow-y-auto rounded-[1.4rem] border border-[#e9e7ee] bg-white px-5 py-5 shadow-sm">
              {filtersEl}
            </div>
          </aside>

          {/* SAĞ: arama + sonuçlar */}
          <div className="min-w-0 flex-1">
            {/* arama kutusu */}
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="flex flex-1 items-center gap-3 rounded-[1.2rem] border border-[#e2e4ea] bg-white px-4 py-3 shadow-sm focus-within:border-[#7b8cf0]">
                <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full bg-[#f0eef7] text-[#191c20]">
                  <Search size={18} strokeWidth={1.9} />
                </span>
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="İlan başlığı, şirket veya yetenek ara…"
                  className="w-full bg-transparent text-[16px] font-medium tracking-tight text-[#191c20] outline-none placeholder:text-[#9aa0aa]"
                />
                {searchInput && (
                  <button onClick={() => setSearchInput('')} aria-label="Aramayı temizle"
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#eceef4] text-[#5a6170] transition hover:bg-[#dfe2ee]">
                    <X size={13} />
                  </button>
                )}
              </label>
              <button onClick={() => setDrawer(true)} className="inline-flex items-center justify-center gap-2 rounded-[1.2rem] border border-[#e2e4ea] bg-white px-5 py-[15px] text-[13.5px] font-semibold text-[#191c20] shadow-sm lg:hidden">
                <SlidersHorizontal size={15} /> Filtreler
                {activeCount > 0 && (
                  <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-[#7b8cf0] px-1.5 text-[11px] font-bold text-white">
                    {activeCount}
                  </span>
                )}
              </button>
            </div>

            {/* aktif filtre etiketleri */}
            {chips.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {chips.map((c) => (
                  <button key={c.key} onClick={c.onRemove}
                    className="inline-flex items-center gap-2 rounded-full border border-[#191c20] bg-white py-[7px] pl-4 pr-2 text-[13px] font-semibold text-[#191c20] transition hover:bg-[#191c20] hover:text-white">
                    {c.label}
                    <span className="grid h-[20px] w-[20px] place-items-center rounded-full bg-[#191c20] text-[11px] text-white"><X size={11} /></span>
                  </button>
                ))}
                <button onClick={resetAll} className="px-2 text-[13px] font-semibold text-[#7b8cf0] transition hover:text-[#4f46e5]">
                  Tümünü temizle
                </button>
              </div>
            )}

            {/* sonuç sayısı */}
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[13.5px] font-medium text-[#5a6170]">
                <span className="font-bold text-[#191c20]">{total}</span> ilan bulundu
              </p>
            </div>

            {/* sonuçlar */}
            {loading ? (
              <div className="grid place-items-center rounded-[1.4rem] bg-white py-24 shadow-sm"><Spin size="large" /></div>
            ) : data.length === 0 ? (
              <div className="rounded-[1.4rem] border border-dashed border-[#d7d9e0] bg-white p-12 text-center shadow-sm">
                <Empty description={<span className="text-[15px] text-[#5a6170]">
                  {activeCategory
                    ? `${activeCategory.label} kategorisinde bu filtrelere uyan açık ilan yok.`
                    : 'Bu filtrelere uyan ilan bulunamadı. Filtreleri gevşetmeyi deneyin.'}
                </span>} />
                {activeCategory && status !== 'all' && (
                  <button onClick={() => setStatus('all')} className="mt-5 mr-2 rounded-xl border border-[#191c20] px-6 py-3 text-[13.5px] font-semibold text-[#191c20] transition hover:bg-[#191c20] hover:text-white">
                    Tüm durumlarda ara
                  </button>
                )}
                <button onClick={resetAll} className="mt-5 rounded-xl bg-[#191c20] px-6 py-3 text-[13.5px] font-semibold text-white transition hover:bg-black">
                  Filtreleri temizle
                </button>
              </div>
            ) : view === 'grid' ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {data.map((job, idx) => (
                  <Fragment key={job.id}>
                    {jobCard(job, idx)}
                    {idx === 0 && showPromo && promoCard()}
                  </Fragment>
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {data.map((job) => jobRow(job))}
              </div>
            )}

            {/* sayfalama */}
            {total > PAGE_SIZE && (
              <div className="mt-5 flex justify-center rounded-[1.3rem] border border-[#e9e7ee] bg-white px-4 py-3 shadow-sm">
                <Pagination
                  current={page}
                  total={total}
                  pageSize={PAGE_SIZE}
                  showSizeChanger={false}
                  showTotal={(t) => `${t} ilan`}
                  onChange={(p) => { load(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                />
              </div>
            )}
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
    <Suspense fallback={<div className="grid place-items-center py-24"><Spin size="large" /></div>}>
      <JobsInner />
    </Suspense>
  );
}
