import { AlifDewLogo } from '../../components/icons/AlifDewLogo';
import { Kbd, UrgencyTag } from '../../components/ui';

export default function HelpPage() {
  return (
    <div style={{ maxWidth: 920, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <header style={{ paddingBottom: 16, borderBottom: '1px solid var(--hairline-strong)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <AlifDewLogo variant="onLight" size={32} />
        <h1 style={{ fontSize: '2.25rem' }}>Simulation Guide &amp; Reference</h1>
        <p style={{ color: 'var(--ink-muted)' }}>
          Operational manual for the Imdad SE314 offline symbolic dispatch support simulation.
        </p>
      </header>

      <section
        aria-label="This is a simulation"
        style={{
          padding: 18,
          borderInlineStart: '3px solid var(--brass-500)',
          background: 'var(--paper)',
          borderTop: '1px solid var(--hairline)',
          borderRight: '1px solid var(--hairline)',
          borderBottom: '1px solid var(--hairline)',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <span className="eyebrow">This is a simulation</span>
        <h2 style={{ fontSize: '1.25rem' }}>Educational Scope Only</h2>
        <p>
          Imdad uses synthetic 6-zone coordinates (RWP, SAD, SAT, CHK, ISB, ISO), fictional fleet
          identifiers, and deterministic symbolic IDRL policies. It holds no Rescue 1122 approval,
          medical triage certification, or connection to live emergency dispatch.
        </p>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 18, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Architecture &amp; Rules</span>
        <h2 style={{ fontSize: '1.375rem' }}>How IDRL &amp; Human-in-the-Loop Review Work</h2>
        <p>
          <strong>Symbolic Policy Evaluation (IDRL):</strong> Rules are sorted strictly by descending
          numeric priority. When facts match a rule condition, the engine aggregates requested unit
          capabilities, advisory action, urgency rank, and audit notes.
        </p>
        <p>
          <strong>ExecutionGate &amp; Operator Control:</strong> Policy output is always advisory
          (<code className="code-mono">suggest_dispatch</code>). Holds stay blocked on{' '}
          <code className="code-mono">UNCONFIRMED_PIN</code> until an operator confirms a simulated
          zone pin inside the Decision Slip pipeline. Once a unit is held, the operator explicitly
          reviews and approves it (<code className="code-mono">Approve suggested unit</code>). Holds
          expire after 120 simulated seconds, and unmet shortages escalate after 60 simulated seconds.
        </p>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 18, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Triage Scale</span>
        <h2 style={{ fontSize: '1.375rem' }}>Urgency Tags &amp; Meanings</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, max-content))', alignItems: 'center', gap: '8px 16px' }}>
            <div><UrgencyTag tone="high" label="Prompt review" wireCode="prompt_review" /></div>
            <span>High-priority symbolic rule output (injuries, entrapment, fire, or mass-casualty threshold).</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, max-content))', alignItems: 'center', gap: '8px 16px' }}>
            <div><UrgencyTag tone="standard" label="Standard review" wireCode="standard_review" /></div>
            <span>Routine symbolic triage output without escalated hazards.</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, max-content))', alignItems: 'center', gap: '8px 16px' }}>
            <div><UrgencyTag tone="unknown" label="Unknown / Clarify" wireCode="unknown" /></div>
            <span>Fallback when facts are insufficient or fire hazard was denied without secondary collision/medical tags.</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, max-content))', alignItems: 'center', gap: '8px 16px' }}>
            <div><UrgencyTag tone="critical" label="Escalated alert" /></div>
            <span>Active simulation deadline expiry (HOLD_EXPIRED), 60 s shortage escalation (SHORTAGE), or POLICY_CONFLICT.</span>
          </div>
        </div>
      </section>

      <section>
        <span className="eyebrow">Keyboard</span>
        <p style={{ marginTop: 6 }}>
          Press <Kbd>Ctrl/Cmd</Kbd> + <Kbd>K</Kbd> for the Command Palette, <Kbd>J</Kbd> /{' '}
          <Kbd>K</Kbd> to step through queued cases, or <Kbd>?</Kbd> for all shortcuts.
        </p>
      </section>
    </div>
  );
}
