# Proje 08 — Mini Job / Freelancer Platformu

Stack: Next.js (App Router) + REST API + PostgreSQL + Ant Design

## Kurulum

```bash
createdb proje08_freelance
cp .env.example .env   # DATABASE_URL doldur
psql $DATABASE_URL -f db/schema.sql
psql $DATABASE_URL -f db/seed.sql
# veya: npm run db:init
npm install
npm run dev   # http://localhost:3008
```

## Demo auth

Header `x-user-id`: 1=client (Acme Ltd), 2=Elif freelancer, 3=Mert freelancer.
UI'da İşler sayfasındaki rol seçici `localStorage demo-user-id` yazar.

## Kontrol listesi

- AntdRegistry + ConfigProvider(locale=trTR), stil kayması yok
- GET /api/jobs filtreleri + sayfalama, @> + GIN index
- Çift teklif → 409 (UNIQUE yakalama)
- accept transaction: accepted + assigned + diğerleri rejected
- Yetki: 403 kontrolleri, durum makinesi (open→assigned→closed)
- Steps wizard (fiyat>0, ön yazı≥50), Table + Tag + Badge
- Dashboard istatistikleri, bonus: escrow rozeti + profil puanı
