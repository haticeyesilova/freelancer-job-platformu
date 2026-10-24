'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Select } from 'antd';
import { Briefcase, Send, LayoutDashboard, PlusCircle, Menu, X } from 'lucide-react';

const LINKS = [
  { href: '/jobs', label: 'İşler', Icon: Briefcase },
  { href: '/proposals/mine', label: 'Tekliflerim', Icon: Send },
  { href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState('2');

  useEffect(() => {
    setUserId(localStorage.getItem('demo-user-id') ?? '2');
  }, []);

  const isActive = (href: string) => pathname === href || pathname?.startsWith(href + '/');

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-lg font-black text-white shadow-lg shadow-indigo-600/25">F</span>
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            Freelance<span className="text-indigo-600">Hub</span>
          </span>
        </Link>

        {/* Masaüstü: ikonlu buton navigasyon */}
        <nav className="hidden items-center gap-1.5 md:flex">
          {LINKS.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className={`group inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 ${
                isActive(href)
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 ring-indigo-600 hover:bg-indigo-500 hover:shadow-lg hover:shadow-indigo-500/40 hover:ring-indigo-500'
                  : 'bg-white text-slate-600 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-700 hover:shadow-md hover:shadow-indigo-200/60 hover:ring-indigo-300'
              }`}
            >
              <Icon size={16} strokeWidth={2.25} className="transition-transform duration-200 group-hover:scale-125 group-hover:-rotate-6" />
              {label}
            </Link>
          ))}
          <Link
            href="/post-job"
            className={`group inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 ${
              isActive('/post-job')
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/25 ring-transparent hover:shadow-lg hover:shadow-violet-500/40 hover:brightness-110'
                : 'bg-slate-900 text-white shadow ring-slate-900 hover:bg-gradient-to-r hover:from-indigo-600 hover:to-violet-600 hover:shadow-lg hover:shadow-indigo-500/40 hover:ring-transparent'
            }`}
          >
            <PlusCircle size={16} strokeWidth={2.25} className="transition-transform duration-200 group-hover:scale-125 group-hover:rotate-90" />
            İlan Ver
          </Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Select
            value={userId}
            onChange={(v) => { setUserId(v); localStorage.setItem('demo-user-id', v); }}
            options={[
              { value: '1', label: '🏢 İşveren (1)' },
              { value: '2', label: '🧑‍💻 Elif (2)' },
              { value: '3', label: '🧑‍💻 Mert (3)' },
            ]}
            className="w-40"
          />
        </div>

        <button onClick={() => setOpen(!open)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 hover:shadow-md active:translate-y-0 active:scale-95 md:hidden" aria-label="Menü">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobil menü: ikonlu butonlar */}
      {open && (
        <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
          <div className="grid gap-1.5">
            {[...LINKS, { href: '/post-job', label: 'İlan Ver', Icon: PlusCircle }].map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={`group inline-flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold ring-1 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 ${
                  isActive(href)
                    ? 'bg-indigo-600 text-white ring-indigo-600 hover:bg-indigo-500 hover:shadow-lg hover:shadow-indigo-500/40'
                    : 'bg-white text-slate-700 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-700 hover:ring-indigo-300 hover:shadow-md'
                }`}
              >
                <Icon size={17} strokeWidth={2.25} className="transition-transform duration-200 group-hover:scale-125" />
                {label}
              </Link>
            ))}
            <Select
              value={userId}
              onChange={(v) => { setUserId(v); localStorage.setItem('demo-user-id', v); }}
              options={[
                { value: '1', label: '🏢 İşveren (1)' },
                { value: '2', label: '🧑‍💻 Elif (2)' },
                { value: '3', label: '🧑‍💻 Mert (3)' },
              ]}
              className="mt-1 w-full"
            />
          </div>
        </div>
      )}
    </header>
  );
}
