'use client';
import { Form, Input, InputNumber, Select, Button, message } from 'antd';
import { useRouter } from 'next/navigation';

export default function PostJob() {
  const router = useRouter();
  const onFinish = async (v: any) => {
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': localStorage.getItem('demo-user-id') ?? '1' },
      body: JSON.stringify(v),
    });
    const json = await res.json();
    if (!res.ok) return message.error(json.error ?? 'Yayınlanamadı');
    message.success('İlan yayınlandı!');
    router.push(`/jobs/${json.id}`);
  };
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Yeni ilan yayınla</h1>
      <p className="mt-1 text-sm text-slate-500">Net başlık + gerçekçi bütçe = 3× daha fazla teklif</p>
      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <Form layout="vertical" onFinish={onFinish} size="large">
          <Form.Item label={<b>İş başlığı</b>} name="title" rules={[{ required: true, min: 5, message: 'En az 5 karakter' }]}>
            <Input placeholder="Örn: Landing page (Next.js + Tailwind)" className="!rounded-xl" />
          </Form.Item>
          <Form.Item label={<b>Açıklama</b>} name="description" rules={[{ required: true, min: 10, message: 'En az 10 karakter' }]}>
            <Input.TextArea rows={4} placeholder="Teslim süresi, kapsam, beklentiler..." className="!rounded-xl" />
          </Form.Item>
          <div className="grid gap-4 sm:grid-cols-2">
            <Form.Item label={<b>Bütçe (₺)</b>} name="budget" rules={[{ required: true, message: 'Bütçe zorunlu' }]}>
              <InputNumber min={1} className="!w-full !rounded-xl" placeholder="5000" />
            </Form.Item>
            <Form.Item label={<b>Yetenekler</b>} name="skills">
              <Select mode="tags" placeholder="react, nextjs..." className="w-full" />
            </Form.Item>
          </div>
          <Button type="primary" htmlType="submit" block size="large" className="!h-12 !rounded-xl !font-bold !shadow-lg">
            ✨ İlanı Yayınla
          </Button>
        </Form>
      </div>
    </div>
  );
}
