export function validateJob(input: { title?: unknown; description?: unknown; budget?: unknown; skills?: unknown }) {
  if (!input.title || String(input.title).trim().length < 5) return 'Başlık en az 5 karakter olmalı.';
  if (!input.description || String(input.description).trim().length < 10) return 'Açıklama en az 10 karakter olmalı.';
  if (!input.budget || Number(input.budget) <= 0) return 'Bütçe 0’dan büyük olmalı.';
  if (input.skills !== undefined && !Array.isArray(input.skills)) return 'skills dizi olmalı.';
  return null;
}

export function validateProposal(input: { price?: unknown; cover_letter?: unknown }) {
  if (!input.price || Number(input.price) <= 0) return 'Fiyat 0’dan büyük olmalı.';
  if (!input.cover_letter || String(input.cover_letter).trim().length < 50) return 'Ön yazı en az 50 karakter olmalı.';
  return null;
}
