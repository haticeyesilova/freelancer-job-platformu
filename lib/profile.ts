// Kullanıcının kendi kurguladığı profil: tipler, doğrulama ve tema tanımları.
// Bu dosya hem sunucu (API) hem istemci (editör/önizleme) tarafından kullanılır;
// bu yüzden burada DB veya Next.js'e özel import bulunmaz.

export type ProfileRole = 'client' | 'freelancer';

export type CustomSection = { title: string; content: string };

export type ProfileFields = {
  name: string;
  headline: string;
  bio: string;
  location: string;
  hourly_rate: number | null;
  experience_years: number;
  availability: string;
  website: string;
  portfolio_url: string;
  languages: string[];
  education: string[];
  experience: string[];
  skills: string[];
  custom_sections: CustomSection[];
  accent: AccentKey;
  avatar_url: string;
  profile_public: boolean;
};

export type ProfileData = ProfileFields & {
  id: number;
  email: string;
  role: ProfileRole;
  rating: number | string;
  created_at?: string;
};

export type ProfileStats = {
  completedJobs: number;
  totalProposals: number;
  reviewCount: number;
};

/** Profil kartlarında kullanılan hazır renk temaları. */
export const ACCENTS = [
  { key: 'emerald', label: 'Zümrüt', gradient: 'from-[#0e3b22] to-[#1DBF73]', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-[#1DBF73]' },
  { key: 'indigo', label: 'İndigo', gradient: 'from-[#312e81] to-[#6366f1]', chip: 'bg-indigo-50 text-indigo-700 ring-indigo-200', dot: 'bg-indigo-500' },
  { key: 'rose', label: 'Gül', gradient: 'from-[#7f1d1d] to-[#f43f5e]', chip: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-500' },
  { key: 'amber', label: 'Amber', gradient: 'from-[#78350f] to-[#f59e0b]', chip: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-amber-500' },
  { key: 'sky', label: 'Gökyüzü', gradient: 'from-[#0c4a6e] to-[#0ea5e9]', chip: 'bg-sky-50 text-sky-700 ring-sky-200', dot: 'bg-sky-500' },
  { key: 'slate', label: 'Gece', gradient: 'from-[#0f172a] to-[#475569]', chip: 'bg-slate-100 text-slate-700 ring-slate-300', dot: 'bg-slate-600' },
] as const;

export type AccentKey = (typeof ACCENTS)[number]['key'];

export const ACCENT_MAP = Object.fromEntries(
  ACCENTS.map((a) => [a.key, a])
) as Record<AccentKey, (typeof ACCENTS)[number]>;

export function accentOf(key?: string | null) {
  return ACCENT_MAP[(key as AccentKey) ?? 'emerald'] ?? ACCENT_MAP.emerald;
}

/** DB'den gelen satırı güvenli bir ProfileData'ya çevirir. */
export function toProfileData(row: Record<string, unknown>): ProfileData {
  const arr = (v: unknown): string[] =>
    Array.isArray(v) ? v.map((x) => String(x)) : [];
  const sections = (v: unknown): CustomSection[] => {
    if (!Array.isArray(v)) return [];
    return v
      .filter((x): x is Record<string, unknown> => typeof x === 'object' && x !== null)
      .map((x) => ({ title: String(x.title ?? ''), content: String(x.content ?? '') }))
      .filter((s) => s.title || s.content);
  };
  return {
    id: Number(row.id),
    email: String(row.email ?? ''),
    role: row.role === 'client' ? 'client' : 'freelancer',
    name: String(row.name ?? ''),
    skills: arr(row.skills),
    rating: (row.rating as number | string) ?? 0,
    created_at: row.created_at ? String(row.created_at) : undefined,
    headline: String(row.headline ?? ''),
    bio: String(row.bio ?? ''),
    location: String(row.location ?? ''),
    hourly_rate: row.hourly_rate === null || row.hourly_rate === undefined ? null : Number(row.hourly_rate),
    experience_years: Number(row.experience_years ?? 0),
    availability: String(row.availability ?? 'Müsait'),
    website: String(row.website ?? ''),
    portfolio_url: String(row.portfolio_url ?? ''),
    languages: arr(row.languages),
    education: arr(row.education),
    experience: arr(row.experience),
    custom_sections: sections(row.custom_sections),
    accent: (row.accent as AccentKey) ?? 'emerald',
    avatar_url: String(row.avatar_url ?? ''),
    profile_public: row.profile_public !== false,
  };
}

/** Profil alanlarını SELECT etmek için ortak kolon listesi. */
export const PROFILE_COLUMNS = [
  'id', 'email', 'role', 'name', 'skills', 'rating', 'created_at',
  'headline', 'bio', 'location', 'hourly_rate', 'experience_years',
  'availability', 'website', 'portfolio_url', 'languages', 'education',
  'experience', 'custom_sections', 'accent', 'avatar_url', 'profile_public',
].join(', ');

const MAX = {
  name: 120,
  headline: 160,
  bio: 4000,
  location: 120,
  availability: 80,
  website: 200,
  portfolio_url: 300,
  avatar_url: 500,
  listItem: 160,
  sectionTitle: 80,
  sectionContent: 1000,
};

function cleanString(value: unknown, max: number): string {
  return String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
}

function cleanUrl(value: unknown, max: number): string {
  const raw = cleanString(value, max);
  if (!raw) return '';
  // Kullanıcı "github.com/x" yazarsa başına https:// ekle.
  const withProto = /^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(raw) ? `https://${raw}` : raw;
  // Yalnızca http(s) bağlantılarına izin ver (javascript: vb. engellenir).
  return /^https?:\/\/[^\s]+$/i.test(withProto) ? withProto : '';
}

function cleanList(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const s = String(item ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
    const key = s.toLocaleLowerCase('tr');
    if (!s || seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= 30) break;
  }
  return out;
}

function cleanSections(value: unknown): CustomSection[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 8)
    .map((s) => {
      const obj = (typeof s === 'object' && s !== null ? s : {}) as Record<string, unknown>;
      return {
        title: cleanString(obj.title, MAX.sectionTitle),
        content: cleanString(obj.content, MAX.sectionContent),
      };
    })
    .filter((s) => s.title || s.content);
}

export type ProfileValidationResult =
  | { ok: true; value: ProfileFields }
  | { ok: false; error: string };

/** PATCH gövdesini doğrular ve DB'ye yazılacak güvenli değerleri döndürür. */
export function validateProfileInput(body: Record<string, unknown>): ProfileValidationResult {
  const name = cleanString(body.name, MAX.name).replace(/\s+/g, ' ');
  if (name.length < 2) return { ok: false, error: 'Ad Soyad en az 2 karakter olmalı.' };

  const headline = cleanString(body.headline, MAX.headline);
  const bio = cleanString(body.bio, MAX.bio);
  if (bio && bio.length < 10) {
    return { ok: false, error: 'Ön yazı en az 10 karakter olmalı.' };
  }

  const rawRate = body.hourly_rate;
  let hourly_rate: number | null = null;
  if (rawRate !== null && rawRate !== undefined && String(rawRate).trim() !== '') {
    const n = Number(rawRate);
    if (!Number.isFinite(n) || n < 0 || n > 1_000_000) {
      return { ok: false, error: 'Saatlik ücret 0 ile 1.000.000 arasında olmalı.' };
    }
    hourly_rate = Math.round(n * 100) / 100;
  }

  const rawYears = Number(body.experience_years ?? 0);
  if (!Number.isFinite(rawYears) || rawYears < 0 || rawYears > 70) {
    return { ok: false, error: 'Deneyim yılı 0 ile 70 arasında olmalı.' };
  }

  const accent = String(body.accent ?? 'emerald') as AccentKey;
  if (!ACCENT_MAP[accent]) return { ok: false, error: 'Geçersiz profil teması.' };

  return {
    ok: true,
    value: {
      name,
      headline,
      bio,
      location: cleanString(body.location, MAX.location),
      hourly_rate,
      experience_years: Math.round(rawYears),
      availability: cleanString(body.availability, MAX.availability) || 'Müsait',
      website: cleanUrl(body.website, MAX.website),
      portfolio_url: cleanUrl(body.portfolio_url, MAX.portfolio_url),
      languages: cleanList(body.languages, MAX.listItem),
      education: cleanList(body.education, MAX.listItem),
      experience: cleanList(body.experience, MAX.listItem),
      skills: cleanList(body.skills, 60).map((s) => s.toLocaleLowerCase('tr')),
      custom_sections: cleanSections(body.custom_sections),
      accent,
      avatar_url: cleanUrl(body.avatar_url, MAX.avatar_url),
      profile_public: body.profile_public !== false,
    },
  };
}
