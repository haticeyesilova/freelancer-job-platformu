'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Spin, App, Alert } from 'antd';
import Link from 'next/link';
import ProposalWizard from '@/components/ProposalWizard';
import { StatusPill } from '@/components/JobTable';
import { useAuth } from '@/components/AuthProvider';
import FavoriteButton from '@/components/FavoriteButton';
import { getProfession, toBullets, skillInfo } from '@/lib/job-meta';
import { Briefcase, ClipboardList, ListChecks, Wrench } from 'lucide-react';

export default function JobDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [job, setJob] = useState<any>(null);
  const [wizard, setWizard] = useState(false);
  const [myProposal, setMyProposal] = useState<any>(null);
  const { user, requireLogin } = useAuth();
  const { message } = App.useApp();
  const pendingOffer = useRef(false);

  const mySkills: string[] = user?.skills ?? [];

  const load = async () => {
    const res = await fetch(`/api/jobs/${id}`);
    const data = await res.json();
    if (res.ok) setJob(data);
    else message.error(data.error ?? 'Yüklenemedi');
  };
  useEffect(() => { load(); }, [id]);

  // Giriş yapan kullanıcının bu işe verdiği teklif var mı?
  useEffect(() => {
    if (!user) { setMyProposal(null); return; }
    (async () => {
      const res = await fetch('/api/proposals/mine');
      if (!res.ok) return;
      const json = await res.json();
      const found = (json.data ?? []).find((p: any) => Number(p.job_id) === Number(id));
      setMyProposal(found ?? null);
    })();
  }, [user, id, wizard]);

  // Giriş tamamlanınca yarım kalan "Teklif ver" isteğini devam ettir
  useEffect(() => {
    if (user && pendingOffer.current && job) {
      pendingOffer.current = false;
      if (job.client_id === user.id || myProposal || job.status !== 'open') return;
      setWizard(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Hook sırası her render'da aynı kalmalı: erken return tüm hook'lardan sonra.
  if (!job) return <div className="grid place-items-center py-20"><Spin size="large" /></div>;

  const prof = getProfession(job.title ?? '', job.skills ?? []);
  const bullets = toBullets(job.description ?? '');
  const match = job.skills?.length ? Math.round((job.skills.filter((s: string) => mySkills.includes(s)).length / job.skills.length) * 100) : 0;
  const isOwner = user && job.client_id === user.id;
  const canPropose = job.status === 'open' && !!user && !isOwner && !myProposal;

  const openWizard = () => {
    if (!user) {
      pendingOffer.current = true;
      requireLogin('Teklif vermek için giriş yapmalısın. Giriş yaptıktan sonra teklif ekranı açılacak.');
      return;
    }
    if (isOwner) return message.info('Bu ilan size ait, kendi ilanınıza teklif veremezsiniz.');
    if (myProposal) return message.info('Bu iş için zaten teklif verdiniz.');
    if (job.status !== 'open') return message.info('Bu ilan tekliflere kapalı.');
    setWizard(true);
  };

  return (
    <div className="space-y-5">
      <Link href="/jobs" className="text-sm font-semibold text-slate-500 hover:text-[#1DBF73]">← Tüm işler</Link>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-[#0e3b22] to-[#1DBF73] px-6 py-8 text-white sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={job.status} />
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold ring-1 ring-white/25">✨ %{match} eşleşme</span>
            {job.status === 'assigned' && <span className="rounded-full bg-amber-400/90 px-3 py-1 text-xs font-bold text-amber-950">🔒 Bütçe kilitli (escrow)</span>}
            {job.status === 'closed' && <span className="rounded-full bg-emerald-400/90 px-3 py-1 text-xs font-bold text-emerald-950">✅ Ödeme serbest</span>}
          </div>
          <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">{job.title}</h1>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold ring-1 ring-white/25">
            <Briefcase size={13} /> {prof.label} aranıyor
          </p>
          <p className="mt-2 text-sm text-indigo-100">
            👤 <Link href={`/profile/${job.client_id}`} className="font-semibold underline-offset-2 hover:underline">{job.client_name}</Link>
            {' · '}💬 {job.proposal_count} teklif · 💰 {job.budget} ₺
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              { k: 'location', label: job.location },
              { k: 'work_style', label: job.work_style },
              { k: 'schedule', label: job.schedule },
              { k: 'employment_type', label: job.employment_type },
              { k: 'experience_level', label: job.experience_level },
            ].filter((x) => x.label).map((x) => (
              <span key={x.k} className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25">{x.label}</span>
            ))}
          </div>
        </div>

        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_300px]">
          <div>
            {!user && (
              <Alert
                className="mb-4"
                type="info"
                showIcon
                message="Teklif vermek için giriş yap"
                description="Giriş yapan hesaplar ilanları favorileyebilir ve teklif verebilir."
              />
            )}
            {myProposal && (
              <Alert
                className="mb-4"
                type="success"
                showIcon
                message={`Bu iş için teklif verdiniz (${myProposal.price} ₺)`}
                description="Teklifiniz “Tekliflerim” sayfasında bekliyor."
              />
            )}
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-400"><ClipboardList size={15} /> İş tanımı</h3>
            <p className="mt-2 leading-relaxed text-slate-700">{job.description}</p>

            {bullets.length > 0 && (
              <>
                <h3 className="mt-6 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-400"><ListChecks size={15} /> Sorumluluklar</h3>
                <ul className="mt-2 space-y-1.5">
                  {bullets.map((b, i) => (
                    <li key={i} className="flex gap-2 text-[14px] leading-relaxed text-slate-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1DBF73]" />{b}
                    </li>
                  ))}
                </ul>
              </>
            )}

            <h3 className="mt-6 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-400"><Wrench size={15} /> Aranan beceriler</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(job.skills ?? []).map((s: string) => (
                <span key={s} title={skillInfo(s)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${mySkills.includes(s) ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600'}`}>
                  {mySkills.includes(s) ? '✓ ' : '# '}{s}
                  <span className="block text-[11px] font-normal opacity-70">{skillInfo(s)}</span>
                </span>
              ))}
            </div>
            {/* eşleşme barı */}
            <div className="mt-4">
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all" style={{ width: `${match}%` }} />
              </div>
              <p className="mt-1 text-xs text-slate-500">Yeteneklerinle %{match} örtüşüyor</p>
            </div>
          </div>

          <aside className="h-fit rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200 lg:sticky lg:top-24">
            <p className="text-3xl font-black text-slate-900">{job.budget} <span className="text-base font-bold text-slate-400">₺</span></p>
            <p className="text-xs text-slate-500">Proje bütçesi</p>
            <button
              onClick={openWizard}
              disabled={!!myProposal || job.status !== 'open'}
              className="mt-4 w-full rounded-xl bg-[#1DBF73] py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-[#19a463] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            >
              {myProposal ? '✓ Teklif verildi' : job.status !== 'open' ? 'Teklife kapalı' : '🚀 Teklif Ver'}
            </button>
            <div className="mt-2 flex gap-2">
              <FavoriteButton jobId={Number(id)} withLabel className="flex-1" />
              <Link href={`/jobs/${id}/proposals`} className="flex-1 rounded-xl border border-slate-200 bg-white py-2 text-center text-sm font-bold text-slate-700 transition hover:bg-slate-100">
                Gelen teklifler
              </Link>
            </div>
          </aside>
        </div>
      </div>

      <ProposalWizard jobId={Number(id)} budget={Number(job.budget)} open={wizard} onClose={() => setWizard(false)} onDone={load} />
    </div>
  );
}
