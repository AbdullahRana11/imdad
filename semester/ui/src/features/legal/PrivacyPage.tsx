export default function PrivacyPage() {
  return (
    <div style={{ maxWidth: 760, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <header style={{ paddingBottom: 14, borderBottom: '1px solid var(--hairline-strong)' }}>
        <span className="eyebrow">SE314 Educational Simulation</span>
        <h1 style={{ fontSize: '2rem', marginTop: 4 }}>Privacy Notice</h1>
      </header>

      <p>
        Imdad SE314 is an offline educational simulation console that runs strictly on local loopback ports (<code className="code-mono">127.0.0.1</code>) using fictional fleet units, synthetic travel times, and synthetic incident reports. It collects no user accounts, tracking cookies, analytics, or real emergency caller data.
      </p>
      <p>
        Interface preferences (Plain or Engineer detail level, English or Urdu language, Light/Night/System theme, row density, reduced motion, and clock format) are stored exclusively in browser <code className="code-mono">localStorage</code> on your local machine and are never transmitted to any external server.
      </p>
      <p>
        Exported simulation journals (<code className="code-mono">.jsonl</code>) remain local files on your workstation. This software is not affiliated with, connected to, or approved by Rescue 1122 or any live emergency dispatch service.
      </p>
    </div>
  );
}
