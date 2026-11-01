import React from 'react';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { App, ConfigProvider } from 'antd';
import trTR from 'antd/locale/tr_TR';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { AuthProvider } from '@/components/AuthProvider';
import './globals.css';

export const metadata: Metadata = { title: 'FreelanceHub — Freelance hizmetleri', description: 'Aradığın freelance hizmeti hemen bul. İlan yayınla, teklif ver.' };
import type { Metadata } from 'next';

const FOOT = [
  { h: 'Kategoriler', items: ['Programlama & Teknoloji', 'Grafik & Tasarım', 'Dijital Pazarlama', 'Yazı & Çeviri', 'Video & Animasyon'] },
  { h: 'Hakkında', items: ['Kariyer', 'Basın', 'Topluluk', 'Güven & Güvenlik'] },
  { h: 'Destek', items: ['Yardım Merkezi', 'İletişim', 'Gizlilik', 'Şartlar'] },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-white text-[#222325] antialiased">
        <AntdRegistry>
          <ConfigProvider
            locale={trTR}
            theme={{
              token: { colorPrimary: '#1DBF73', borderRadius: 10, fontFamily: 'inherit' },
              components: { Card: { boxShadow: '0 1px 2px rgba(15,23,42,.05)' } },
            }}
          >
            <App component={false}>
              <AuthProvider>
                <Navbar />
                <main className="mx-auto w-full max-w-[1400px] px-4 pb-16 sm:px-6">{children}</main>
                <footer className="border-t border-slate-200 bg-white">
                  <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 sm:grid-cols-4 sm:px-6">
                    <div>
                      <p className="text-2xl font-black tracking-tighter">freelance<span className="text-[#1DBF73]">hub</span><span className="text-[#1DBF73]">.</span></p>
                      <p className="mt-2 text-sm text-[#62646a]">Mini freelance platformu — Next.js + Postgres.</p>
                    </div>
                    {FOOT.map((c) => (
                      <div key={c.h}>
                        <p className="font-bold">{c.h}</p>
                        <ul className="mt-2 space-y-1.5 text-sm text-[#62646a]">
                          {c.items.map((i) => (
                            <li key={i}><Link href="/jobs" className="hover:text-[#1DBF73] hover:underline">{i}</Link></li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-slate-100">
                    <div className="mx-auto flex max-w-[1400px] flex-col gap-1 px-4 py-4 text-sm text-[#62646a] sm:flex-row sm:items-center sm:justify-between sm:px-6">
                      <p>© 2026 FreelanceHub</p>
                      <p>open → assigned → closed · escrow simülasyonu</p>
                    </div>
                  </div>
                </footer>
              </AuthProvider>
            </App>
          </ConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
