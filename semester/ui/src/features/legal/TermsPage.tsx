import { Card, StatusChip } from '../../components/ui';

export default function TermsPage() {
  return (
    <div style={{ maxWidth: 820, width: '100%', margin: '0 auto' }}>
      <Card variant="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h1 style={{ fontSize: 'var(--text-2xl)' }}>Terms of Educational Use</h1>
          <StatusChip tone="info" label="TODO: Course Team Review" compact />
        </div>
        <p>
          This software is provided solely for academic demonstration and SE314 coursework evaluation.
          Do not deploy for real emergency medical, fire, or rescue operations.
        </p>
        <p style={{ color: 'var(--ink-muted)' }}>
          <strong>TODO (Course Team):</strong> Attach repository license reference (MIT/course license) prior to public release.
        </p>
      </Card>
    </div>
  );
}
