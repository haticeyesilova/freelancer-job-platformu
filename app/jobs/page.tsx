'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Input, Select, InputNumber, Empty, message, Button } from 'antd';
import JobTable, { JobRow } from '@/components/JobTable';

function JobsInner() {
  const sp = useSearchParams();
  const [data, setData] = useState<JobRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [minBudget, setMinBudget] = useState<number | null>(null);
  const [status, setStatus] = useState(sp.get('status') ?? 'open');

  useEffect(() => {
    const s = sp.get('status');
    if (s) setStatus(s);
  }, [sp]);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (skills.length) qs.set('skills', skills.join(','));
      if (minBudget) qs.set('minBudget', String(minBudget));
      qs.set('status', status);
      if (search) qs.set('search', search);
      const res = await fetch(`/api/jobs?${qs.toString()}`);
      const json = await res.json();
      setData(json.data ?? []);
      setTotal(json.pagination?.total ?? 0);
    } catch { message.error('Liste yüklenemedi.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [status]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">İşleri keşfet</h1>
        <p className="text-sm text-slate-500">{total} sonuç · yetenek ve bütçeye göre filtrele</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_220px_160px_150px_auto]">
          <Input.Search
            placeholder="🔍 Başlık veya açıklama ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={load}
            allowClear
            size="large"
          />
          <Select mode="tags" placeholder="Yetenek: react, node..." value={skills} onChange={setSkills} size="large" className="w-full" />
          <InputNumber placeholder="Min bütçe ₺" value={minBudget} onChange={setMinBudget} min={0} size="large" className="w-full" />
          <Select
            value={status}
            onChange={setStatus}
            size="large"
            className="w-full"
            options={[
              { value: 'open', label: '🟢 Açık' },
              { value: 'assigned', label: '🟠 Atanmış' },
              { value: 'closed', label: '⚪ Kapalı' },
              { value: 'all', label: 'Tümü' },
            ]}
          />
          <Button type="primary" size="large" onClick={load} className="!rounded-xl !px-6 !font-bold">
            Filtrele
          </Button>
        </div>
        {skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {skills.map((s) => (
              <button key={s} onClick={() => setSkills(skills.filter((x) => x !== s))} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
                #{s} ✕
              </button>
            ))}
          </div>
        )}
      </div>

      {data.length === 0 && !loading
        ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><Empty description="Bu filtrede iş bulunamadı" /></div>
        : <JobTable data={data} loading={loading} />}
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<p className="py-16 text-center text-slate-500">Yükleniyor...</p>}>
      <JobsInner />
    </Suspense>
  );
}
