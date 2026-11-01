'use client';
import { Alert, Button, Form, Input, Modal, Radio, Tabs } from 'antd';
import type { AuthMode } from './AuthProvider';

const GREEN = { background: '#1DBF73', borderColor: '#1DBF73', fontWeight: 700 } as const;

type AuthModalProps = {
  open: boolean;
  mode: AuthMode;
  reason: string;
  preferredRole: 'client' | 'freelancer';
  error: string;
  busy: boolean;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<boolean>;
  onRegister: (name: string, email: string, password: string, role: 'client' | 'freelancer') => Promise<boolean>;
};

/**
 * Formlar yalnızca modal açıkken mount edilir. Böylece `useForm` örnekleri
 * kapalıyken bir Form elemanına bağlanmaya çalışıp uyarı üretmez.
 */
export default function AuthModal({
  open, mode, reason, preferredRole, error, busy, onModeChange, onClose, onLogin, onRegister,
}: AuthModalProps) {
  return (
    <Modal
      open={open}
      title={mode === 'login' ? 'Giriş yap' : 'Aramıza katıl'}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={440}
    >
      {reason && <p className="mb-3 text-sm text-slate-500">{reason}</p>}
      {error && <Alert className="!mb-3" type="error" showIcon message={error} />}
      <Tabs
        activeKey={mode}
        onChange={(k) => onModeChange(k as AuthMode)}
        items={[{ key: 'login', label: 'Giriş' }, { key: 'register', label: 'Kayıt ol' }]}
      />
      {mode === 'login' ? (
        <LoginForm busy={busy} onLogin={onLogin} onModeChange={onModeChange} />
      ) : (
        <RegisterForm busy={busy} preferredRole={preferredRole} onRegister={onRegister} onModeChange={onModeChange} />
      )}
    </Modal>
  );
}

function LoginForm({ busy, onLogin, onModeChange }: {
  busy: boolean;
  onLogin: AuthModalProps['onLogin'];
  onModeChange: AuthModalProps['onModeChange'];
}) {
  const [form] = Form.useForm();

  return (
    <Form form={form} layout="vertical" requiredMark={false}
      onFinish={(v) => onLogin(v.email, v.password)}>
      <p className="mb-3 rounded-xl bg-slate-50 px-3 py-2 text-[12.5px] leading-relaxed text-slate-500 ring-1 ring-slate-200">
        <b>Demo hesaplar</b> · şifre: <b>123456</b><br />
        İşveren: <b>client@acme.test</b> · Freelancer: <b>elif@test.com</b>
      </p>
      <Form.Item label="E-posta" name="email"
        rules={[{ required: true, type: 'email', message: 'Geçerli e-posta girin' }]}>
        <Input placeholder="ornek@mail.com" size="large" autoComplete="email" />
      </Form.Item>
      <Form.Item label="Şifre" name="password"
        rules={[{ required: true, min: 6, message: 'En az 6 karakter' }]}>
        <Input.Password placeholder="••••••" size="large" autoComplete="current-password" />
      </Form.Item>
      <Button type="primary" htmlType="submit" block size="large" loading={busy} style={GREEN}>
        Giriş yap
      </Button>
      <p className="mt-4 text-center text-sm text-slate-500">
        Hesabın yok mu?{' '}
        <button type="button" onClick={() => onModeChange('register')}
          className="font-bold text-[#1DBF73] hover:underline">
          Kayıt ol
        </button>
      </p>
    </Form>
  );
}

function RegisterForm({ busy, preferredRole, onRegister, onModeChange }: {
  busy: boolean;
  preferredRole: 'client' | 'freelancer';
  onRegister: AuthModalProps['onRegister'];
  onModeChange: AuthModalProps['onModeChange'];
}) {
  const [form] = Form.useForm();

  return (
    <Form form={form} layout="vertical" requiredMark={false}
      initialValues={{ role: preferredRole }}
      onFinish={(v) => onRegister(v.name, v.email, v.password, v.role)}>
      <Form.Item label="Ad Soyad" name="name"
        rules={[
          { required: true, message: 'Ad Soyad girin' },
          { min: 2, message: 'En az 2 karakter' },
          { max: 120, message: 'En fazla 120 karakter' },
        ]}>
        <Input placeholder="Adın Soyadın" size="large" autoComplete="name" />
      </Form.Item>
      <Form.Item label="E-posta" name="email"
        rules={[
          { required: true, message: 'E-posta girin' },
          { type: 'email', message: 'Geçerli e-posta girin' },
          { max: 180, message: 'E-posta çok uzun' },
        ]}>
        <Input placeholder="ornek@mail.com" size="large" autoComplete="email" />
      </Form.Item>
      <Form.Item label="Şifre" name="password"
        rules={[
          { required: true, message: 'Şifre girin' },
          { min: 6, message: 'En az 6 karakter' },
          { max: 72, message: 'En fazla 72 karakter' },
        ]}>
        <Input.Password placeholder="En az 6 karakter" size="large" autoComplete="new-password" />
      </Form.Item>
      <Form.Item label="Şifre (tekrar)" name="confirmPassword"
        dependencies={['password']}
        rules={[
          { required: true, message: 'Şifreyi tekrar girin' },
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue('password') === value) return Promise.resolve();
              return Promise.reject(new Error('Şifreler eşleşmiyor.'));
            },
          }),
        ]}>
        <Input.Password placeholder="Şifreyi tekrar girin" size="large" autoComplete="new-password" />
      </Form.Item>
      <Form.Item label="Hesap türü" name="role"
        rules={[{ required: true, message: 'Hesap türü seçin' }]}>
        <Radio.Group className="!flex !flex-col !gap-2">
          <Radio value="freelancer">Freelancer — iş bulmak istiyorum</Radio>
          <Radio value="client">İşveren — ilan vermek istiyorum</Radio>
        </Radio.Group>
      </Form.Item>
      <Button type="primary" htmlType="submit" block size="large" loading={busy} style={GREEN}>
        Kayıt ol
      </Button>
      <p className="mt-4 text-center text-sm text-slate-500">
        Zaten hesabın var mı?{' '}
        <button type="button" onClick={() => onModeChange('login')}
          className="font-bold text-[#1DBF73] hover:underline">
          Giriş yap
        </button>
      </p>
    </Form>
  );
}
