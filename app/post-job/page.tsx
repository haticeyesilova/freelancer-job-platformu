'use client';
import { useCallback, useEffect, useState } from 'react';
import { Form, Input, InputNumber, Select, Button, App, Alert } from 'antd';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { TURKISH_CITIES, POPULAR_SKILLS } from '@/lib/turkey';

export default function PostJob() {
  const router = useRouter();
  const { user, openAuth } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);

  const isClient = user?.role === 'client';

  const submitJob = useCallback(async (v: any) => {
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
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        message.error(json.error ?? 'İlan yayınlanamadı. Lütfen tekrar deneyin.');
        return;
      }
      message.success('İlan yayınlandı!');
      router.push(`/jobs/${json.id}`);
    } catch {
      message.error('Sunucuya ulaşılamadı. Lütfen tekrar deneyin.');
    } finally {
      setSubmitting(false);
    }
  }, [router]);

  const onFinish = async (v: any) => {
    if (!user) {
      setPendingSubmit(true);
      openAuth({ mode: 'login', reason: 'İlan vermek için giriş yapmalısın. Girişten sonra ilanın otomatik gönderilecek.' });
      return;
    }
    if (!isClient) {
      setPendingSubmit(false);
      message.warning('İlan açmak için işveren hesabı gerekli. İşveren hesabı oluşturabilirsin.');
      openAuth({
        mode: 'register',
        role: 'client',
        reason: 'İlan vermek için işveren hesabı gerekli. Aşağıdan işveren hesabı oluştur.',
      });
      return;
    }
    await submitJob(v);
  };

  // Giriş yapıldıktan sonra yarım kalan "İlanı Yayınla" isteğini otomatik tamamla.
  useEffect(() => {
    if (!pendingSubmit || !user) return;
    if (!isClient) {
      setPendingSubmit(false);
      message.warning('Giriş yapılan hesap freelancer. İlan vermek için işveren hesabı gerekli.');
      openAuth({
        mode: 'register',
        role: 'client',
        reason: 'İlan vermek için işveren hesabı gerekli. Aşağıdan işveren hesabı oluştur.',
      });
      return;
    }
    setPendingSubmit(false);
    form.validateFields()
      .then((values) => submitJob(values))
      .catch(() => { /* form eksikse kullanıcı doldurur */ });
  }, [pendingSubmit, user, isClient, form, submitJob, openAuth]);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Yeni ilan yayınla</h1>
      <p className="mt-1 text-sm text-[#62646a]">Net başlık + gerçekçi bütçe = 3× daha fazla teklif</p>
      {!user && (
        <Alert className="mt-4" type="info" showIcon message="Giriş gerekli"
          description="İlan vermek için giriş yapmalısın. Formu doldurabilir, yayınlarken giriş yapabilirsin."
          action={<Button size="small" type="primary" onClick={() => openAuth({ mode: 'login', reason: 'İlan vermek için giriş yapmalısın.' })}>Giriş yap / Kayıt ol</Button>} />
      )}
      {user && !isClient && (
        <Alert className="mt-4" type="warning" showIcon message="Freelancer rolüyle ilan yayınlanamaz"
          description="İlan açmak için işveren hesabıyla giriş yapmalısın. Yeni bir işveren hesabı oluşturabilirsin."
          action={<Button size="small" type="primary"
            onClick={() => openAuth({ mode: 'register', role: 'client', reason: 'İlan vermek için işveren hesabı gerekli.' })}>
            İşveren hesabı oluştur
          </Button>} />
      )}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Form form={form} layout="vertical" onFinish={onFinish} size="large" requiredMark={false}>
          <Form.Item label={<b>İş başlığı</b>} name="title" rules={[{ required: true, min: 5, message: 'En az 5 karakter' }]}>
            <Input placeholder="Örn: Landing page (Next.js + Tailwind)" className="!rounded-xl" maxLength={200} />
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
              <Select className="w-full" placeholder="Konum seçin" showSearch optionFilterProp="label"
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
          <Button type="primary" htmlType="submit" block size="large" loading={submitting}
            className="!h-12 !rounded-xl !font-bold" style={{ background: '#1DBF73', borderColor: '#1DBF73' }}>
            İlanı Yayınla
          </Button>
          {!user && <p className="mt-2 text-center text-xs text-slate-500">Yayınlamak için giriş yapacaksın; ilanın kaybolmaz.</p>}
          {user && !isClient && <p className="mt-2 text-center text-xs text-slate-500">Yayınlamak için işveren hesabı gerekir.</p>}
        </Form>
      </div>
    </div>
  );
}
