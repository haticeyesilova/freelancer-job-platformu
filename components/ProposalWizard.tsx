'use client';
import { useState } from 'react';
import { Modal, Steps, InputNumber, Input, Descriptions, Button, message, Tag } from 'antd';

export default function ProposalWizard({ jobId, budget, open, onClose, onDone }: {
  jobId: number; budget: number; open: boolean; onClose: () => void; onDone: () => void;
}) {
  const [current, setCurrent] = useState(0);
  const [price, setPrice] = useState<number | null>(null);
  const [cover, setCover] = useState('');
  const [loading, setLoading] = useState(false);

  const next = () => {
    if (current === 0 && (!price || price <= 0)) return message.error('Fiyat 0’dan büyük olmalı.');
    if (current === 1 && cover.trim().length < 50) return message.error('Ön yazı en az 50 karakter olmalı.');
    setCurrent(c => c + 1);
  };

  const submit = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/jobs/${jobId}/proposals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': localStorage.getItem('demo-user-id') ?? '2' },
        body: JSON.stringify({ price, cover_letter: cover }),
      });
      const data = await res.json();
      if (!res.ok) return message.error(data.error ?? 'Teklif gönderilemedi.');
      message.success('Teklif gönderildi!');
      onDone(); onClose(); setCurrent(0); setPrice(null); setCover('');
    } finally { setLoading(false); }
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} title="Teklif Ver" destroyOnHidden>
      <Steps current={current} items={[{ title: 'Fiyat' }, { title: 'Ön yazı' }, { title: 'Onay' }]} style={{ margin: '16px 0' }} />
      {current === 0 && (
        <div>
          <p>İş bütçesi: <Tag color="blue">{budget} ₺</Tag> {price && price > budget && <Tag color="orange">Bütçenin üstünde</Tag>}</p>
          <InputNumber style={{ width: '100%' }} min={1} value={price} onChange={setPrice} placeholder="Teklif fiyatınız (₺)" />
          <Button type="primary" onClick={next} style={{ marginTop: 16 }} block>Devam</Button>
        </div>
      )}
      {current === 1 && (
        <div>
          <Input.TextArea rows={5} value={cover} onChange={e => setCover(e.target.value)} placeholder="Neden siz? (min 50 karakter)" />
          <p style={{ color: cover.trim().length < 50 ? 'red' : 'green' }}>{cover.trim().length}/50 min</p>
          <Button onClick={() => setCurrent(0)}>Geri</Button>{' '}
          <Button type="primary" onClick={next}>Devam</Button>
        </div>
      )}
      {current === 2 && (
        <div>
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="Fiyat">{price} ₺</Descriptions.Item>
            <Descriptions.Item label="Ön yazı">{cover}</Descriptions.Item>
          </Descriptions>
          <Button onClick={() => setCurrent(1)} style={{ marginTop: 16 }}>Geri</Button>{' '}
          <Button type="primary" loading={loading} onClick={submit}>Teklifi Gönder</Button>
        </div>
      )}
    </Modal>
  );
}
