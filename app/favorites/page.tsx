'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Empty, Spin, Button } from 'antd';
import { Heart } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import FavoriteButton from '@/components/FavoriteButton';

type FavJob = {
  id: number; title: string; budget: string; skills: string[]; status: string;
  client_name: string; location: string; created_at: string;
};

export default function FavoritesPage() {
  const { user, requireLogin, favoriteIds } = useAuth();
  const [rows, setRows] = useState<FavJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    (async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/favorites');
        if (!res.ok) return;
        const json = await res.json();
        setRows(json.data ?? []);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, favoriteIds]);

  if (!user) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <Heart size={40} className="mx-auto mb-3 text-slate-300" />
        <h1 className="text-xl font-black">Favorilerim</h1>
        <p className="mt-1 text-sm text-slate-500">Favori ekleyebilmek ve görmek için giriş yapmalısın.</p>
        <Button type="primary" className="!mt-5 !font-bold" onClick={() => requireLogin('Favorilere erişmek için giriş yapmalısın.')}>
          Giriş yap
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-50 text-rose-500"><Heart size={22} className="fill-rose-500" /></span>
        <div>
          <h1 className="text-2xl font-black tracking-tight">Favorilerim</h1>
          <p className="text-sm text-slate-500">{user.name} hesabına kayıtlı ilanlar</p>
        </div>
      </div>

      {loading ? (
        <div className="grid place-items-center py-16"><Spin size="large" /></div>
      ) : rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Empty description="Henüz favori ilanın yok" />
          <Link href="/jobs" className="mt-4 inline-block rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white">
            İlanlara göz at
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((j) => (
            <div key={j.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <Link href={`/jobs/${j.id}`} className="font-bold text-slate-900 hover:text-indigo-600">{j.title}</Link>
              <p className="mt-1 text-sm text-slate-500">{j.client_name} · {j.location}</p>
              <p className="mt-2 text-xl font-black text-emerald-600">{Number(j.budget).toLocaleString('tr-TR')} ₺</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {(j.skills ?? []).slice(0, 4).map((s) => (
                  <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">#{s}</span>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Link href={`/jobs/${j.id}`} className="flex-1 rounded-xl bg-slate-900 py-2.5 text-center text-sm font-bold text-white">
                  Teklif ver
                </Link>
                <FavoriteButton jobId={j.id} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
