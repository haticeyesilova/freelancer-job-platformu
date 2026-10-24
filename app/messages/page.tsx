'use client';
import { Card, List } from 'antd';

const DATA = [{ t: 'Elif: Merhaba, landing page için yazıyorum', j: 'İş #1' }];

export default function Messages() {
  return (
    <Card title="Mesajlaşma (bonus — giriş seviyesi)">
      <List
        dataSource={DATA}
        renderItem={(m) => <List.Item>{m.j} — {m.t}</List.Item>}
      />
      <p style={{ color: '#888' }}>Bonus: accept sonrası otomatik thread açma (threads + messages tablosu) eklenebilir.</p>
    </Card>
  );
}
