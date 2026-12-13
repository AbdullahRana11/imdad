export default function PrivacyPage() {
  return (
    <div style={{ maxWidth: 760, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <header style={{ paddingBottom: 14, borderBottom: '1px solid var(--hairline-strong)' }}>
        <span className="eyebrow">Legal notice placeholder</span>
        <h1 style={{ fontSize: '2rem', marginTop: 4 }}>Privacy Notice</h1>
      </header>

      <div
        role="note"
        style={{
          padding: 14,
          borderInlineStart: '3px solid var(--marigold-500)',
          background: 'var(--marigold-100)',
          color: 'var(--marigold-ink)',
          borderRadius: 'var(--radius-control)',
        }}
      >
        <strong>TODO (SE314 course team):</strong> Replace this placeholder with your institutional privacy review before distributing beyond class evaluation.
      </div>

      <p>
        This offline simulation console runs locally on loopback ports with fictional units, synthetic travel times, and synthetic reports. It collects no user accounts, cookies, analytics, or real emergency caller data.
      </p>
      <p>
        Interface preferences (Plain or Engineer detail level, language, light or night theme, row spacing, clock format) stay in browser <code className="code-mono">localStorage</code> on your machine only.
      </p>
    </div>
  );
}
