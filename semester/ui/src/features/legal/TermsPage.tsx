export default function TermsPage() {
  return (
    <div style={{ maxWidth: 760, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <header style={{ paddingBottom: 14, borderBottom: '1px solid var(--hairline-strong)' }}>
        <span className="eyebrow">Academic Software License &amp; Terms</span>
        <h1 style={{ fontSize: '2rem', marginTop: 4 }}>Terms of Use</h1>
      </header>

      <p>
        Imdad is developed strictly as an educational software construction simulation for university course SE314. It is not approved by Rescue 1122 or any public safety agency, makes no claim of clinical validity, and must never be used for real emergency dispatch. All rulebook suggestions require human operator review.
      </p>
      <p>
        Provided for academic evaluation and educational demonstration under MIT-style open-source academic terms, &ldquo;AS IS&rdquo;, without warranty of any kind, express or implied.
      </p>
      <p>
        Map tiles bundled for offline Rawalpindi and Islamabad visualization carry attribution to OpenStreetMap contributors under ODbL. Self-hosted typography faces (Bricolage Grotesque, Figtree, IBM Plex Mono, Noto Nastaliq Urdu) are included under the SIL Open Font License 1.1.
      </p>
    </div>
  );
}
