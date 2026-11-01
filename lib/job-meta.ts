// İlan başlığı + yeteneklerden otomatik meslek (profesyonel rol) türetir.
// DB'ye dokunmadan tüm kartlarda / detayda tutarlı görünür.

export type Profession = { label: string; icon: string; gradient: string };

// Keşfet menüsü / ana sayfa kategori kutuları için ortak kategori tanımları.
// `slug` URL'de (?category=...) kullanılır; `skills` + `titleKeys` ilan eşleştirmesini yapar.
export type JobCategory = {
  slug: string;
  label: string;
  icon: string;
  gradient: string;
  skills: string[];
  titleKeys: string[];
};

export const CATEGORIES: JobCategory[] = [
  {
    slug: 'programming-tech', label: 'Programming & Tech', icon: 'code',
    gradient: 'from-[#1DBF73] to-[#0e3b22]',
    skills: ['nextjs', 'react', 'typescript', 'tailwind', 'node', 'rest', 'api', 'postgresql', 'antd',
      'websocket', 'microservices', 'reactnative', 'mobile', 'flutter', 'dart', 'docker', 'kubernetes',
      'devops', 'testing', 'playwright', 'ci', 'security', 'mqtt', 'git', 'wordpress', 'sanity'],
    titleKeys: ['site', 'uygulama', 'api', 'panel', 'dashboard', 'platform', 'yazılım', 'web',
      'developer', 'geliştirici', 'backend', 'frontend', 'mikroservis'],
  },
  {
    slug: 'graphics-design', label: 'Graphics & Design', icon: 'palette',
    gradient: 'from-[#e8a0bf] to-[#b0527a]',
    skills: ['figma', 'branding', 'illustration', 'threejs', 'webgl', 'storybook', 'design'],
    titleKeys: ['logo', 'tasarım', 'kimlik', 'şablon', 'görsel', '3b'],
  },
  {
    slug: 'digital-marketing', label: 'Digital Marketing', icon: 'megaphone',
    gradient: 'from-[#f59e0b] to-[#92400e]',
    skills: ['seo', 'analytics', 'email', 'performance', 'advertising'],
    titleKeys: ['seo', 'pazarlama', 'reklam', 'sosyal medya', 'anahtar kelime', 'kampanya'],
  },
  {
    slug: 'writing-translation', label: 'Writing & Translation', icon: 'languages',
    gradient: 'from-[#0ea5e9] to-[#1e3a8a]',
    skills: ['content', 'documentation', 'i18n', 'copywriting', 'translation'],
    titleKeys: ['içerik', 'blog', 'dokümantasyon', 'çeviri', 'metin', 'makale'],
  },
  {
    slug: 'video-animation', label: 'Video & Animation', icon: 'clapperboard',
    gradient: 'from-[#ef4444] to-[#7f1d1d]',
    skills: ['ffmpeg', 'video', 'streaming', 'animation'],
    titleKeys: ['video', 'streaming', 'animasyon', 'film', 'klip'],
  },
  {
    slug: 'ai-services', label: 'AI Services', icon: 'bot',
    gradient: 'from-[#8b5cf6] to-[#4c1d95]',
    skills: ['ai', 'python', 'etl', 'airflow', 'ml', 'chatbot', 'd3', 'recharts'],
    titleKeys: ['ai', 'yapay zeka', 'chatbot', 'veri', 'etl', 'otomasyon'],
  },
  {
    slug: 'music-audio', label: 'Music & Audio', icon: 'music',
    gradient: 'from-[#a855f7] to-[#4c1d95]',
    skills: ['audio', 'music', 'sound', 'vocal', 'ffmpeg'],
    titleKeys: ['müzik', 'ses', 'podcast', 'vokal', 'audio', 'mix'],
  },
  {
    slug: 'business', label: 'Business', icon: 'briefcase',
    gradient: 'from-[#334155] to-[#0f172a]',
    skills: ['crm', 'ecommerce', 'erp', 'payments', 'stripe', 'inventory', 'business'],
    titleKeys: ['crm', 'e-ticaret', 'abonelik', 'stok', 'depo', 'fiyatlandırma', 'yönetim',
      'etkinlik', 'anket', 'satış'],
  },
  {
    slug: 'consulting', label: 'Consulting', icon: 'messages',
    gradient: 'from-[#10b981] to-[#065f46]',
    skills: ['consulting', 'strategy', 'audit', 'research'],
    titleKeys: ['danışmanlık', 'denetim', 'strateji', 'araştırma', 'analiz'],
  },
];

export function getCategory(slugOrLabel = ''): JobCategory | undefined {
  const key = slugOrLabel.toLocaleLowerCase('tr').trim();
  return CATEGORIES.find(
    (c) => c.slug === key || c.label.toLocaleLowerCase('tr') === key
  );
}

