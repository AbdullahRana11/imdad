import { Card, Skeleton } from '../../components/ui';

export default function PolicyPage() {
  return (
    <Card variant="panel" style={{ padding: 24 }}>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 8 }}>IDRL Policy Editor</h1>
      <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>
        Loading IDRL CodeMirror editor and AST outline...
      </p>
      <Skeleton height={24} width="40%" />
    </Card>
  );
}
