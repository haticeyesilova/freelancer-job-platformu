'use client';
import { useState } from 'react';
import { Form, Input, InputNumber, Select, Button, message, Alert } from 'antd';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { TURKISH_CITIES, POPULAR_SKILLS } from '@/lib/turkey';

export default function PostJob() {
  const router = useRouter();
  const { user, requireLogin, setAuthOpen } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const isClient = user?.role === 'client';

  const onFinish = async (v: any) => {
    if (!requireLogin('İlan vermek için giriş yapmalısın.')) return;
    if (!isClient) return message.warning('İlan açmak için işveren hesabı gerekli. Yeni işveren hesabı oluşturun.');
    setSubmitting(true);
    try {
      const skills = Array.isArray(v.skills)
        ? [...new Set(v.skills.map((s: string) => String(s).trim().toLowerCase()).filter(Boolean))]
        : [];
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...v, skills }),
      });
      const json = await res.json();
      if (!res.ok) return message.error(json.error ?? 'Yayınlanamadı');
      message.success('İlan yayınlandı!');
      router.push(`/jobs/${json.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Yeni ilan yayınla</h1>
      <p className="mt-1 text-sm text-[#62646a]">Net başlık + gerçekçi bütçe = 3× daha fazla teklif</p>
      {!user && (
        <Alert className="mt-4" type="info" showIcon message="Giriş gerekli"
          description="İlan vermek için giriş yapmalısın."
          action={<Button size="small" type="primary" onClick={() => setAuthOpen(true)}>Giriş yap</Button>} />
      )}
      {user && !isClient && (
        <Alert className="mt-4" type="warning" showIcon message="Freelancer rolüyle ilan yayınlanamaz"
          description="İlan açmak için işveren hesabıyla giriş yapmalısın (yeni hesap oluşturabilirsin)." />
      )}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Form layout="vertical" onFinish={onFinish} size="large">
          <Form.Item label={<b>İş başlığı</b>} name="title" rules={[{ required: true, min: 5, message: 'En az 5 karakter' }]}>
            <Input placeholder="Örn: Landing page (Next.js + Tailwind)" className="!rounded-xl" />
          </Form.Item>
          <Form.Item label={<b>Açıklama</b>} name="description" rules={[{ required: true, min: 10, message: 'En az 10 karakter' }]}>
            <Input.TextArea rows={4} placeholder="Teslim süresi, kapsam, beklentiler..." className="!rounded-xl" showCount maxLength={2000} />
          </Form.Item>
          <div className="grid gap-4 sm:grid-cols-2">
            <Form.Item label={<b>Bütçe ($)</b>} name="budget" rules={[{ required: true, message: 'Bütçe zorunlu' }, { type: 'number', min: 1, message: 'Bütçe 0’dan büyük olmalı' }]}>
              <InputNumber min={1} className="!w-full !rounded-xl" placeholder="5000" />
            </Form.Item>
            <Form.Item label={<b>Yetenekler</b>} name="skills" rules={[{ required: true, message: 'En az bir yetenek seçin' }]}>
              <Select mode="tags" placeholder="Yetenek seçin veya yazın..." className="w-full"
                tokenSeparators={[',']}
                options={POPULAR_SKILLS.map((s) => ({ value: s, label: s }))} />
            </Form.Item>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Form.Item label={<b>Konum</b>} name="location" rules={[{ required: true, message: 'Konum seçin' }]}>
              <Select className="w-full" placeholder="Konum seçin" showSearch
                options={[...TURKISH_CITIES, 'Remote'].map((v) => ({ value: v, label: v }))} />
            </Form.Item>
            <Form.Item label={<b>Çalışma şekli</b>} name="workStyle">
              <Select className="w-full" placeholder="Seçin" options={['Office', 'Hybrid', 'Remote'].map((v) => ({ value: v, label: v }))} />
            </Form.Item>
            <Form.Item label={<b>Çalışma takvimi</b>} name="schedule">
              <Select className="w-full" placeholder="Seçin" options={['Full-time', 'Part-time', 'Internship', 'Project work', 'Volunteering'].map((v) => ({ value: v, label: v }))} />
            </Form.Item>
            <Form.Item label={<b>Çalışma tipi</b>} name="employmentType">
              <Select className="w-full" placeholder="Seçin" options={['Full day', 'Flexible schedule', 'Shift work', 'Distant work'].map((v) => ({ value: v, label: v }))} />
            </Form.Item>
            <Form.Item label={<b>Deneyim seviyesi</b>} name="experience">
              <Select className="w-full" placeholder="Seçin" options={['Entry', 'Mid', 'Senior', 'Expert'].map((v) => ({ value: v, label: v }))} />
            </Form.Item>
          </div>
          <Button type="primary" htmlType="submit" block size="large" loading={submitting} disabled={!isClient}
            className="!h-12 !rounded-xl !font-bold" style={{ background: '#1DBF73', borderColor: '#1DBF73' }}>
            İlanı Yayınla
          </Button>
          {!isClient && <p className="mt-2 text-center text-xs text-slate-500">Yayınlamak için işveren hesabıyla giriş yapın.</p>}
        </Form>
      </div>
    </div>
  );
}
