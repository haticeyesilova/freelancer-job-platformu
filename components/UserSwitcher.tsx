'use client';
export function demoHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  return { 'x-user-id': localStorage.getItem('demo-user-id') ?? '2' };
}

export function DemoUserSwitcher() {
  if (typeof window !== 'undefined') {
    // no-op, rendered client-side
  }
  return null;
}
