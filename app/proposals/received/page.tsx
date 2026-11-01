'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Avatar, App, Button, Empty, Spin } from 'antd';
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

export default function ReceivedProposals() {
  const { user, requireLogin } = useAuth();
  const { message, modal } = App.useApp();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/proposals/received', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) return message.error(json.error ?? 'Teklifler yüklenemedi.');
      setRows(json.data ?? []);
    } catch {
      message.error('Teklifler yüklenemedi.');
    } finally { setLoading(false); }
  }, [message]);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    if (user.role !== 'client') { setLoading(false); return; }
    void load();
  }, [user, load]);

  const act = async (pid: number, kind: 'accept' | 'reject') => {
    if (kind === 'accept') {
      const ok = await new Promise<boolean>((resolve) => {
        modal.confirm({
          title: 'Teklif kabul edilsin mi?',
          content: 'İş assigned olur, diğer teklifler otomatik reddedilir.',
          okText: 'Kabul et',
          cancelText: 'Vazgeç',
          onOk: () => resolve(true),
          onCancel: () => resolve(false),
        });
      });
      if (!ok) return;
    }
    const res = await fetch(`/api/proposals/${pid}/${kind}`, { method: 'PATCH' });
    const json = await res.json();
    if (!res.ok) return message.error(json.error ?? 'İşlem başarısız.');
    message.success(kind === 'accept' ? 'Kabul edildi 🎉' : 'Reddedildi.');
    void load();
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
        <h1 className="text-xl font-black">Gelen teklifler</h1>
        <p className="mt-1 text-sm text-slate-500">İlanlarına gelen teklifleri görmek için giriş yapmalısın.</p>
        <Button type="primary" className="!mt-5 !font-bold" onClick={() => requireLogin('Gelen teklifleri görmek için giriş yapmalısın.')}>
          Giriş yap
        </Button>
      </div>
    );
  }

  if (user.role !== 'client') {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
        <h1 className="text-xl font-black">Gelen teklifler</h1>
        <p className="mt-1 text-sm text-slate-500">Bu sayfa sadece işveren hesapları için. Verdiğin teklifleri Tekliflerim sayfasında görebilirsin.</p>
        <Link href="/proposals/mine" className="mt-5 inline-block rounded-xl bg-[#1DBF73] px-6 py-3 text-sm font-bold text-white">
          Tekliflerim →
        </Link>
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
        <h1 className="text-2xl font-black tracking-tight">Gelen teklifler</h1>
        <p className="text-sm text-slate-500">{user.name} · ilanlarına gelen {rows.length} teklif</p>
      </div>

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

      {loading ? <div className="grid place-items-center py-16"><Spin size="large" /></div>
      : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-white p-10 text-center">
          <Empty description={tab === 'all' ? 'Henüz teklif almamışsın' : 'Bu durumda teklif yok'} />
          <Link href="/post-job" className="mt-4 inline-block rounded-xl bg-[#1DBF73] px-6 py-3 text-sm font-bold text-white">
            Yeni ilan ver
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((r) => (
            <div key={r.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex min-w-0 items-start gap-3">
                <Avatar size={44} className="!bg-gradient-to-br !from-indigo-500 !to-violet-500 !font-black">{r.freelancer_name?.[0]}</Avatar>
                <div className="min-w-0">
                  <p className="font-bold">
                    {r.freelancer_name}
                    <span className={`ml-1.5 rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${pill[r.status] ?? pill.pending}`}>{STATUS_LABEL[r.status] ?? r.status}</span>
                  </p>
                  <Link href={`/jobs/${r.job_id}`} className="mt-0.5 block truncate text-sm font-semibold text-[#5b5bd6] hover:underline">
                    {r.job_title} →
                  </Link>
                  <p className="mt-1 line-clamp-2 max-w-xl text-sm text-slate-500">{r.cover_letter}</p>
                  <p className="mt-1.5 text-sm font-extrabold text-emerald-600">
                    {Number(r.price).toLocaleString('tr-TR')} ₺
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                {r.status === 'pending' ? (
                  <>
                    <Button type="primary" onClick={() => act(r.id, 'accept')} className="!rounded-xl !font-bold">Kabul et</Button>
                    <Button danger onClick={() => act(r.id, 'reject')} className="!rounded-xl">Reddet</Button>
                  </>
                ) : (
                  <Link href={`/jobs/${r.job_id}/proposals`} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50">
                    İlanın teklifleri
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
