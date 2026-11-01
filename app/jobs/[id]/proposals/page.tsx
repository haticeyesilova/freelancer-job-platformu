'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Avatar, Tag, Button, App, Empty, Spin } from 'antd';
import { useAuth } from '@/components/AuthProvider';

const pill: Record<string, string> = {
  pending: 'bg-blue-50 text-blue-700 ring-blue-200',
  accepted: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-red-50 text-red-500 ring-red-200',
};

export default function IncomingProposals() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { message, modal } = App.useApp();

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/jobs/${id}/proposals`);
      const json = await res.json();
      if (!res.ok) return message.error(json.error ?? 'Yüklenemedi');
      setRows(json.data ?? []);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [id, user]);

  const act = async (pid: number, kind: 'accept' | 'reject') => {
    if (kind === 'accept') {
      const ok = await new Promise<boolean>((resolve) => {
        modal.confirm({ title: 'Teklif kabul edilsin mi?', content: 'İş assigned olur, diğer teklifler otomatik reddedilir.', okText: 'Kabul et', cancelText: 'Vazgeç', onOk: () => resolve(true), onCancel: () => resolve(false) });
      });
      if (!ok) return;
    }
    const res = await fetch(`/api/proposals/${pid}/${kind}`, { method: 'PATCH', });
    const json = await res.json();
    if (!res.ok) return message.error(json.error ?? 'İşlem başarısız');
    message.success(kind === 'accept' ? 'Kabul edildi 🎉' : 'Reddedildi.');
    load();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black tracking-tight">Gelen teklifler <span className="text-slate-400">#{id}</span></h1>
        <p className="text-sm text-slate-500">{rows.length} teklif · kabul transaction&apos;lı çalışır</p>
      </div>
      {loading ? <div className="grid place-items-center py-16"><Spin size="large" /></div>
      : rows.length === 0 ? <div className="rounded-2xl border border-dashed bg-white p-10 text-center"><Empty description="Henüz teklif yok" /></div>
      : <div className="grid gap-3">
          {rows.map((r) => (
            <div key={r.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex items-start gap-3">
                <Avatar size={44} className="!bg-gradient-to-br !from-indigo-500 !to-violet-500 !font-black">{r.freelancer_name?.[0]}</Avatar>
                <div>
                  <p className="font-bold">
                    <Link href={`/profile/${r.freelancer_id}`} className="hover:text-[#1DBF73] hover:underline">
                      {r.freelancer_name}
                    </Link>{' '}
                    <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${pill[r.status]}`}>{r.status}</span>
                  </p>
                  <p className="mt-0.5 line-clamp-2 max-w-xl text-sm text-slate-500">{r.cover_letter}</p>
                  <p className="mt-1 text-sm font-extrabold text-emerald-600">{r.price} ₺</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button type="primary" onClick={() => act(r.id, 'accept')} className="!rounded-xl !font-bold">Kabul et</Button>
                <Button danger onClick={() => act(r.id, 'reject')} className="!rounded-xl">Reddet</Button>
              </div>
            </div>
          ))}
        </div>}
    </div>
  );
}
