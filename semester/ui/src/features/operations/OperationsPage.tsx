import { Card, Skeleton } from '../../components/ui';

export default function OperationsPage() {
  return (
    <Card variant="panel" style={{ padding: 24 }}>
      <h1 style={{ fontSize: 'var(--text-hero)', marginBottom: 8 }}>Operations Console</h1>
      <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>
        Loading Operations queue, case inspector, and fleet board...
      </p>
      <Skeleton height={24} width="45%" />
    </Card>
  );
}
