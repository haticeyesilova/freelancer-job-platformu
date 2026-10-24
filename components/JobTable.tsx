'use client';
import { Table, Tag, Badge } from 'antd';
import Link from 'next/link';

export type JobRow = {
  id: number; title: string; budget: string; skills: string[];
  status: string; client_name: string; proposal_count: number; created_at: string;
};

const statusStyle: Record<string, string> = {
  open: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  assigned: 'bg-amber-50 text-amber-700 ring-amber-200',
  closed: 'bg-slate-100 text-slate-500 ring-slate-200',
};

// Mobil uyumluluk için: küçük ekranda kart görünümü, büyük ekranda tablo
export function StatusPill({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${statusStyle[status] ?? statusStyle.closed}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />{status}
    </span>
  );
}

export function SkillTags({ skills }: { skills: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {skills.map((s) => (
        <span key={s} className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">#{s}</span>
      ))}
    </div>
  );
}

export default function JobTable({ data, loading }: { data: JobRow[]; loading: boolean }) {
  return (
    <>
      {/* Mobil kartlar */}
      <div className="grid gap-3 md:hidden">
        {data.map((j) => (
          <Link key={j.id} href={`/jobs/${j.id}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold leading-snug">{j.title}</h3>
              <StatusPill status={j.status} />
            </div>
            <p className="mt-1 text-sm font-extrabold text-emerald-600">{j.budget} ₺ <span className="font-normal text-slate-400">· 💬 {j.proposal_count} teklif</span></p>
            <div className="mt-2"><SkillTags skills={j.skills} /></div>
          </Link>
        ))}
      </div>
      {/* Masaüstü tablo */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
        <Table dataSource={data} rowKey="id" loading={loading} pagination={{ pageSize: 8, showSizeChanger: false }}>
          <Table.Column title="İş" dataIndex="title" render={(t: string, r: JobRow) => (
            <Link href={`/jobs/${r.id}`} className="font-semibold text-slate-900 hover:text-indigo-600">
              {t}<span className="block text-xs font-normal text-slate-400">{r.client_name}</span>
            </Link>
          )} />
          <Table.Column title="Bütçe" dataIndex="budget" sorter={(a: JobRow, b: JobRow) => Number(a.budget) - Number(b.budget)} render={(b: string) => <span className="font-extrabold text-emerald-600">{b} ₺</span>} />
          <Table.Column title="Yetenekler" dataIndex="skills" render={(s: string[]) => <SkillTags skills={s} />} />
          <Table.Column title="Teklif" dataIndex="proposal_count" render={(c: number) => <Badge count={c} showZero color={c > 0 ? '#4f46e5' : '#cbd5e1'} />} />
          <Table.Column title="Durum" dataIndex="status" render={(s: string) => <StatusPill status={s} />} />
        </Table>
      </div>
    </>
  );
}
