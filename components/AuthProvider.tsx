'use client';
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { Button, Form, Input, Modal, Radio, Tabs, message } from 'antd';
import type { SessionUser } from '@/lib/client-session';

type AuthContextValue = {
  user: SessionUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, role: 'client' | 'freelancer') => Promise<boolean>;
  logout: () => Promise<void>;
  requireLogin: (reason?: string) => boolean;
  refresh: () => Promise<void>;
  authOpen: boolean;
  setAuthOpen: (v: boolean) => void;
  favoriteIds: number[];
  isFavorite: (jobId: number) => boolean;
  toggleFavorite: (jobId: number) => Promise<boolean>;
  favoritesLoading: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [loginReason, setLoginReason] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);

  const loadUser = useCallback(async () => {
    try {
      const res = await fetch('/api/me', { cache: 'no-store' });
      if (!res.ok) { setUser(null); return; }
      const json = await res.json();
      setUser(json.user ?? null);
    } catch { setUser(null); }
  }, []);

  const refresh = useCallback(async () => { await loadUser(); }, [loadUser]);

  useEffect(() => {
    (async () => { await loadUser(); setLoading(false); })();
  }, [loadUser]);

  const login = useCallback(async (email: string, password: string) => {
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { message.error(json.error ?? 'Giriş başarısız.'); return false; }
      setUser(json.user);
      setAuthOpen(false); setLoginReason('');
      message.success(`Hoş geldin, ${json.user.name}!`);
      return true;
    } finally { setBusy(false); }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string, role: 'client' | 'freelancer') => {
    setBusy(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { message.error(json.error ?? 'Kayıt başarısız.'); return false; }
      setUser(json.user);
      setAuthOpen(false); setLoginReason('');
      message.success('Hesap oluşturuldu. Hoş geldin!');
      // Role göre yönlendir: freelancer → iş arama, işveren → ilan verme
      router.push(json.user?.role === 'client' ? '/post-job' : '/jobs');
      return true;
    } finally { setBusy(false); }
  }, [router]);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null); setFavoriteIds([]);
    message.info('Çıkış yapıldı.');
  }, []);

  const requireLogin = useCallback((reason?: string) => {
    if (user) return true;
    setLoginReason(reason ?? 'Bu işlem için giriş yapmalısın.');
    setMode('login'); setAuthOpen(true);
    return false;
  }, [user]);

  const loadFavorites = useCallback(async () => {
    if (!user) { setFavoriteIds([]); return; }
    setFavoritesLoading(true);
    try {
      const res = await fetch('/api/favorites', { cache: 'no-store' });
      if (!res.ok) { setFavoriteIds([]); return; }
      const json = await res.json();
      setFavoriteIds(json.ids ?? []);
    } catch { /* yoksay */ } finally { setFavoritesLoading(false); }
  }, [user]);

  useEffect(() => { if (user) void loadFavorites(); else setFavoriteIds([]); }, [user, loadFavorites]);

  const isFavorite = useCallback((jobId: number) => favoriteIds.includes(jobId), [favoriteIds]);

  const toggleFavorite = useCallback(async (jobId: number) => {
    if (!requireLogin('Favorilere eklemek için giriş yapmalısın.')) return false;
    const active = favoriteIds.includes(jobId);
    setFavoriteIds((ids) => (active ? ids.filter((x) => x !== jobId) : [...ids, jobId]));
    try {
      const res = await fetch(
        active ? `/api/favorites?jobId=${jobId}` : '/api/favorites',
        { method: active ? 'DELETE' : 'POST', headers: { 'Content-Type': 'application/json' },
          body: active ? undefined : JSON.stringify({ jobId }) }
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error ?? 'Favori güncellenemedi.');
      }
      return !active;
    } catch (e) {
      setFavoriteIds((ids) => (active ? [...ids, jobId] : ids.filter((x) => x !== jobId)));
      message.error(e instanceof Error ? e.message : 'Favori güncellenemedi.');
      return active;
    }
  }, [favoriteIds, requireLogin]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, logout, requireLogin, refresh,
      authOpen, setAuthOpen, favoriteIds, isFavorite, toggleFavorite, favoritesLoading }),
    [user, loading, login, register, logout, requireLogin, refresh, authOpen, favoriteIds, isFavorite, toggleFavorite, favoritesLoading]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <Modal open={authOpen} title={mode === 'login' ? 'Giriş yap' : 'Aramıza katıl'}
        onCancel={() => { setAuthOpen(false); setLoginReason(''); }} footer={null} destroyOnHidden>
        {loginReason && <p className="mb-3 text-sm text-slate-500">{loginReason}</p>}
        <Tabs activeKey={mode} onChange={(k) => setMode(k as 'login' | 'register')}
          items={[{ key: 'login', label: 'Giriş' }, { key: 'register', label: 'Kayıt ol' }]} />
        {mode === 'login' ? (
          <Form layout="vertical" onFinish={(v) => login(v.email, v.password)}>
            <p className="mb-3 rounded-xl bg-slate-50 px-3 py-2 text-[12.5px] leading-relaxed text-slate-500 ring-1 ring-slate-200">
              Demo hesap: <b>elif@test.com</b> — ilk girişte yazdığın şifre (en az 6 karakter) hesabına tanımlanır.
            </p>
            <Form.Item label="E-posta" name="email" rules={[{ required: true, type: 'email', message: 'Geçerli e-posta girin' }]}>
              <Input placeholder="ornek@mail.com" size="large" />
            </Form.Item>
            <Form.Item label="Şifre" name="password" rules={[{ required: true, min: 6, message: 'En az 6 karakter' }]}>
              <Input.Password placeholder="••••••" size="large" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block size="large" loading={busy}
              style={{ background: '#1DBF73', borderColor: '#1DBF73', fontWeight: 700 }}>
              Giriş yap
            </Button>
          </Form>
        ) : (
          <Form layout="vertical" initialValues={{ role: 'freelancer' }}
            onFinish={(v) => register(v.name, v.email, v.password, v.role)}>
            <Form.Item label="Ad Soyad" name="name" rules={[{ required: true, min: 2, message: 'En az 2 karakter' }]}>
              <Input placeholder="Adın" size="large" />
            </Form.Item>
            <Form.Item label="E-posta" name="email" rules={[{ required: true, type: 'email', message: 'Geçerli e-posta girin' }]}>
              <Input placeholder="ornek@mail.com" size="large" />
            </Form.Item>
            <Form.Item label="Şifre" name="password" rules={[{ required: true, min: 6, message: 'En az 6 karakter' }]}>
              <Input.Password placeholder="En az 6 karakter" size="large" />
            </Form.Item>
            <Form.Item label="Hesap türü" name="role">
              <Radio.Group>
                <Radio value="freelancer">Freelancer (iş ara)</Radio>
                <Radio value="client">İşveren (ilan ver)</Radio>
              </Radio.Group>
            </Form.Item>
            <Button type="primary" htmlType="submit" block size="large" loading={busy}
              style={{ background: '#1DBF73', borderColor: '#1DBF73', fontWeight: 700 }}>
              Kayıt ol
            </Button>
          </Form>
        )}
      </Modal>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı.');
  return ctx;
}
