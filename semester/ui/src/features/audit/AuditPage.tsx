import { Card, Skeleton } from '../../components/ui';

export default function AuditPage() {
  return (
    <Card variant="panel" style={{ padding: 24 }}>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 8 }}>Audit Trace</h1>
      <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>
        Loading simulation event timeline...
      </p>
      <Skeleton height={24} width="35%" />
    </Card>
  );
}
