'use client';
import { useEffect, useState } from 'react';
import { Alert, Button, Descriptions, Input, InputNumber, Modal, Steps, Tag } from 'antd';
import { authHeaders } from '@/lib/client-session';
import { useAuth } from './AuthProvider';

export const MIN_COVER_LENGTH = 20;

export default function ProposalWizard({ jobId, budget, open, onClose, onDone }: {
  jobId: number; budget: number; open: boolean; onClose: () => void; onDone: () => void;
}) {
  const [current, setCurrent] = useState(0);
  const [price, setPrice] = useState<number | null>(null);
  const [cover, setCover] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user, requireLogin } = useAuth();

  // Modal her açıldığında sıfırdan başla
  useEffect(() => {
    if (open) {
      setCurrent(0);
      setPrice(null);
      setCover('');
      setError(null);
    }
  }, [open]);

  const coverLen = cover.trim().length;
  const priceOk = !!price && price > 0;
  const coverOk = coverLen >= MIN_COVER_LENGTH;

  /** Adım geçiş kuralları: eksik alan varsa ilgili adıma taşı ve hatırlat. */
  const goTo = (step: number) => {
    if (step > 0 && !priceOk) {
      setError('Fiyatı girmeden devam edemezsin.');
      setCurrent(0);
      return;
    }
    if (step > 1 && !coverOk) {
      setError(`Ön yazı en az ${MIN_COVER_LENGTH} karakter olmalı.`);
      setCurrent(1);
      return;
    }
    setError(null);
    setCurrent(step);
  };

  const next = () => goTo(current + 1);
  const back = () => goTo(current - 1);

  const submit = async () => {
    if (!priceOk) return goTo(0);
    if (!coverOk) return goTo(1);
    if (!user) {
      requireLogin('Teklif vermek için giriş yapmalısın.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${jobId}/proposals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ price, cover_letter: cover.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error ?? 'Teklif gönderilemedi.';
        setError(msg);
        if (res.status === 401) return;
        if (msg.toLowerCase().includes('ön yazı')) setCurrent(1);
        return;
      }
      onDone();
      onClose();
    } catch {
      setError('Bağlantı hatası. Tekrar dene.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} title="Teklif Ver" destroyOnHidden width={560}>
      <Steps
        current={current}
        size="small"
        items={[{ title: 'Fiyat' }, { title: 'Ön yazı' }, { title: 'Onay' }]}
        style={{ margin: '16px 0 20px' }}
        onChange={(s) => goTo(s)}
      />

      {error && <Alert type="error" showIcon message={error} className="!mb-4" closable onClose={() => setError(null)} />}

      {current === 0 && (
        <div>
          <p className="mb-3 text-sm text-slate-600">
            İş bütçesi: <Tag color="blue">{budget} ₺</Tag>
            {price && price > budget && <Tag color="orange">Bütçenin üstünde</Tag>}
          </p>
          <InputNumber
            style={{ width: '100%' }}
            min={1}
            value={price}
            onChange={(v) => { setPrice(typeof v === 'number' ? v : null); setError(null); }}
            placeholder="Teklif fiyatınız (₺)"
            onPressEnter={next}
          />
          <Button type="primary" onClick={next} disabled={!priceOk} block className="!mt-4 !font-bold">
            Devam
          </Button>
        </div>
      )}

      {current === 1 && (
        <div>
          <Input.TextArea
            rows={6}
            value={cover}
            onChange={(e) => { setCover(e.target.value); setError(null); }}
            placeholder="Neden siz? (en az 50 karakter)"
            showCount
            maxLength={2000}
          />
          <p className={`mt-1 text-xs ${coverOk ? 'text-emerald-600' : 'text-slate-500'}`}>
            {coverOk ? '✓ Ön yazı hazır' : `En az ${MIN_COVER_LENGTH} karakter yazmalısın (${coverLen}/${MIN_COVER_LENGTH})`}
          </p>
          <div className="mt-4 flex gap-2">
            <Button onClick={back}>Geri</Button>
            <Button type="primary" onClick={next} disabled={!coverOk} className="!font-bold">Devam</Button>
          </div>
        </div>
      )}

      {current === 2 && (
        <div>
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="Fiyat">{price} ₺</Descriptions.Item>
            <Descriptions.Item label="Ön yazı"><span className="whitespace-pre-wrap">{cover.trim()}</span></Descriptions.Item>
          </Descriptions>
          <div className="mt-4 flex gap-2">
            <Button onClick={back}>Geri</Button>
            <Button type="primary" loading={loading} onClick={submit} className="!font-bold">Teklifi Gönder</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
