'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { App, Button, Table, Empty, Spin } from 'antd';
import { StatusPill } from '@/components/JobTable';
import { useAuth } from '@/components/AuthProvider';

export default function Dashboard() {
  const { user, requireLogin } = useAuth();
  const { message } = App.useApp();
  const [stats, setStats] = useState({ openJobs: 0, totalProposals: 0, assignedJobs: 0, lockedBudget: '0' });
  const [recent, setRecent] = useState<any[]>([]);
  const [mine, setMine] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    (async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/jobs?status=all&limit=50');
        const json = await res.json();
        if (!res.ok) return message.error('Dashboard yüklenemedi');
        const rows = json.data ?? [];
        const myJobs = user.role === 'client'
          ? rows.filter((r: any) => r.client_id === user.id || r.client_name === user.name)
          : [];
        setRecent(rows.slice(0, 6));
        setMine(myJobs.slice(0, 6));

        if (user.role === 'client') {
          // İşveren: yalnızca kendi ilanları üzerinden özet
          setStats({
            openJobs: myJobs.filter((r: any) => r.status === 'open').length,
            totalProposals: myJobs.reduce((a: number, r: any) => a + (r.proposal_count ?? 0), 0),
            assignedJobs: myJobs.filter((r: any) => r.status === 'assigned').length,
            lockedBudget: String(myJobs.filter((r: any) => r.status === 'assigned')
              .reduce((a: number, r: any) => a + Number(r.budget), 0)),
          });
        } else {
          // Freelancer: teklifleri ve kabul edilen (atanan) işleri
          const pr = await fetch('/api/proposals/mine', { cache: 'no-store' });
          const pj = pr.ok ? await pr.json() : { data: [] };
          const myProposals: any[] = pj.data ?? [];
          const accepted = myProposals.filter((p) => p.status === 'accepted');
          setStats({
            openJobs: rows.filter((r: any) => r.status === 'open').length,
            totalProposals: myProposals.length,
            assignedJobs: accepted.length,
            lockedBudget: String(accepted.reduce((a: number, p: any) => a + Number(p.price), 0)),
          });
        }
      } finally { setLoading(false); }
    })();
  }, [user, message]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <p className="text-4xl">👋</p>
        <h1 className="mt-2 text-2xl font-black">Panelini görmek için giriş yap</h1>
        <p className="mt-1 text-sm text-[#62646a]">İşveren ve freelancer panelleri girişten sonra burada.</p>
        <Button type="primary" size="large" className="mt-5 !font-bold"
          style={{ background: '#1DBF73', borderColor: '#1DBF73' }}
          onClick={() => requireLogin('Panele erişmek için giriş yapmalısın.')}>
          Giriş yap / Kayıt ol
        </Button>
      </div>
    );
  }

  if (loading) return <div className="grid place-items-center py-20"><Spin size="large" /></div>;

  const isClient = user.role === 'client';
  const cards = isClient
    ? [
        { label: 'Açık iş', value: stats.openJobs, icon: '🟢', href: '/jobs?mine=1&status=open', hint: 'Açık ilanlarını gör →' },
        { label: 'Toplam teklif', value: stats.totalProposals, icon: '💬', href: '/proposals/received', hint: 'Gelen teklifleri gör →' },
        { label: 'Atanan iş', value: stats.assignedJobs, icon: '⚡', href: '/jobs?mine=1&status=assigned', hint: 'Atanan ilanlarını aç →' },
        {
          label: 'Kilitli bütçe', value: `$${Number(stats.lockedBudget).toLocaleString('en-US')}`, icon: '🔒',
          href: '/jobs?mine=1&status=assigned&sort=budget_desc', hint: 'Escrow detay →',
        },
      ]
    : [
        { label: 'Açık iş', value: stats.openJobs, icon: '🟢', href: '/jobs?status=open', hint: 'Açık ilanları keşfet →' },
        { label: 'Toplam teklif', value: stats.totalProposals, icon: '💬', href: '/proposals/mine', hint: 'Tekliflerini gör →' },
        { label: 'Atanan iş', value: stats.assignedJobs, icon: '⚡', href: '/proposals/mine?status=accepted', hint: 'Kabul edilenleri gör →' },
        {
          label: 'Kilitli bütçe', value: `$${Number(stats.lockedBudget).toLocaleString('en-US')}`, icon: '🔒',
          href: '/proposals/mine?status=accepted', hint: 'Escrow detay →',
        },
      ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            {isClient ? 'İşveren paneli' : 'Freelancer paneli'} 👋 {user.name}
          </h1>
          <p className="text-sm text-[#62646a]">
            {isClient ? 'İlanların ve gelen teklifler burada.' : 'Tekliflerin ve favorilerin burada.'}
          </p>
        </div>
        {isClient && (
          <Link href="/post-job" className="rounded-lg bg-[#1DBF73] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#19a463]">
            + Yeni ilan ver
          </Link>
        )}
        <Link href="/profile" className="rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
          Profilimi düzenle
        </Link>
      </div>
      {!user.headline && !user.bio && (
        <Link href="/profile" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 transition hover:bg-emerald-100">
          <span className="text-sm font-semibold text-emerald-900">
            👋 Profilin henüz boş. Ön yazı ve yetkinlik ekleyerek işverenlere kendini tanıt.
          </span>
          <span className="text-sm font-bold text-emerald-700">Profili tamamla →</span>
        </Link>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="group block rounded-2xl border border-slate-200 bg-[#f5f5f5] p-4 transition hover:-translate-y-1 hover:shadow-lg">
            <p className="text-2xl">{c.icon}</p>
            <p className="mt-2 text-2xl font-black">{c.value}</p>
            <p className="text-xs text-[#62646a]">{c.label}</p>
            <p className="mt-1 text-xs font-bold text-[#1DBF73] opacity-0 transition group-hover:opacity-100">{c.hint}</p>
          </Link>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <p className="font-bold">{isClient ? 'Son işler' : 'Öne çıkan işler'}</p>
          <Link href={isClient ? '/jobs?mine=1' : '/jobs'} className="text-sm font-bold text-[#1DBF73] hover:underline">Tümü →</Link>
        </div>
        {(isClient ? mine : recent).length === 0
          ? <div className="p-8 text-center"><Empty description="Henüz iş yok" /></div>
          : <Table dataSource={isClient ? mine : recent} rowKey="id" pagination={false} scroll={{ x: 500 }}>
              <Table.Column title="Başlık" dataIndex="title" />
              <Table.Column title="Bütçe" dataIndex="budget" render={(b: string) => <b className="text-[#0e3b22]">${b}</b>} />
              <Table.Column title="Durum" dataIndex="status" render={(s: string) => <StatusPill status={s} />} />
            </Table>}
      </div>
      {!isClient && (
        <div className="flex gap-3">
          <Link href="/proposals/mine" className="flex-1 rounded-2xl border border-slate-200 bg-white p-4 text-center font-bold shadow-sm transition hover:shadow-md">
            💬 Tekliflerim →
          </Link>
          <Link href="/favorites" className="flex-1 rounded-2xl border border-slate-200 bg-white p-4 text-center font-bold shadow-sm transition hover:shadow-md">
            ❤️ Favorilerim →
          </Link>
        </div>
      )}
    </div>
  );
}
