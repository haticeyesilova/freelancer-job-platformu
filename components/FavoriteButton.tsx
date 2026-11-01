'use client';
import { Heart } from 'lucide-react';
import { useAuth } from './AuthProvider';

/** Favori (kalp) butonu — giriş yapan kullanıcılar favorilere ekleyebilir. */
export default function FavoriteButton({
  jobId, className = '', size = 17, withLabel = false, variant = 'default',
}: {
  jobId: number;
  className?: string;
  size?: number;
  withLabel?: boolean;
  variant?: 'default' | 'card';
}) {
  const { isFavorite, toggleFavorite, favoritesLoading } = useAuth();
  const active = isFavorite(jobId);

  const base = variant === 'card'
    ? 'rounded-full border border-[#1c1c1e]/25 bg-white/55 hover:bg-white'
    : 'rounded-xl border border-[#e2e4ea]';

  return (
    <button
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); void toggleFavorite(jobId); }}
      aria-label={active ? 'Favorilerden çıkar' : 'Favorilere ekle'}
      aria-pressed={active}
      disabled={favoritesLoading}
      className={`inline-flex items-center justify-center gap-1.5 transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-60 ${base} ${withLabel ? 'px-3 py-2 text-[12.5px] font-semibold text-[#5a6170]' : 'h-10 w-10'} ${className}`}
    >
      <Heart size={size} strokeWidth={1.9} className={active ? 'fill-[#f04438] text-[#f04438]' : variant === 'card' ? 'text-[#1c1c1e]/70' : 'text-[#8a90a0]'} />
      {withLabel && <span className="hidden sm:inline">{active ? 'Favorilerimde' : 'Favorilere ekle'}</span>}
    </button>
  );
}
