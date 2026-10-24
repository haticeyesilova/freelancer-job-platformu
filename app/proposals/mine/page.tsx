'use client';
import { useEffect, useState } from 'react';
import { Empty, Spin, message } from 'antd';

const pill: Record<string, string> = {
  pending: 'bg-blue-50 text-blue-700 ring-blue-200',
  accepted: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-red-50 text-red-500 ring-red-200',
};

export default function MyProposals() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/proposals/mine', { headers: { 'x-user-id': localStorage.getItem('demo-user-id') ?? '2' } });
        const json = await res.json();
        if (!res.ok) return message.error(json.error ?? 'Yüklenemedi');
        setRows(json.data ?? []);
      } finally { setLoading(false); }
    })();
  }, []);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black tracking-tight">Tekliflerim</h1>
      {loading ? <div className="grid place-items-center py-16"><Spin size="large" /></div>
      : rows.length === 0 ? <div className="rounded-2xl border border-dashed bg-white p-10 text-center"><Empty description="Henüz teklif vermedin" /></div>
      : <div className="grid gap-3 sm:grid-cols-2">
          {rows.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold">{r.job_title}</p>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${pill[r.status]}`}>{r.status}</span>
              </div>
              <p className="mt-2 text-2xl font-black text-emerald-600">{r.price} <span className="text-sm text-slate-400">₺</span></p>
            </div>
          ))}
        </div>}
    </div>
  );
}
