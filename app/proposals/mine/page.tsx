'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Empty, Spin, Button } from 'antd';
import { useAuth } from '@/components/AuthProvider';

const pill: Record<string, string> = {
  pending: 'bg-blue-50 text-blue-700 ring-blue-200',
  accepted: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-red-50 text-red-500 ring-red-200',
};
const STATUS_LABEL: Record<string, string> = {
  pending: 'Bekliyor',
  accepted: 'Kabul edildi',
  rejected: 'Reddedildi',
};

const TABS = [
  { key: 'all', label: 'Tümü' },
  { key: 'pending', label: 'Bekleyen' },
  { key: 'accepted', label: 'Kabul edilen' },
  { key: 'rejected', label: 'Reddedilen' },
];

function MyProposalsInner() {
  const sp = useSearchParams();
  const urlStatus = sp.get('status') ?? 'all';
  const { user, requireLogin } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(urlStatus);

  useEffect(() => { setTab(urlStatus); }, [urlStatus]);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    (async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/proposals/mine', { cache: 'no-store' });
        const json = await res.json();
        if (!res.ok) return;
        setRows(json.data ?? []);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  if (!user) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <h1 className="text-xl font-black">Tekliflerim</h1>
        <p className="mt-1 text-sm text-slate-500">Tekliflerinizi görmek için giriş yapmalısınız.</p>
        <Button type="primary" className="!mt-5 !font-bold" onClick={() => requireLogin('Tekliflerini görmek için giriş yapmalısın.')}>
          Giriş yap
        </Button>
      </div>
    );
  }

  const counts = {
    all: rows.length,
    pending: rows.filter((r) => r.status === 'pending').length,
    accepted: rows.filter((r) => r.status === 'accepted').length,
    rejected: rows.filter((r) => r.status === 'rejected').length,
  };
  const filtered = tab === 'all' ? rows : rows.filter((r) => r.status === tab);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black tracking-tight">Tekliflerim</h1>
        <p className="text-sm text-slate-500">{user.name} hesabının teklifleri</p>
      </div>

      {!loading && rows.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const on = tab === t.key;
            return (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`rounded-full px-4 py-[8px] text-[13px] font-semibold ring-1 transition ${on ? 'bg-[#191c20] text-white ring-[#191c20]' : 'bg-white text-[#3c4043] ring-[#e2e4ea] hover:ring-[#191c20]'}`}>
                {t.label}
                <span className={`ml-1.5 ${on ? 'text-white/70' : 'text-[#9aa0aa]'}`}>{counts[t.key as keyof typeof counts]}</span>
              </button>
            );
          })}
        </div>
      )}

      {loading ? <div className="grid place-items-center py-16"><Spin size="large" /></div>
      : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-white p-10 text-center">
          <Empty description="Henüz teklif vermedin" />
          <Link href="/jobs" className="mt-4 inline-block rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white">İlanlara göz at</Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-white p-10 text-center">
          <Empty description="Bu durumda teklifin yok" />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((r) => (
            <Link key={r.id} href={`/jobs/${r.job_id}`} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold">{r.job_title}</p>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${pill[r.status] ?? pill.pending}`}>
                  {STATUS_LABEL[r.status] ?? r.status}
                </span>
              </div>
              <p className="mt-2 text-2xl font-black text-emerald-600">{r.price} <span className="text-sm text-slate-400">₺</span></p>
              {r.cover_letter && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{r.cover_letter}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyProposals() {
  return (
    <Suspense fallback={<div className="grid place-items-center py-16"><Spin size="large" /></div>}>
      <MyProposalsInner />
    </Suspense>
  );
}
