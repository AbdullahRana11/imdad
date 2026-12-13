import { Card, StatusChip } from '../../components/ui';

export default function PrivacyPage() {
  return (
    <div style={{ maxWidth: 820, width: '100%', margin: '0 auto' }}>
      <Card variant="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h1 style={{ fontSize: 'var(--text-2xl)' }}>Privacy Notice (Course Simulation)</h1>
          <StatusChip tone="info" label="TODO: Course Team Review" compact />
        </div>
        <p>
          Imdad SE314 runs strictly offline on loopback (<span className="mono">127.0.0.1</span>). No
          telemetry, analytics, accounts, or real patient records are transmitted or stored.
        </p>
        <p style={{ color: 'var(--ink-muted)' }}>
          <strong>TODO (Course Team):</strong> Finalize institutional data-retention statement before any external academic submission.
        </p>
      </Card>
    </div>
  );
}
