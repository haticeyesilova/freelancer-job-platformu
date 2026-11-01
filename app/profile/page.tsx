'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  App, AutoComplete, Button, Divider, Form, Input, InputNumber, Select, Spin, Switch,
} from 'antd';
import { Plus, Save, Trash2, UserRound } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import ProfileView from '@/components/ProfileView';
import { ACCENTS, type AccentKey, type ProfileData } from '@/lib/profile';
import { POPULAR_SKILLS, TURKISH_CITIES } from '@/lib/turkey';

const AVAILABILITY = ['Müsait', 'Yarı zamanlı müsait', 'Meşgul', 'Yakında müsait'];
const LANGUAGE_SUGGESTIONS = ['Türkçe (ana dil)', 'İngilizce (akıcı)', 'İngilizce (orta)', 'Almanca', 'Fransızca', 'Arapça', 'İspanyolca'];

function defaultsFromUser(user: ProfileData): Record<string, unknown> {
  return {
    ...user,
    hourly_rate: user.hourly_rate ?? undefined,
    experience_years: user.experience_years ?? 0,
    availability: user.availability || 'Müsait',
    accent: user.accent || 'emerald',
    languages: user.languages ?? [],
    education: (user.education ?? []).map((x) => ({ value: x })),
    experience: (user.experience ?? []).map((x) => ({ value: x })),
    custom_sections: user.custom_sections ?? [],
  };
}

function listValues(rows: { value?: string }[] | undefined): string[] {
  return (rows ?? []).map((r) => String(r?.value ?? '').trim()).filter(Boolean);
}

