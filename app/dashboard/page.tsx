'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Table, message, Empty } from 'antd';
import { StatusPill } from '@/components/JobTable';

export default function Dashboard() {
  const [stats, setStats] = useState({ openJobs: 0, totalProposals: 0, assignedJobs: 0, lockedBudget: '0' });
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const res = await fetch('/api/jobs?status=all&limit=20', { headers: { 'x-user-id': localStorage.getItem('demo-user-id') ?? '1' } });
      const json = await res.json();
      if (!res.ok) return message.error('Dashboard yüklenemedi');
      const rows = json.data ?? [];
      setRecent(rows.slice(0, 6));
      setStats({
        openJobs: rows.filter((r: any) => r.status === 'open').length,
        totalProposals: rows.reduce((a: number, r: any) => a + (r.proposal_count ?? 0), 0),
        assignedJobs: rows.filter((r: any) => r.status === 'assigned').length,
        lockedBudget: String(rows.filter((r: any) => r.status === 'assigned').reduce((a: number, r: any) => a + Number(r.budget), 0)),
      });
    })();
  }, []);

  const topJob = [...recent].sort((a, b) => (b.proposal_count ?? 0) - (a.proposal_count ?? 0))[0];
  const cards = [
    { label: 'Açık iş', value: stats.openJobs, icon: '🟢', bg: 'from-emerald-500 to-teal-500', href: '/jobs?status=open', hint: 'Listeyi aç →' },
    { label: 'Toplam teklif', value: stats.totalProposals, icon: '💬', bg: 'from-indigo-500 to-violet-500', href: topJob ? `/jobs/${topJob.id}/proposals` : '/jobs?status=all', hint: 'Teklifleri gör →' },
    { label: 'Atanan iş', value: stats.assignedJobs, icon: '⚡', bg: 'from-amber-500 to-orange-500', href: '/jobs?status=assigned', hint: 'Atananları aç →' },
    { label: 'Kilitli bütçe', value: `${stats.lockedBudget} ₺`, icon: '🔒', bg: 'from-slate-700 to-slate-900', href: '/jobs?status=assigned', hint: 'Escrow detay →' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">İşveren paneli</h1>
        <p className="text-sm text-slate-500">Karta tıkla, ilgili listeye git</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="group block overflow-hidden overflow-clip rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:ring-2 hover:ring-indigo-300 active:translate-y-0 active:scale-[.98] isolate">
            <div className={`bg-gradient-to-r ${c.bg} px-4 pb-6 pt-4 text-2xl overflow-hidden`}><span className="inline-block transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3 origin-left">{c.icon}</span></div>
            <div className="-mt-4 px-4 pb-4">
              <div className="rounded-xl bg-white px-3 py-2 shadow-sm ring-1 ring-slate-200 transition group-hover:ring-indigo-300">
                <p className="text-xl font-black">{c.value}</p>
                <p className="text-xs text-slate-500">{c.label}</p>
                <p className="mt-1 text-xs font-bold text-indigo-600 opacity-0 transition-opacity duration-200 group-hover:opacity-100">{c.hint}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <p className="border-b border-slate-100 px-5 py-3 font-bold">Son işler</p>
        {recent.length === 0
          ? <div className="p-8 text-center"><Empty description="Henüz iş yok" /></div>
          : <Table dataSource={recent} rowKey="id" pagination={false} scroll={{ x: 500 }}>
              <Table.Column title="Başlık" dataIndex="title" />
              <Table.Column title="Bütçe" dataIndex="budget" render={(b: string) => <b className="text-emerald-600">{b} ₺</b>} />
              <Table.Column title="Durum" dataIndex="status" render={(s: string) => <StatusPill status={s} />} />
            </Table>}
      </div>
    </div>
  );
}
