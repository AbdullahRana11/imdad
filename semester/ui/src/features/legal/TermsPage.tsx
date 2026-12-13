export default function TermsPage() {
  return (
    <div style={{ maxWidth: 760, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <header style={{ paddingBottom: 14, borderBottom: '1px solid var(--hairline-strong)' }}>
        <span className="eyebrow">Legal notice placeholder</span>
        <h1 style={{ fontSize: '2rem', marginTop: 4 }}>Terms of Use</h1>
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
        <strong>TODO (SE314 course team):</strong> Replace this placeholder with the final academic software license and terms before submission.
      </div>

      <p>
        Imdad is built strictly as an educational software engineering simulation for university course SE314. It is not approved by Rescue 1122 or any public safety agency and must never be used for real emergency dispatch.
      </p>
      <p>
        Map tiles bundled for offline Rawalpindi and Islamabad visualization carry attribution to OpenStreetMap contributors under ODbL. Self-hosted typography faces (Bricolage Grotesque, Figtree, IBM Plex Mono, Noto Nastaliq Urdu) are included under the SIL Open Font License 1.1.
      </p>
    </div>
  );
}
