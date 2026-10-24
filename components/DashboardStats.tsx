'use client';
import { Card, Statistic, Row, Col } from 'antd';

export default function DashboardStats({ stats }: { stats: { openJobs: number; totalProposals: number; assignedJobs: number; lockedBudget: string } }) {
  return (
    <Row gutter={16}>
      <Col span={6}><Card><Statistic title="Açık İş" value={stats.openJobs} /></Card></Col>
      <Col span={6}><Card><Statistic title="Toplam Teklif" value={stats.totalProposals} /></Card></Col>
      <Col span={6}><Card><Statistic title="Atanan İş" value={stats.assignedJobs} /></Card></Col>
      <Col span={6}><Card><Statistic title="Kilitli Bütçe (escrow)" value={stats.lockedBudget} suffix="₺" /></Card></Col>
    </Row>
  );
}