const RULES: { label: string; icon: string; gradient: string; keys: string[] }[] = [
  { label: 'Frontend Developer', icon: 'code', gradient: 'from-[#1DBF73] to-[#0e3b22]', keys: ['nextjs', 'react', 'tailwind', 'frontend', 'figma', 'storybook', 'css'] },
  { label: 'Backend Developer', icon: 'server', gradient: 'from-[#5b5bd6] to-[#23235e]', keys: ['node', 'postgresql', 'rest', 'api', 'microservices', 'rabbitmq', 'mqtt', 'websocket'] },
  { label: 'Mobil Geliştirici', icon: 'smartphone', gradient: 'from-[#0ea5e9] to-[#1e3a8a]', keys: ['mobile', 'flutter', 'dart', 'reactnative', 'ios', 'android'] },
  { label: 'UI/UX & Grafik Tasarımcı', icon: 'palette', gradient: 'from-[#e8a0bf] to-[#b0527a]', keys: ['figma', 'branding', 'illustration', 'design', 'threejs', 'webgl'] },
  { label: 'SEO & İçerik Uzmanı', icon: 'search', gradient: 'from-[#f59e0b] to-[#92400e]', keys: ['seo', 'content', 'wordpress', 'analytics', 'performance'] },
  { label: 'AI / Veri Uzmanı', icon: 'bot', gradient: 'from-[#8b5cf6] to-[#4c1d95]', keys: ['ai', 'python', 'etl', 'airflow', 'd3', 'recharts'] },
  { label: 'DevOps Uzmanı', icon: 'cloud', gradient: 'from-[#334155] to-[#0f172a]', keys: ['docker', 'kubernetes', 'devops', 'ci', 'testing', 'playwright'] },
  { label: 'Ödeme Sistemleri Uzmanı', icon: 'card', gradient: 'from-[#10b981] to-[#065f46]', keys: ['stripe', 'security', 'payment'] },
];

const TITLE_RULES: { label: string; icon: string; gradient: string; keys: string[] }[] = [
  { label: 'Grafik Tasarımcı', icon: 'palette', gradient: 'from-[#e8a0bf] to-[#b0527a]', keys: ['logo', 'kurumsal kimlik', 'sosyal medya şablon', '3b'] },
  { label: 'SEO Uzmanı', icon: 'search', gradient: 'from-[#f59e0b] to-[#92400e]', keys: ['seo', 'içerik', 'wordpress', 'blog'] },
  { label: 'Mobil Geliştirici', icon: 'smartphone', gradient: 'from-[#0ea5e9] to-[#1e3a8a]', keys: ['mobil', 'flutter', 'cüzdan'] },
  { label: 'Video & Medya Uzmanı', icon: 'video', gradient: 'from-[#ef4444] to-[#7f1d1d]', keys: ['video', 'streaming', 'podcast'] },
];

export function getProfession(title = '', skills: string[] = []): Profession {
  const t = title.toLocaleLowerCase('tr');
  for (const r of TITLE_RULES) {
    if (r.keys.some((k) => t.includes(k))) return { label: r.label, icon: r.icon, gradient: r.gradient };
  }
  const sk = skills.map((s) => s.toLowerCase());
  let best: (typeof RULES)[number] | null = null;
  let bestScore = 0;
  for (const r of RULES) {
    const score = r.keys.filter((k) => sk.includes(k)).length;
    if (score > bestScore) { bestScore = score; best = r; }
  }
  // Frontend + Backend birlikte geçiyorsa Full-Stack say
  const hasFE = sk.some((s) => ['nextjs', 'react', 'tailwind'].includes(s));
  const hasBE = sk.some((s) => ['node', 'postgresql'].includes(s));
  if (hasFE && hasBE) return { label: 'Full-Stack Developer', icon: 'layers', gradient: 'from-[#0e3b22] to-[#1DBF73]' };
  if (best) return { label: best.label, icon: best.icon, gradient: best.gradient };
  return { label: 'Freelance Uzman', icon: 'briefcase', gradient: 'from-[#0e3b22] to-[#1DBF73]' };
}

// Açıklama metnini madde listesine çevirir (iş tanımı / sorumluluklar için)
export function toBullets(description = ''): string[] {
  return description
    .split(/(?<=[.])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3)
    .slice(0, 5);
}

// Yeteneğe kısa tek satırlık açıklama
const SKILL_INFO: Record<string, string> = {
  nextjs: 'React tabanlı modern web framework',
  react: 'Arayüz geliştirme kütüphanesi',
  typescript: 'Tipli JavaScript',
  tailwind: 'Hızlı CSS framework',
  node: 'Sunucu tarafı JavaScript',
  postgresql: 'İlişkisel veritabanı',
  stripe: 'Online ödeme altyapısı',
  seo: 'Arama motoru optimizasyonu',
  figma: 'Arayüz & tasarım aracı',
  docker: 'Konteyner ile dağıtım',
  python: 'Veri & AI dili',
  flutter: 'Mobil uygulama framework',
  wordpress: 'İçerik yönetim sistemi',
  api: 'Servis entegrasyonu',
  ai: 'Yapay zekâ uygulamaları',
};

export function skillInfo(skill: string): string {
  return SKILL_INFO[skill.toLowerCase()] ?? 'Bu projede aranan yetenek';
}
