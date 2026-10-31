'use client';
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Alert, Button, Form, Input, Modal, Radio, Tabs, message } from 'antd';
import type { SessionUser } from '@/lib/client-session';

type AuthMode = 'login' | 'register';

export type OpenAuthOptions = {
  mode?: AuthMode;
  reason?: string;
  /** Kayıt formunda önceden seçili gelsin. */
  role?: 'client' | 'freelancer';
};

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
  openAuth: (options?: OpenAuthOptions) => void;
  favoriteIds: number[];
  isFavorite: (jobId: number) => boolean;
  toggleFavorite: (jobId: number) => Promise<boolean>;
  favoritesLoading: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const GREEN = { background: '#1DBF73', borderColor: '#1DBF73', fontWeight: 700 } as const;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authOpen, setAuthOpenState] = useState(false);
  const [loginReason, setLoginReason] = useState('');
  const [mode, setMode] = useState<AuthMode>('login');
  const [preferredRole, setPreferredRole] = useState<'client' | 'freelancer'>('freelancer');
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [loginForm] = Form.useForm();
  const [registerForm] = Form.useForm();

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

  const closeAuth = useCallback(() => {
    setAuthOpenState(false);
    setLoginReason('');
    setAuthError('');
    loginForm.resetFields();
    registerForm.resetFields();
  }, [loginForm, registerForm]);

  const setAuthOpen = useCallback((v: boolean) => {
    if (v) {
      setMode('login');
      setLoginReason('');
      setAuthError('');
      setAuthOpenState(true);
    } else {
      closeAuth();
    }
  }, [closeAuth]);

  const openAuth = useCallback((options?: OpenAuthOptions) => {
    setMode(options?.mode ?? 'login');
    setLoginReason(options?.reason ?? '');
    setPreferredRole(options?.role ?? 'freelancer');
    setAuthError('');
    setAuthOpenState(true);
  }, []);

  useEffect(() => {
    if (!authOpen || mode !== 'register') return;
    registerForm.setFieldsValue({ role: preferredRole });
  }, [authOpen, mode, preferredRole, registerForm]);

  const login = useCallback(async (email: string, password: string) => {
    setBusy(true);
    setAuthError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json.error ?? 'Giriş başarısız. Bilgilerini kontrol et.';
        setAuthError(msg);
        message.error(msg);
        return false;
      }
      setUser(json.user);
      closeAuth();
      message.success(`Hoş geldin, ${json.user.name}!`);
      router.refresh();
      return true;
    } catch {
      const msg = 'Sunucuya bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.';
      setAuthError(msg);
      message.error(msg);
      return false;
    } finally { setBusy(false); }
  }, [closeAuth, router]);

  const register = useCallback(async (name: string, email: string, password: string, role: 'client' | 'freelancer') => {
    setBusy(true);
    setAuthError('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json.error ?? 'Kayıt başarısız. Lütfen tekrar dene.';
        setAuthError(msg);
        message.error(msg);
        return false;
      }
      setUser(json.user);
      closeAuth();
      message.success('Hesap oluşturuldu. Hoş geldin!');
      // Role göre yönlendir: işveren → ilan verme, freelancer → iş arama
      const target = json.user?.role === 'client' ? '/post-job' : '/jobs';
      if (pathname !== target) router.push(target);
      router.refresh();
      return true;
    } catch {
      const msg = 'Sunucuya bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.';
      setAuthError(msg);
      message.error(msg);
      return false;
    } finally { setBusy(false); }
  }, [closeAuth, pathname, router]);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null); setFavoriteIds([]);
    message.info('Çıkış yapıldı.');
    router.refresh();
  }, [router]);

  const requireLogin = useCallback((reason?: string) => {
    if (user) return true;
    openAuth({ mode: 'login', reason: reason ?? 'Bu işlem için giriş yapmalısın.' });
    return false;
  }, [user, openAuth]);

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
      authOpen, setAuthOpen, openAuth, favoriteIds, isFavorite, toggleFavorite, favoritesLoading }),
    [user, loading, login, register, logout, requireLogin, refresh, authOpen, setAuthOpen, openAuth,
      favoriteIds, isFavorite, toggleFavorite, favoritesLoading]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <Modal
        open={authOpen}
        title={mode === 'login' ? 'Giriş yap' : 'Aramıza katıl'}
        onCancel={closeAuth}
        footer={null}
        destroyOnHidden
        width={440}
      >
        {loginReason && <p className="mb-3 text-sm text-slate-500">{loginReason}</p>}
        {authError && <Alert className="!mb-3" type="error" showIcon message={authError} />}
        <Tabs
          activeKey={mode}
          onChange={(k) => { setMode(k as AuthMode); setAuthError(''); }}
          items={[{ key: 'login', label: 'Giriş' }, { key: 'register', label: 'Kayıt ol' }]}
        />
        {mode === 'login' ? (
          <Form form={loginForm} layout="vertical" requiredMark={false}
            onFinish={(v) => login(v.email, v.password)}>
            <p className="mb-3 rounded-xl bg-slate-50 px-3 py-2 text-[12.5px] leading-relaxed text-slate-500 ring-1 ring-slate-200">
              <b>Demo hesaplar</b> · şifre: <b>123456</b><br />
              İşveren: <b>client@acme.test</b> · Freelancer: <b>elif@test.com</b>
            </p>
            <Form.Item label="E-posta" name="email"
              rules={[{ required: true, type: 'email', message: 'Geçerli e-posta girin' }]}>
              <Input placeholder="ornek@mail.com" size="large" autoComplete="email" />
            </Form.Item>
            <Form.Item label="Şifre" name="password"
              rules={[{ required: true, min: 6, message: 'En az 6 karakter' }]}>
              <Input.Password placeholder="••••••" size="large" autoComplete="current-password" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block size="large" loading={busy} style={GREEN}>
              Giriş yap
            </Button>
            <p className="mt-4 text-center text-sm text-slate-500">
              Hesabın yok mu?{' '}
              <button type="button" onClick={() => { setMode('register'); setAuthError(''); }}
                className="font-bold text-[#1DBF73] hover:underline">
                Kayıt ol
              </button>
            </p>
          </Form>
        ) : (
          <Form form={registerForm} layout="vertical" requiredMark={false}
            initialValues={{ role: preferredRole }}
            onFinish={(v) => register(v.name, v.email, v.password, v.role)}>
            <Form.Item label="Ad Soyad" name="name"
              rules={[
                { required: true, message: 'Ad Soyad girin' },
                { min: 2, message: 'En az 2 karakter' },
                { max: 120, message: 'En fazla 120 karakter' },
              ]}>
              <Input placeholder="Adın Soyadın" size="large" autoComplete="name" />
            </Form.Item>
            <Form.Item label="E-posta" name="email"
              rules={[
                { required: true, message: 'E-posta girin' },
                { type: 'email', message: 'Geçerli e-posta girin' },
                { max: 180, message: 'E-posta çok uzun' },
              ]}>
              <Input placeholder="ornek@mail.com" size="large" autoComplete="email" />
            </Form.Item>
            <Form.Item label="Şifre" name="password"
              rules={[
                { required: true, message: 'Şifre girin' },
                { min: 6, message: 'En az 6 karakter' },
                { max: 72, message: 'En fazla 72 karakter' },
              ]}>
              <Input.Password placeholder="En az 6 karakter" size="large" autoComplete="new-password" />
            </Form.Item>
            <Form.Item label="Şifre (tekrar)" name="confirmPassword"
              dependencies={['password']}
              rules={[
                { required: true, message: 'Şifreyi tekrar girin' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) return Promise.resolve();
                    return Promise.reject(new Error('Şifreler eşleşmiyor.'));
                  },
                }),
              ]}>
              <Input.Password placeholder="Şifreyi tekrar girin" size="large" autoComplete="new-password" />
            </Form.Item>
            <Form.Item label="Hesap türü" name="role"
              rules={[{ required: true, message: 'Hesap türü seçin' }]}>
              <Radio.Group className="!flex !flex-col !gap-2">
                <Radio value="freelancer">Freelancer — iş bulmak istiyorum</Radio>
                <Radio value="client">İşveren — ilan vermek istiyorum</Radio>
              </Radio.Group>
            </Form.Item>
            <Button type="primary" htmlType="submit" block size="large" loading={busy} style={GREEN}>
              Kayıt ol
            </Button>
            <p className="mt-4 text-center text-sm text-slate-500">
              Zaten hesabın var mı?{' '}
              <button type="button" onClick={() => { setMode('login'); setAuthError(''); }}
                className="font-bold text-[#1DBF73] hover:underline">
                Giriş yap
              </button>
            </p>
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
