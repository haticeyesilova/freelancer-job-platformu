'use client';
import { Heart } from 'lucide-react';
import { useAuth } from './AuthProvider';

/** Favori (kalp) butonu — giriş yapan kullanıcılar favorilere ekleyebilir. */
export default function FavoriteButton({
  jobId, className = '', size = 17, withLabel = false,
}: {
  jobId: number;
  className?: string;
  size?: number;
  withLabel?: boolean;
}) {
  const { isFavorite, toggleFavorite, favoritesLoading } = useAuth();
  const active = isFavorite(jobId);

  return (
    <button
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); void toggleFavorite(jobId); }}
      aria-label={active ? 'Favorilerden çıkar' : 'Favorilere ekle'}
      aria-pressed={active}
      disabled={favoritesLoading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e2e4ea] transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-60 ${withLabel ? 'px-3 py-2 text-[12.5px] font-semibold text-[#5a6170]' : 'h-10 w-10'} ${className}`}
    >
      <Heart size={size} strokeWidth={1.9} className={active ? 'fill-[#f04438] text-[#f04438]' : 'text-[#8a90a0]'} />
      {withLabel && <span className="hidden sm:inline">{active ? 'Favorilerimde' : 'Favorilere ekle'}</span>}
    </button>
  );
}
