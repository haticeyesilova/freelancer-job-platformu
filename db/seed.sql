INSERT INTO users (name, email, role, skills) VALUES
 ('Acme Ltd', 'client@acme.test', 'client', '{}'),
 ('Elif Demir', 'elif@test.com', 'freelancer', ARRAY['react','nextjs','tailwind']),
 ('Mert Kaya', 'mert@test.com', 'freelancer', ARRAY['node','postgresql','react'])
ON CONFLICT (email) DO NOTHING;

INSERT INTO jobs (client_id, title, description, budget, skills) VALUES
 (1, 'Landing page (Next.js + Tailwind)', 'Tek sayfalık tanıtım sitesi, 2 haftada teslim.', 5000, ARRAY['react','nextjs','tailwind']),
 (1, 'REST API + Postgres', 'CRUD + auth + filtreleme endpointleri.', 12000, ARRAY['node','postgresql']),
 (1, 'Admin paneli (Ant Design)', 'Table + Steps + Dashboard ekranları.', 15000, ARRAY['react','nextjs','postgresql']),
 (1, 'E-ticaret sitesi (Next.js + Stripe)', 'Moda butiği için sepet, ödeme (Stripe), kargo entegrasyonu ve admin sipariş paneli. 3-4 haftada teslim, Figma hazır.', 28000, ARRAY['react','nextjs','stripe','tailwind']),
 (1, 'Kurumsal web sitesi + blog (TR/EN)', 'Danışmanlık firması için çok dilli kurumsal site, blog/CMS, SEO ve iletişim formu. 2 haftada teslim.', 14000, ARRAY['react','nextjs','seo']),
 (1, 'Mobil uyumlu portföy sitesi', 'Fotoğrafçı için galeri, lightbox, randevu formu ve Instagram beslemesi. 10 günde teslim.', 8000, ARRAY['react','tailwind','seo']),
 (1, 'SaaS dashboard + grafikler', 'Abonelik metrikleri, grafikler, rol bazlı yetki ve CSV dışa aktarım. 3 haftada teslim.', 22000, ARRAY['react','typescript','postgresql']),
 (1, 'Restoran rezervasyon uygulaması', 'Masa planı, online rezervasyon, SMS onayı ve yoğunluk takvimi. 3 haftada teslim.', 18000, ARRAY['node','postgresql','react']),
 (1, 'CRM mini paneli (Ant Design)', 'Müşteri listesi, filtreli tablo, teklif takibi ve yetkilendirme. Mevcut API hazır.', 16000, ARRAY['react','node','postgresql']),
 (1, 'Blog + headless CMS kurulumu', 'Editör paneli, taslak/önizleme, resim optimizasyonu ve RSS. 2 haftada teslim.', 11000, ARRAY['nextjs','seo','tailwind']),
 (1, 'Canlı destek widget + panel', 'WebSocket tabanlı canlı destek kutusu, operatör paneli ve hazır cevaplar. 3 haftada teslim.', 20000, ARRAY['node','react','websocket']),
 (1, 'Veri görselleştirme raporu', 'Satış verisi için interaktif grafikler, filtreler ve PDF rapor çıktısı. 2 haftada teslim.', 13000, ARRAY['react','typescript','recharts']),
 (1, 'İlan platformu MVP', 'Kategori, arama/filtre, favoriler ve mesajlaşma v1. 4-5 haftada teslim.', 35000, ARRAY['nextjs','postgresql','node']),
 (1, 'Logo + kurumsal kimlik paketi', 'Logo, renk/tipografi kiti, kartvizit ve sosyal medya şablonları. 1 haftada teslim.', 9000, ARRAY['figma','branding']),
 (1, 'SEO teknik denetimi + hız optimizasyonu', 'Core Web Vitals, meta/OG, sitemap ve 90+ PageSpeed hedefi. Raporlu teslim.', 7000, ARRAY['seo','nextjs']);

INSERT INTO proposals (job_id, freelancer_id, price, cover_letter) VALUES
 (1, 2, 4500, 'Benzer 3 landing page yaptım, Figma çıktısından 7 günde piksel piksel teslim ederim...'),
 (1, 3, 4800, 'Next.js App Router ve Tailwind konusunda 2 yıl deneyimim var, SEO dahil teslim ederim...')
ON CONFLICT (job_id, freelancer_id) DO NOTHING;
