'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Dropdown } from 'antd';
import { ChevronDown, Globe, LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { CATEGORIES } from '@/lib/job-meta';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { user, logout, openAuth } = useAuth();

  const accountMenu = user && (
    <Dropdown
      menu={{
        items: [
          { key: 'name', label: <span className="font-bold">{user.name}</span>, disabled: true },
          { key: 'role', label: user.role === 'client' ? 'İşveren hesabı' : 'Freelancer hesabı', disabled: true },
          { type: 'divider' },
          { key: 'profile', icon: <UserIcon size={14} />, label: 'Profilim', onClick: () => router.push('/profile') },
          { key: 'public-profile', label: 'Herkese açık profilim', onClick: () => router.push(`/profile/${user.id}`) },
          { key: 'dash', label: 'Panelim', onClick: () => router.push('/dashboard') },
          { key: 'fav', label: 'Favorilerim', onClick: () => router.push('/favorites') },
          { type: 'divider' },
          { key: 'logout', icon: <LogOut size={14} />, label: 'Çıkış yap', onClick: () => logout() },
        ],
      }}
    >
      <button className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-black">
        <UserIcon size={15} /> {user.name.split(' ')[0]}
      </button>
    </Dropdown>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center">
          <span className="text-[28px] font-black tracking-tighter text-[#222325]">
            freelance<span className="text-[#1DBF73]">hub</span><span className="text-[#1DBF73]">.</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-[15px] font-semibold text-[#404145] lg:flex">
          <Link href="/dashboard" className="transition hover:text-[#1DBF73]">
            FreelanceHub Pro
          </Link>
          <Dropdown
            menu={{
              items: CATEGORIES.map((c) => ({
                key: c.slug,
                label: c.label,
                onClick: () => router.push(`/jobs?category=${encodeURIComponent(c.slug)}`),
              })),
            }}
          >
            <button className="inline-flex items-center gap-1 transition hover:text-[#1DBF73]">
              Explore <ChevronDown size={15} />
            </button>
          </Dropdown>
          <span className="inline-flex cursor-pointer items-center gap-1.5 text-[#62646a] transition hover:text-[#1DBF73]">
            <Globe size={16} /> English
          </span>
          <Link href="/post-job" className="transition hover:text-[#1DBF73]">
            Become a Seller
          </Link>
          {user ? (
            <>
              <Link href="/jobs" className={pathname?.startsWith('/jobs') ? 'text-[#1DBF73]' : 'transition hover:text-[#1DBF73]'}>
                İşler
              </Link>
              {accountMenu}
            </>
          ) : (
            <>
              <button onClick={() => openAuth({ mode: 'login' })} className="transition hover:text-[#1DBF73]">
                Sign in
              </button>
              <button
                onClick={() => openAuth({ mode: 'register', role: 'freelancer' })}
                className="rounded-md border border-[#1DBF73] px-5 py-2 font-bold text-[#1DBF73] transition hover:bg-[#1DBF73] hover:text-white"
              >
                Join
              </button>
            </>
          )}
        </nav>

        <button onClick={() => setOpen(!open)} className="grid h-10 w-10 place-items-center rounded-lg text-slate-700 lg:hidden" aria-label="Menü">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
          <div className="grid gap-1 text-[15px] font-semibold text-[#404145]">
            <Link href="/jobs" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-50">İşler</Link>
            <p className="px-3 pt-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">Explore</p>
            {CATEGORIES.map((c) => (
              <Link key={c.slug} href={`/jobs?category=${encodeURIComponent(c.slug)}`} onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-[14px] font-medium hover:bg-slate-50">
                {c.label}
              </Link>
            ))}
            <Link href="/dashboard" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-50">Panelim</Link>
            <Link href="/profile" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-50">Profilim</Link>
            <Link href="/post-job" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-50">Become a Seller</Link>
            {user ? (
              <button onClick={() => { logout(); setOpen(false); }} className="rounded-lg px-3 py-2.5 text-left text-red-600">Çıkış yap ({user.name})</button>
            ) : (
              <button onClick={() => { openAuth({ mode: 'login' }); setOpen(false); }} className="mt-1 rounded-md border border-[#1DBF73] px-4 py-2.5 font-bold text-[#1DBF73]">Sign in / Join</button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
