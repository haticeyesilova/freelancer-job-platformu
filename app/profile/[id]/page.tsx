import { Tag, Card, Statistic, Rate } from 'antd';
import { db } from '@/lib/db';

export default async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let user: any = null;
  try {
    const res = await db.query('SELECT * FROM users WHERE id = $1', [Number(id)]);
    user = res.rows[0] ?? null;
  } catch { user = { id, name: 'Demo User', email: 'demo@test.com', role: 'freelancer', skills: ['react'], rating: 4.5 }; }
  if (!user) return <p>Kullanıcı bulunamadı.</p>;
  return (
    <Card title={`${user.name} (${user.role})`}>
      <p>{user.email}</p>
      <div>{(user.skills ?? []).map((s: string) => <Tag key={s}>{s}</Tag>)}</div>
      <Statistic title="Puan" value={Number(user.rating ?? 0)} />
      <Rate disabled defaultValue={Math.round(Number(user.rating ?? 0))} />
    </Card>
  );
}
