const { Pool } = require('pg');
(async () => {
  const p = new Pool({ connectionString: process.env.DATABASE_URL || 'postgres://postgres:JysOiOA5TKdCPXDajuji8euTnmatCLb5U6x4WjPtsNSC8SOHfa1m7Ax4oY59QVV6@173.249.63.130:5455/project8' });
  const jobs = [
    ['E-ticaret sitesi (Next.js + Stripe)', 'Moda butigi icin sepet, odeme (Stripe), kargo entegrasyonu ve admin siparis paneli. 3-4 haftada teslim, Figma hazir.', 28000, ['react','nextjs','stripe','tailwind']],
    ['Kurumsal web sitesi + blog (TR/EN)', 'Danismanlik firmasi icin cok dilli kurumsal site, blog/CMS, SEO ve iletisim formu. 2 haftada teslim.', 14000, ['react','nextjs','seo']],
    ['Mobil uyumlu portfoy sitesi', 'Fotografci icin galeri, lightbox, randevu formu ve Instagram beslemesi. 10 gunde teslim.', 8000, ['react','tailwind','seo']],
    ['SaaS dashboard + grafikler', 'Abonelik metrikleri, grafikler, rol bazli yetki ve CSV disa aktarim. 3 haftada teslim.', 22000, ['react','typescript','postgresql']],
    ['Restoran rezervasyon uygulamasi', 'Masa plani, online rezervasyon, SMS onayi ve yogunluk takvimi. 3 haftada teslim.', 18000, ['node','postgresql','react']],
    ['CRM mini paneli (Ant Design)', 'Musteri listesi, filtreli tablo, teklif takibi ve yetkilendirme. Mevcut API hazir.', 16000, ['react','node','postgresql']],
    ['Blog + headless CMS kurulumu', 'Editor paneli, taslak/onizleme, resim optimizasyonu ve RSS. 2 haftada teslim.', 11000, ['nextjs','seo','tailwind']],
    ['Canli destek widget + panel', 'WebSocket tabanli canli destek kutusu, operator paneli ve hazir cevaplar. 3 haftada teslim.', 20000, ['node','react','websocket']],
    ['Veri gorsellestirme raporu', 'Satis verisi icin interaktif grafikler, filtreler ve PDF rapor ciktisi. 2 haftada teslim.', 13000, ['react','typescript','recharts']],
    ['Ilan platformu MVP', 'Kategori, arama/filtre, favoriler ve mesajlasma v1. 4-5 haftada teslim.', 35000, ['nextjs','postgresql','node']],
    ['Logo + kurumsal kimlik paketi', 'Logo, renk/tipografi kiti, kartvizit ve sosyal medya sablonlari. 1 haftada teslim.', 9000, ['figma','branding']],
    ['SEO teknik denetimi + hiz optimizasyonu', 'Core Web Vitals, meta/OG, sitemap ve 90+ PageSpeed hedefi. Raporlu teslim.', 7000, ['seo','nextjs']],
  ];
  for (const [t, d, b, s] of jobs) {
    const ex = await p.query('SELECT id FROM jobs WHERE title = $1', [t]);
    if (ex.rowCount === 0) {
      await p.query('INSERT INTO jobs (client_id,title,description,budget,skills,status) VALUES (1,$1,$2,$3,$4,$5)', [t, d, b, s, 'open']);
      console.log('inserted', t);
    } else {
      console.log('exists', t);
    }
  }
  const c = await p.query('SELECT COUNT(*) FROM jobs');
  console.log('total jobs', c.rows[0].count);
  await p.end();
})();
