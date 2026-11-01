import fs from 'node:fs';
import { Pool } from 'pg';

// .env'den DATABASE_URL yükle
if (!process.env.DATABASE_URL) {
  try {
    const env = fs.readFileSync(new URL('../.env', import.meta.url), 'utf8');
    const line = env.split('\n').find((l) => l.startsWith('DATABASE_URL='));
    if (line) process.env.DATABASE_URL = line.slice('DATABASE_URL='.length).trim();
  } catch { /* .env yok */ }
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL tanımlı değil.');
  process.exit(1);
}
const pool = new Pool({ connectionString: url });

/**
 * Demo/test kullanıcılarına uygulanan örnek profiller.
 * Her kayıt: [id, { profil alanları }]
 */
const PROFILES = [
  [1, {
    headline: 'Dijital ürün stüdyosu',
    bio: 'Acme Ltd olarak kurumsal web, e-ticaret ve ürün geliştirme projeleri yürütüyoruz. Uzun soluklu iş birliklerine ve net brief’lerle çalışan freelancer’lara açığız.',
    location: 'İstanbul', hourly_rate: null, experience_years: 12,
    availability: 'Yeni projelere açık', website: 'https://acme.test', portfolio_url: '',
    languages: ['Türkçe (ana dil)', 'İngilizce (akıcı)'],
    education: ['Boğaziçi Üniversitesi · İşletme'],
    experience: ['2018–günümüz · Acme Ltd · Ürün & dijital dönüşüm', '2014–2018 · Kurumsal ajans · Proje yönetimi'],
    skills: [], accent: 'slate', avatar_url: '',
    custom_sections: [{ title: 'Çalışma şeklimiz', content: 'Haftalık demo, net kapsam ve Figma üzerinden onay. Ödemeler teslim kilometre taşlarına bağlıdır.' }],
  }],
  [5, {
    headline: 'Marka ve büyüme ajansı',
    bio: 'Nova Digital, markaların dijitalde büyümesi için strateji, içerik ve performans pazarlaması sunar. Tasarım ve içerik üreticileriyle çalışmayı seviyoruz.',
    location: 'İstanbul', experience_years: 8, availability: 'Yeni projelere açık',
    website: 'https://novadigital.test', languages: ['Türkçe (ana dil)', 'İngilizce (orta)'],
    education: [], experience: [], skills: [], accent: 'rose',
    custom_sections: [],
  }],
  [6, {
    headline: 'Veri ve yazılım danışmanlığı',
    bio: 'VeriSoft, veri platformları ve kurumsal yazılım projelerinde danışmanlık yapar. Backend, veri mühendisliği ve DevOps uzmanlarıyla proje bazlı çalışır.',
    location: 'Ankara', experience_years: 10, availability: 'Yarı zamanlı müsait',
    website: 'https://verisoft.test', languages: ['Türkçe (ana dil)', 'İngilizce (akıcı)'],
    education: [], experience: [], skills: [], accent: 'indigo',
    custom_sections: [],
  }],
  [7, {
    headline: 'Teknoloji ve inovasyon ekibi',
    bio: 'Anadolu Teknoloji, üretim ve lojistik firmaları için dijital dönüşüm projeleri geliştirir. Uzaktan çalışan geliştiricilerle uzun vadeli iş birlikleri kuruyoruz.',
    location: 'Kocaeli', experience_years: 15, availability: 'Yeni projelere açık',
    website: 'https://anadoluteknoloji.test', languages: ['Türkçe (ana dil)'],
    education: [], experience: [], skills: [], accent: 'sky', custom_sections: [],
  }],
  [8, {
    headline: 'Yaratıcı stüdyo',
    bio: 'BlueWave Studio; video, animasyon ve sosyal medya içerikleri üreten bağımsız bir stüdyodur. Prodüksiyon ve kurgu alanında freelancer’larla çalışır.',
    location: 'İzmir', experience_years: 6, availability: 'Meşgul',
    website: 'https://bluewavestudio.test', languages: ['Türkçe (ana dil)', 'İngilizce (orta)'],
    education: [], experience: [], skills: [], accent: 'amber', custom_sections: [],
  }],
  [9, {
    headline: 'E-ticaret operasyon merkezi',
    bio: 'E-Ticaret Group, çok kanallı satış yapan markaların operasyonunu yönetir. Sepet, ödeme ve entegrasyon projelerinde deneyimli geliştiriciler arıyoruz.',
    location: 'İstanbul', experience_years: 9, availability: 'Yeni projelere açık',
    website: 'https://eticaretgroup.test', languages: ['Türkçe (ana dil)'],
    education: [], experience: [], skills: [], accent: 'emerald', custom_sections: [],
  }],
  [10, {
    headline: 'Bulut altyapı ekibi',
    bio: 'Bulut Teknoloji, ölçeklenebilir bulut altyapıları ve güvenli dağıtım hatları kurar. Kubernetes ve DevOps projelerinde uzmanlarla çalışır.',
    location: 'Ankara', experience_years: 11, availability: 'Yarı zamanlı müsait',
    website: 'https://bulutteknoloji.test', languages: ['Türkçe (ana dil)', 'İngilizce (akıcı)'],
    education: [], experience: [], skills: [], accent: 'slate', custom_sections: [],
  }],
  [11, {
    headline: 'Reklam ve marka ajansı',
    bio: 'Kırmızı Ajans; marka kimliği, kampanya ve içerik projeleri üretir. Tasarımcı ve metin yazarlarıyla proje bazlı çalışmayı tercih ediyoruz.',
    location: 'İstanbul', experience_years: 7, availability: 'Yeni projelere açık',
    website: 'https://kirmiziajans.test', languages: ['Türkçe (ana dil)', 'İngilizce (orta)'],
    education: [], experience: [], skills: [], accent: 'rose', custom_sections: [],
  }],
  [12, {
    headline: 'Fintek ürün ekibi',
    bio: 'Finans Labs, ödeme ve finansal analitik ürünleri geliştirir. Güvenlik, ödeme entegrasyonu ve veri görselleştirme projelerinde uzmanlarla çalışır.',
    location: 'İstanbul', experience_years: 5, availability: 'Yeni projelere açık',
    website: 'https://finanslabs.test', languages: ['Türkçe (ana dil)', 'İngilizce (akıcı)'],
    education: [], experience: [], skills: [], accent: 'indigo', custom_sections: [],
  }],
  [13, {
    headline: 'Sağlık bilişimi',
    bio: 'Sağlık Bilişim, hastaneler için randevu ve hasta yönetimi yazılımları geliştirir. Mobil ve web geliştiricilerle uzun vadeli ekipler kuruyoruz.',
    location: 'Eskişehir', experience_years: 13, availability: 'Yarı zamanlı müsait',
    website: 'https://saglikbilisim.test', languages: ['Türkçe (ana dil)'],
    education: [], experience: [], skills: [], accent: 'sky', custom_sections: [],
  }],
  [2, {
    headline: 'Frontend Developer · React & Next.js',
    bio: 'Merhaba! 5 yıldır React ve Next.js ile ölçeklenebilir arayüzler geliştiriyorum. E-ticaret ve SaaS ürünlerinde tasarımdan yayına kadar uçtan uca çalışırım. Performans ve erişilebilirlik benim için olmazsa olmaz.',
    location: 'İstanbul', hourly_rate: 750, experience_years: 5,
    availability: 'Müsait', website: 'https://elifdemir.test', portfolio_url: 'https://github.com/elifdemir',
    languages: ['Türkçe (ana dil)', 'İngilizce (akıcı)', 'Almanca (orta)'],
    education: ['Yıldız Teknik Üniversitesi · Bilgisayar Mühendisliği'],
    experience: [
      '2022–günümüz · Freelance · Frontend Developer',
      '2020–2022 · Trendyol · Frontend Developer',
      '2019–2020 · Dijital ajans · Junior Frontend Developer',
    ],
    skills: ['react', 'nextjs', 'typescript', 'tailwind', 'antd', 'figma'],
    accent: 'emerald',
    custom_sections: [
      { title: 'Sertifikalar', content: 'Meta Front-End Developer · Google UX Design · AWS Cloud Practitioner' },
      { title: 'Çalışma şeklim', content: 'Haftalık demo, GitHub üzerinden şeffaf ilerleme ve düzenli kod incelemesi. Teslim sonrası 2 hafta ücretsiz hata düzeltme.' },
    ],
  }],
  [3, {
    headline: 'Backend Developer · Node.js & PostgreSQL',
    bio: 'Yüksek trafikli API’ler ve veri odaklı sistemler geliştiriyorum. Node.js, PostgreSQL ve Docker ile ölçeklenebilir mimariler kurarım; performans ve test kültürüne önem veririm.',
    location: 'Ankara', hourly_rate: 900, experience_years: 7,
    availability: 'Yarı zamanlı müsait', website: '', portfolio_url: 'https://github.com/mertkaya',
    languages: ['Türkçe (ana dil)', 'İngilizce (akıcı)'],
    education: ['ODTÜ · Bilgisayar Mühendisliği'],
    experience: [
      '2021–günümüz · Freelance · Backend Developer',
      '2018–2021 · Getir · Backend Developer',
    ],
    skills: ['node', 'postgresql', 'docker', 'typescript', 'rest', 'api', 'redis'],
    accent: 'indigo',
    custom_sections: [{ title: 'Uzmanlık', content: 'Mikroservis mimarisi, veritabanı optimizasyonu, ödeme entegrasyonları ve CI/CD.' }],
  }],
  [16, {
    headline: 'UI/UX & Marka Tasarımcısı',
    bio: 'Markaların hikâyesini görsel bir dile dönüştürüyorum. Logo, kurumsal kimlik ve arayüz tasarımında 4 yıllık deneyimim var. Figma’da uçtan uca prototip ve tasarım sistemi kurarım.',
    location: 'İzmir', hourly_rate: 650, experience_years: 4,
    availability: 'Müsait', website: 'https://zeyneparslan.test', portfolio_url: 'https://dribbble.com/zeynep',
    languages: ['Türkçe (ana dil)', 'İngilizce (orta)'],
    education: ['Mimar Sinan Güzel Sanatlar Üniversitesi · Grafik Tasarım'],
    experience: ['2022–günümüz · Freelance · UI/UX & Marka Tasarımcısı', '2020–2022 · Studio Nova · Grafik Tasarımcı'],
    skills: ['figma', 'branding', 'ui-ux', 'logo-design', 'illustration'],
    accent: 'rose',
    custom_sections: [{ title: 'Hizmetler', content: 'Logo & kurumsal kimlik, landing page tasarımı, mobil uygulama arayüzü, tasarım sistemi kurulumu.' }],
  }],
  [17, {
    headline: 'DevOps & Bulut Uzmanı',
    bio: 'Docker, Kubernetes ve AWS üzerinde güvenli ve otomatik dağıtım hatları kuruyorum. Maliyet optimizasyonu ve gözlemlenebilirlik projelerinde deneyimliyim.',
    location: 'İstanbul', hourly_rate: 1000, experience_years: 6,
    availability: 'Meşgul', website: '', portfolio_url: 'https://github.com/buraksen',
    languages: ['Türkçe (ana dil)', 'İngilizce (akıcı)'],
    education: ['İstanbul Teknik Üniversitesi · Elektronik Mühendisliği'],
    experience: ['2021–günümüz · Freelance · DevOps Danışmanı', '2018–2021 · Bulut sağlayıcı · SRE'],
    skills: ['docker', 'kubernetes', 'devops', 'aws', 'ci', 'python', 'linux'],
    accent: 'slate',
    custom_sections: [{ title: 'Sertifikalar', content: 'CKA · AWS Solutions Architect Associate · Terraform Associate' }],
  }],
  [18, {
    headline: 'Veri Görselleştirme & Frontend',
    bio: 'Karmaşık veriyi anlaşılır panolara dönüştürüyorum. React, TypeScript ve D3/Recharts ile etkileşimli raporlar geliştiriyorum. Analitik ürünlerde çalışmayı seviyorum.',
    location: 'Eskişehir', hourly_rate: 700, experience_years: 3,
    availability: 'Müsait', website: '', portfolio_url: 'https://github.com/selinyildiz',
    languages: ['Türkçe (ana dil)', 'İngilizce (akıcı)'],
    education: ['Anadolu Üniversitesi · Yönetim Bilişim Sistemleri'],
    experience: ['2023–günümüz · Freelance · Frontend & Veri Görselleştirme', '2022–2023 · VeriSoft · Frontend Developer'],
    skills: ['typescript', 'react', 'recharts', 'd3', 'antd', 'sql'],
    accent: 'amber',
    custom_sections: [{ title: 'Projeler', content: 'Satış analitiği panosu, finansal KPI raporu, lojistik takip haritası.' }],
  }],
  [19, {
    headline: 'Mobil Geliştirici · Flutter & React Native',
    bio: 'iOS ve Android için performanslı mobil uygulamalar geliştiriyorum. Flutter ve React Native projelerinde yayın sürecine kadar eşlik ediyorum.',
    location: 'Antalya', hourly_rate: 800, experience_years: 5,
    availability: 'Yakında müsait', website: '', portfolio_url: 'https://github.com/ozankilic',
    languages: ['Türkçe (ana dil)', 'İngilizce (orta)'],
    education: ['Akdeniz Üniversitesi · Bilgisayar Mühendisliği'],
    experience: ['2021–günümüz · Freelance · Mobil Geliştirici', '2019–2021 · Mobil ajans · Flutter Developer'],
    skills: ['flutter', 'dart', 'react-native', 'mobile', 'firebase'],
    accent: 'sky',
    custom_sections: [{ title: 'Yayınlanan uygulamalar', content: 'Cüzdan, randevu ve sadakat uygulamaları; App Store ve Google Play’de yayında.' }],
  }],
  [36, {
    headline: 'Freelance Uzman',
    bio: 'Merhaba! Freelance projelerde çalışıyorum. Profilimi düzenleyerek deneyimlerimi ve yetkinliklerimi paylaşabilirim.',
    location: 'İstanbul', hourly_rate: null, experience_years: 0,
    availability: 'Müsait', website: '', portfolio_url: '',
    languages: ['Türkçe (ana dil)'], education: [], experience: [], skills: [],
    accent: 'emerald', avatar_url: '', custom_sections: [],
  }],
  [37, {
    headline: 'Test Freelancer',
    bio: 'Bu hesap platform testleri için oluşturuldu. Profil düzenleme, teklif verme ve favori akışlarını denemek için kullanılır.',
    location: 'İstanbul', hourly_rate: 500, experience_years: 2,
    availability: 'Müsait', website: '', portfolio_url: '',
    languages: ['Türkçe (ana dil)', 'İngilizce (orta)'], education: [], experience: [],
    skills: ['react', 'javascript'], accent: 'indigo', custom_sections: [],
  }],
  [42, {
    headline: 'Frontend Developer',
    bio: 'Test hesabı · Frontend geliştirme ve arayüz tasarımıyla ilgileniyorum.',
    location: 'Ankara', hourly_rate: 550, experience_years: 1,
    availability: 'Müsait', website: '', portfolio_url: '',
    languages: ['Türkçe (ana dil)'], education: [], experience: [],
    skills: ['react', 'typescript', 'tailwindcss'], accent: 'sky', custom_sections: [],
  }],
];

const RATINGS = { 2: 4.9, 3: 4.8, 16: 4.9, 17: 4.7, 18: 4.8, 19: 4.6 };

let updated = 0;
for (const [id, p] of PROFILES) {
  const res = await pool.query(
    `UPDATE users SET
       headline = $2, bio = $3, location = $4, hourly_rate = $5,
       experience_years = $6, availability = $7, website = $8, portfolio_url = $9,
       languages = $10, education = $11, experience = $12, skills = $13,
       custom_sections = $14::jsonb, accent = $15, avatar_url = $16,
       profile_public = true, rating = COALESCE($17, rating)
     WHERE id = $1`,
    [
      id, p.headline, p.bio, p.location, p.hourly_rate ?? null,
      p.experience_years ?? 0, p.availability ?? 'Müsait',
      p.website ?? '', p.portfolio_url ?? '',
      p.languages ?? [], p.education ?? [], p.experience ?? [], p.skills ?? [],
      JSON.stringify(p.custom_sections ?? []), p.accent ?? 'emerald',
      p.avatar_url ?? '', RATINGS[id] ?? null,
    ]
  );
  updated += res.rowCount ?? 0;
}

console.log(`demo profilleri uygulandı: ${updated}`);
await pool.end();
