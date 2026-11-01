'use client';
// antd v5 + React 19 uyumluluğu. Turbopack'ta server component (layout) içinden
// yapılan side-effect import'u client bundle'a dahil edilmediği için burada,
// uygulamanın her zaman yüklenen client girişinde import ediyoruz.
import '@ant-design/v5-patch-for-react-19';
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { App } from 'antd';
import AuthModal from './AuthModal';
import type { SessionUser } from '@/lib/client-session';

export type AuthMode = 'login' | 'register';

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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { message } = App.useApp();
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
  }, []);

  const setAuthMode = useCallback((next: AuthMode) => {
    setMode(next);
    setAuthError('');
  }, []);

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
  }, [closeAuth, message, router]);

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
  }, [closeAuth, message, pathname, router]);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null); setFavoriteIds([]);
    message.info('Çıkış yapıldı.');
    router.refresh();
  }, [message, router]);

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
  }, [favoriteIds, message, requireLogin]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, logout, requireLogin, refresh,
      authOpen, setAuthOpen, openAuth, favoriteIds, isFavorite, toggleFavorite, favoritesLoading }),
    [user, loading, login, register, logout, requireLogin, refresh, authOpen, setAuthOpen, openAuth,
      favoriteIds, isFavorite, toggleFavorite, favoritesLoading]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal
        open={authOpen}
        mode={mode}
        reason={loginReason}
        preferredRole={preferredRole}
        error={authError}
        busy={busy}
        onModeChange={setAuthMode}
        onClose={closeAuth}
        onLogin={login}
        onRegister={register}
      />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı.');
  return ctx;
}
