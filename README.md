# Proje 08 — Mini Job / Freelancer Platformu

Stack: Next.js (App Router) + REST API + PostgreSQL + Ant Design + Tailwind

## Kurulum

```bash
npm install
cp .env.example .env   # DATABASE_URL doldur
npm run db:init        # şema + migrasyon + 50 örnek ilan
npm run dev            # http://localhost:3008
```

`npm run db:init` idempotenttir: tekrar çalıştırmak veriyi çoğaltmaz.
Ayrı ayrı çalıştırmak için: `npm run db:migrate` ve `npm run db:seed`.

Docker/Coolify dağıtımında `scripts/docker-entrypoint.sh` konteyner başlangıcında
otomatik olarak migrasyon + seed çalıştırır (veritabanı boşsa 50 ilan yüklenir).

## İlanlar sayfası

- **50 ilan** gerçek kayıt olarak `db/jobs.seed.json` üzerinden yüklenir
  (10 işveren, 6 freelancer, ~168 teklif).
- Filtreleme **tamamen sunucu tarafında**: `GET /api/jobs` parametreleri
  `search`, `skills`, `minBudget`, `maxBudget`, `schedule`, `employment`,
  `workStyle`, `location`, `experience`, `status`, `sort`, `page`, `limit`.
- Filtre panelindeki tüm seçenekler API'den dönen `facets` alanından gelir,
  böylece listeler veriyle asla uyuşmaz.
- Sayfalama sunucu tarafında; arama 350 ms debounce ile tetiklenir.

## Demo auth (e-posta + şifre)

- `POST /api/auth/register` (name, email, password≥6, role=client|freelancer)
- `POST /api/auth/login`, `POST /api/auth/logout` — httpOnly cookie `fh_session`
- `GET /api/me` — o anki kullanıcı
- Seed sonrası mevcut demo hesapların şifresi: `123456` (`npm run db:passwords`)
- Örn: `contact@novadigital.test` (işveren), `elif@test.com` (freelancer)

## Kontrol listesi

- AntdRegistry + ConfigProvider(locale=trTR), stil kayması yok
- GET /api/jobs filtreleri + sayfalama, GIN index, `&&` (skills overlap)
- Çift teklif → 409 (UNIQUE yakalama)
- accept transaction: accepted + assigned + diğerleri rejected
- Yetki: 403 kontrolleri, durum makinesi (open→assigned→closed)
- Steps wizard (fiyat>0, ön yazı≥50), Table + Tag + Badge
- Dashboard istatistikleri, bonus: escrow rozeti + profil puanı
- Idempotent migrasyon + seed (konteyner başlangıcında otomatik)

## Kullanici profilleri

- Her kayit olan/giris yapan kullanicinin kendi profili vardir: `/profile`
- Duzenlenebilir alanlar: ad, baslik, on yazi, yetkinlikler, sehir, musaitlik,
  deneyim yili, saatlik ucret, web/portfolyo, avatar, diller, egitim, deneyim,
  serbest ozel bolumler, profil rengi ve herkese acik/gizli gorunurluk.
- Herkese acik profil: `/profile/[id]` (`GET /api/profile/[id]`)
- Giris yapan kullanici yalnizca kendi profilini duzenler: `PATCH /api/me`
- Test kullanicilarina ornek profiller: `npm run db:profiles`
