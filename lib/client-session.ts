'use client';

import type { AccentKey, CustomSection } from './profile';

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: 'client' | 'freelancer';
  skills: string[];
  rating?: number | string;
  created_at?: string;
  headline?: string;
  bio?: string;
  location?: string;
  hourly_rate?: number | null;
  experience_years?: number;
  availability?: string;
  website?: string;
  portfolio_url?: string;
  languages?: string[];
  education?: string[];
  experience?: string[];
  custom_sections?: CustomSection[];
  accent?: AccentKey;
  avatar_url?: string;
  profile_public?: boolean;
};

/** Kimlik cookie üzerinden taşınır; header gerekmez. */
export function authHeaders(): Record<string, string> {
  return {};
}