export default function MyProfilePage() {
  const { user, loading, refresh, requireLogin } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const profile = user as ProfileData | null;

  useEffect(() => {
    if (profile) {
      form.setFieldsValue(defaultsFromUser(profile));
      setHydrated(true);
    }
  }, [profile, form]);

  const watched = Form.useWatch([], form) as Record<string, any> | undefined;

  const preview = useMemo<ProfileData | null>(() => {
    if (!profile) return null;
    const v = watched ?? {};
    return {
      ...profile,
      name: String(v.name ?? profile.name),
      headline: String(v.headline ?? profile.headline ?? ''),
      bio: String(v.bio ?? profile.bio ?? ''),
      location: String(v.location ?? profile.location ?? ''),
      hourly_rate: v.hourly_rate === undefined || v.hourly_rate === null || v.hourly_rate === ''
        ? null : Number(v.hourly_rate),
      experience_years: Number(v.experience_years ?? profile.experience_years ?? 0),
      availability: String(v.availability ?? profile.availability ?? 'Müsait'),
      website: String(v.website ?? profile.website ?? ''),
      portfolio_url: String(v.portfolio_url ?? profile.portfolio_url ?? ''),
      languages: Array.isArray(v.languages) ? v.languages : profile.languages ?? [],
      education: listValues(v.education),
      experience: listValues(v.experience),
      skills: Array.isArray(v.skills) ? v.skills : profile.skills ?? [],
      custom_sections: Array.isArray(v.custom_sections)
        ? v.custom_sections.filter((s: any) => s?.title || s?.content)
        : profile.custom_sections ?? [],
      accent: (v.accent ?? profile.accent ?? 'emerald') as AccentKey,
      avatar_url: String(v.avatar_url ?? profile.avatar_url ?? ''),
      profile_public: v.profile_public !== false,
    };
  }, [profile, watched]);

  if (loading) {
    return <div className="grid place-items-center py-20"><Spin size="large" /></div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <p className="text-4xl">🙋</p>
        <h1 className="mt-2 text-2xl font-black">Profilini oluşturmak için giriş yap</h1>
        <p className="mt-1 text-sm text-[#62646a]">
          Giriş yapan her kullanıcının kendi profili vardır. Ön yazı, yetkinlik, deneyim ve serbest bölümler ekleyebilirsin.
        </p>
        <Button type="primary" size="large" className="mt-5 !font-bold"
          style={{ background: '#1DBF73', borderColor: '#1DBF73' }}
          onClick={() => requireLogin('Profilini düzenlemek için giriş yapmalısın.')}>
          Giriş yap / Kayıt ol
        </Button>
      </div>
    );
  }

  const onFinish = async (values: Record<string, any>) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        education: listValues(values.education),
        experience: listValues(values.experience),
        languages: values.languages ?? [],
        skills: values.skills ?? [],
        custom_sections: (values.custom_sections ?? []).filter((s: any) => s?.title || s?.content),
      };
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        message.error(json.error ?? 'Profil kaydedilemedi.');
        return;
      }
      message.success('Profilin kaydedildi 🎉');
      await refresh();
    } catch {
      message.error('Sunucuya ulaşılamadı. Lütfen tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  };

  if (!hydrated) {
    return <div className="grid place-items-center py-20"><Spin size="large" /></div>;
  }

  const skillOptions = [...new Set([...(user.skills ?? []), ...POPULAR_SKILLS])].map((s) => ({ label: s, value: s }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight sm:text-3xl">
            <UserRound size={26} /> Profilim
          </h1>
          <p className="text-sm text-[#62646a]">
            Profilini kendi kurgula: ön yazı, yetkinlik, deneyim, eğitim ve özel bölümler ekle.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/profile/${user.id}`}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
            Herkese açık profili gör
          </Link>
          <Button type="primary" size="large" icon={<Save size={16} />} loading={saving}
            style={{ background: '#1DBF73', borderColor: '#1DBF73', fontWeight: 700 }}
            onClick={() => form.submit()}>
            Kaydet
          </Button>
        </div>
      </div>

      <Form form={form} layout="vertical" requiredMark={false} onFinish={onFinish}
        initialValues={defaultsFromUser(profile as ProfileData)}>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_440px]">
          <div className="space-y-5">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold">Kimlik</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Form.Item label="Ad Soyad" name="name" rules={[{ required: true, min: 2, message: 'En az 2 karakter' }]}>
                  <Input placeholder="Adın Soyadın" />
                </Form.Item>
                <Form.Item label="Başlık / Ünvan" name="headline">
                  <Input placeholder="Örn. Full-Stack Developer" maxLength={160} />
                </Form.Item>
                <Form.Item label="Şehir" name="location">
                  <AutoComplete options={TURKISH_CITIES.map((c) => ({ value: c }))} placeholder="İstanbul" filterOption />
                </Form.Item>
                <Form.Item label="Müsaitlik" name="availability">
                  <Select options={AVAILABILITY.map((a) => ({ value: a }))} />
                </Form.Item>
                <Form.Item label="Deneyim (yıl)" name="experience_years">
                  <InputNumber min={0} max={70} className="!w-full" />
                </Form.Item>
                <Form.Item label="Saatlik ücret (₺)" name="hourly_rate">
                  <InputNumber min={0} max={1000000} className="!w-full" placeholder="500" />
                </Form.Item>
                <Form.Item label="Web sitesi" name="website">
                  <Input placeholder="https://..." />
                </Form.Item>
                <Form.Item label="Portfolyo / GitHub" name="portfolio_url">
                  <Input placeholder="https://github.com/kullanici" />
                </Form.Item>
                <Form.Item label="Avatar görsel URL" name="avatar_url" className="sm:col-span-2">
                  <Input placeholder="https://... (boş bırakırsan baş harfin gösterilir)" />
                </Form.Item>
              </div>
              <Form.Item name="profile_public" valuePropName="checked" className="!mb-0">
                <Switch /> <span className="ml-2 text-sm font-semibold text-slate-600">Profilim herkese açık olsun</span>
              </Form.Item>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold">Ön yazı</h2>
              <p className="text-xs text-slate-500">Seni tanıtan kısa bir giriş. Müşteriler profilin açılınca ilk bunu görür.</p>
              <Form.Item name="bio" className="!mb-0 !mt-3"
                rules={[{ max: 4000, message: 'En fazla 4000 karakter' }]}>
                <Input.TextArea rows={5} maxLength={4000} showCount
                  placeholder="Merhaba! Ben ... 5 yıldır web uygulamaları geliştiriyorum. ..." />
              </Form.Item>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold">Yetkinlikler</h2>
              <p className="text-xs text-slate-500">Yetenek ekle; ilan eşleşmesinde ve profilinde görünür.</p>
              <Form.Item name="skills" className="!mb-0 !mt-3">
                <Select mode="tags" options={skillOptions} tokenSeparators={[',']}
                  placeholder="react, figma, seo..." />
              </Form.Item>
              <Divider className="!my-4" />
              <h2 className="font-bold">Diller</h2>
              <Form.Item name="languages" className="!mb-0 !mt-2">
                <Select mode="tags" tokenSeparators={[',']}
                  options={LANGUAGE_SUGGESTIONS.map((l) => ({ value: l }))}
                  placeholder="Türkçe, İngilizce..." />
              </Form.Item>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold">Deneyim</h2>
              <p className="text-xs text-slate-500">İş geçmişini kısa satırlar hâlinde ekle.</p>
              <Form.List name="experience">
                {(fields, { add, remove }) => (
                  <div className="mt-3 space-y-2">
                    {fields.map((field) => (
                      <div key={field.key} className="flex items-start gap-2">
                        <Form.Item {...field} name={[field.name, 'value']} className="!mb-0 flex-1">
                          <Input placeholder="Örn. 2022–2025 · ABC Ajans · Frontend Developer" maxLength={160} />
                        </Form.Item>
                        <Button type="text" danger icon={<Trash2 size={16} />} onClick={() => remove(field.name)} aria-label="Satırı sil" />
                      </div>
                    ))}
                    <Button type="dashed" block icon={<Plus size={16} />} onClick={() => add({ value: '' })}>
                      Deneyim ekle
                    </Button>
                  </div>
                )}
              </Form.List>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold">Eğitim</h2>
              <Form.List name="education">
                {(fields, { add, remove }) => (
                  <div className="mt-3 space-y-2">
                    {fields.map((field) => (
                      <div key={field.key} className="flex items-start gap-2">
                        <Form.Item {...field} name={[field.name, 'value']} className="!mb-0 flex-1">
                          <Input placeholder="Örn. Bilgisayar Mühendisliği · İTÜ" maxLength={160} />
                        </Form.Item>
                        <Button type="text" danger icon={<Trash2 size={16} />} onClick={() => remove(field.name)} aria-label="Satırı sil" />
                      </div>
                    ))}
                    <Button type="dashed" block icon={<Plus size={16} />} onClick={() => add({ value: '' })}>
                      Eğitim ekle
                    </Button>
                  </div>
                )}
              </Form.List>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold">Kendi bölümlerin</h2>
              <p className="text-xs text-slate-500">
                İstediğin başlıkla serbest bölüm ekle: sertifikalar, projeler, hobiler, referanslar...
              </p>
              <Form.List name="custom_sections">
                {(fields, { add, remove }) => (
                  <div className="mt-3 space-y-3">
                    {fields.map((field) => (
                      <div key={field.key} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                        <div className="flex items-center gap-2">
                          <Form.Item {...field} name={[field.name, 'title']} className="!mb-2 flex-1">
                            <Input placeholder="Bölüm başlığı (ör. Sertifikalar)" maxLength={80} />
                          </Form.Item>
                          <Button type="text" danger icon={<Trash2 size={16} />} onClick={() => remove(field.name)} aria-label="Bölümü sil" />
                        </div>
                        <Form.Item {...field} name={[field.name, 'content']} className="!mb-0">
                          <Input.TextArea rows={2} maxLength={1000} placeholder="Bölüm içeriği..." />
                        </Form.Item>
                      </div>
                    ))}
                    <Button type="dashed" block icon={<Plus size={16} />} onClick={() => add({ title: '', content: '' })}>
                      Bölüm ekle
                    </Button>
                  </div>
                )}
              </Form.List>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold">Profil rengi</h2>
              <p className="text-xs text-slate-500">Profil kapak rengini kendine göre seç.</p>
              <Form.Item name="accent" className="!mb-0 !mt-3">
                <div className="flex flex-wrap gap-2">
                  {ACCENTS.map((a) => (
                    <AccentPicker key={a.key} accent={a} form={form}
                      selected={(watched?.accent ?? profile?.accent ?? 'emerald') === a.key} />
                  ))}
                </div>
              </Form.Item>
            </section>

            <Button type="primary" size="large" htmlType="submit" loading={saving} block
              icon={<Save size={16} />} style={{ background: '#1DBF73', borderColor: '#1DBF73', fontWeight: 700 }}>
              Profili kaydet
            </Button>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Canlı önizleme</p>
              {preview && <ProfileView profile={preview} preview />}
            </div>
          </aside>
        </div>
      </Form>
    </div>
  );
}

function AccentPicker({
  accent, form, selected,
}: {
  accent: (typeof ACCENTS)[number];
  form: ReturnType<typeof Form.useForm>[0];
  selected: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => form.setFieldValue('accent', accent.key)}
      className={`rounded-xl p-1 ring-2 transition ${selected ? 'ring-slate-900' : 'ring-transparent'}`}
      aria-label={accent.label}
      title={accent.label}
    >
      <span className={`block h-9 w-14 rounded-lg bg-gradient-to-r ${accent.gradient}`} />
    </button>
  );
}
