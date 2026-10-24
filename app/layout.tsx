import React from 'react';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { ConfigProvider } from 'antd';
import trTR from 'antd/locale/tr_TR';
import Navbar from '@/components/Navbar';
import './globals.css';

export const metadata = { title: 'FreelanceHub — Mini Job Platformu', description: 'İş yayınlayın, teklif verin, atama yapın.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen text-slate-900 antialiased">
        <AntdRegistry>
          <ConfigProvider
            locale={trTR}
            theme={{
              token: { colorPrimary: '#4f46e5', borderRadius: 12, fontFamily: 'inherit' },
              components: { Card: { boxShadow: '0 1px 2px rgba(15,23,42,.05)' } },
            }}
          >
            <Navbar />
            {/* Dekoratif arka plan katmanları */}
            <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
              <div className="bg-grid-slate absolute inset-0" />
              <div className="absolute -top-32 right-[-6rem] h-96 w-96 rounded-full bg-indigo-400/25 blur-3xl" />
              <div className="absolute left-[-7rem] top-1/3 h-96 w-96 rounded-full bg-teal-300/25 blur-3xl" />
              <div className="absolute bottom-[-8rem] right-1/4 h-96 w-96 rounded-full bg-fuchsia-400/20 blur-3xl" />
            </div>
            <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">{children}</main>
            <footer className="border-t border-white/40 bg-white/60 backdrop-blur-xl">
              <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p><strong className="text-slate-800">FreelanceHub</strong> · Proje 08 — Next.js + Postgres + Ant Design</p>
                <p>open → assigned → closed · escrow simülasyonu · % eşleşme</p>
              </div>
            </footer>
          </ConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
