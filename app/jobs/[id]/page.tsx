'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Spin, message } from 'antd';
import Link from 'next/link';
import ProposalWizard from '@/components/ProposalWizard';
import { StatusPill } from '@/components/JobTable';

export default function JobDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [job, setJob] = useState<any>(null);
  const [wizard, setWizard] = useState(false);
  const mySkills = ['react', 'nextjs'];

  const load = async () => {
    const res = await fetch(`/api/jobs/${id}`);
    const data = await res.json();
    if (res.ok) setJob(data);
    else message.error(data.error ?? 'Yüklenemedi');
  };
  useEffect(() => { load(); }, [id]);

  if (!job) return <div className="grid place-items-center py-20"><Spin size="large" /></div>;
  const match = job.skills?.length ? Math.round((job.skills.filter((s: string) => mySkills.includes(s)).length / job.skills.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <Link href="/jobs" className="text-sm font-semibold text-slate-500 hover:text-indigo-600">← Tüm işler</Link>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-8 text-white sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={job.status} />
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold ring-1 ring-white/25">✨ %{match} eşleşme</span>
            {job.status === 'assigned' && <span className="rounded-full bg-amber-400/90 px-3 py-1 text-xs font-bold text-amber-950">🔒 Bütçe kilitli (escrow)</span>}
            {job.status === 'closed' && <span className="rounded-full bg-emerald-400/90 px-3 py-1 text-xs font-bold text-emerald-950">✅ Ödeme serbest</span>}
          </div>
          <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">{job.title}</h1>
          <p className="mt-1 text-sm text-indigo-100">👤 {job.client_name} · 💬 {job.proposal_count} teklif · 💰 {job.budget} ₺</p>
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
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Açıklama</h3>
            <p className="mt-2 leading-relaxed text-slate-700">{job.description}</p>
            <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-slate-400">Aranan yetenekler</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(job.skills ?? []).map((s: string) => (
                <span key={s} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${mySkills.includes(s) ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600'}`}>
                  {mySkills.includes(s) ? '✓ ' : '# '}{s}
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
            <button onClick={() => setWizard(true)} className="mt-4 w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500">
              🚀 Teklif Ver
            </button>
            <Link href={`/jobs/${id}/proposals`} className="mt-2 block rounded-xl border border-slate-200 bg-white py-3 text-center text-sm font-bold text-slate-700 transition hover:bg-slate-100">
              Gelen teklifler (işveren)
            </Link>
          </aside>
        </div>
      </div>

      <ProposalWizard jobId={Number(id)} budget={Number(job.budget)} open={wizard} onClose={() => setWizard(false)} onDone={load} />
    </div>
  );
}
