import { StatusLamp } from '../../components/ui';

export default function PrivacyPage() {
  return (
    <div style={{ maxWidth: 820, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <header style={{ paddingBottom: 14, borderBottom: '1px solid var(--hairline-strong)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <span className="eyebrow">Legal Notice</span>
          <h1 style={{ fontSize: '2rem', marginTop: 4 }}>Privacy Notice (Course Simulation)</h1>
        </div>
        <StatusLamp tone="info" label="TODO: COURSE TEAM SIGN-OFF" />
      </header>
      <p>
        Imdad SE314 runs strictly offline on loopback (<code className="code-mono">127.0.0.1</code>). No telemetry, analytics, user accounts, or real patient records are transmitted or persisted outside ephemeral browser UI preferences.
      </p>
      <p style={{ color: 'var(--ink-muted)' }}>
        <strong>TODO (Course Team):</strong> Confirm institutional data-handling wording before external coursework submission.
      </p>
    </div>
  );
}
