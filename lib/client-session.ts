'use client';

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: 'client' | 'freelancer';
  skills: string[];
};

/** Kimlik cookie üzerinden taşınır; header gerekmez. */
export function authHeaders(): Record<string, string> {
  return {};
}
