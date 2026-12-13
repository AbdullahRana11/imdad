import { StatusLamp } from '../../components/ui';

export default function TermsPage() {
  return (
    <div style={{ maxWidth: 820, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <header style={{ paddingBottom: 14, borderBottom: '1px solid var(--hairline-strong)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <span className="eyebrow">Legal Notice</span>
          <h1 style={{ fontSize: '2rem', marginTop: 4 }}>Terms of Educational Use</h1>
        </div>
        <StatusLamp tone="info" label="TODO: COURSE TEAM SIGN-OFF" />
      </header>
      <p>
        This software is created solely for SE314 academic evaluation. It must not be used for real emergency dispatch, triage, medical guidance, or operational resource allocation.
      </p>
      <p style={{ color: 'var(--ink-muted)' }}>
        <strong>TODO (Course Team):</strong> Attach repository license identifier before public release.
      </p>
    </div>
  );
}
