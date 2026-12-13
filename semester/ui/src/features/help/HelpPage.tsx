import { Card, Kbd, UrgencyChip } from '../../components/ui';
import { AlertIcon, ShieldIcon } from '../../components/icons/Icons';

export default function HelpPage() {
  return (
    <div style={{ maxWidth: 940, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Card variant="panel" style={{ padding: 24, borderColor: 'var(--urgency-high)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <AlertIcon size={22} style={{ color: 'var(--urgency-high)' }} />
          <h1 style={{ fontSize: 'var(--text-2xl)' }}>Simulation Only Notice</h1>
        </div>
        <p style={{ color: 'var(--ink-body)' }}>
          Imdad (SE314) is an offline educational software engineering project demonstrating symbolic
          policy evaluation, abstract data types, and single-writer deterministic state transitions.
          It uses synthetic zones (RWP, SAD, SAT, CHK, ISB, ISO), fictional rosters, and simulated
          travel times. It has no Rescue 1122 certification, clinical validity, or connection to real
          emergency services.
        </p>
      </Card>

      <Card variant="panel" style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <ShieldIcon size={22} style={{ color: 'var(--brand)' }} />
          <h2 style={{ fontSize: 'var(--text-xl)' }}>What Imdad &amp; IDRL Do</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p>
            <strong>IDRL (Incident Dispatch Rule Language):</strong> A declarative rule language compiled
            into an immutable AST on the Java engine. Rules match validated incident tags, hazard
            statuses, affected counts, and flags, ordered strictly by descending numeric priority.
          </p>
          <p>
            <strong>Human-in-the-loop workflow:</strong> Rules only emit suggestions (such as{' '}
            <span className="mono">suggest_dispatch</span>). Before any unit moves from held to
            assigned, an operator must confirm the simulated location pin and explicitly approve the
            suggested unit binding.
          </p>
          <p>
            <strong>Logical clock &amp; deadlines:</strong> Held units expire after 120 simulated
            seconds without operator approval; waiting cases escalate with a shortage alert after 60
            simulated seconds without matching units.
          </p>
        </div>
      </Card>

      <Card variant="panel" style={{ padding: 24 }}>
        <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 12 }}>Urgency Levels &amp; Glossary</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <UrgencyChip tone="high" label="Prompt review" wireCode="prompt_review" />
            <span>Highest symbolic rule output when reported injuries, trapped victims, fire, or multi-casualty thresholds match.</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <UrgencyChip tone="standard" label="Standard review" wireCode="standard_review" />
            <span>Routine symbolic triage output for verified medical/collision calls without escalated hazards.</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <UrgencyChip tone="unknown" label="Unknown / Clarify" wireCode="unknown" />
            <span>Fallback when facts are insufficient or fire was denied without another active incident type.</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <UrgencyChip tone="critical" label="Escalated alert" />
            <span>Raised when an active shortage timer expires, policy conflicts occur, or manual review is paused.</span>
          </div>
        </div>
      </Card>

      <Card variant="panel" style={{ padding: 24 }}>
        <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 10 }}>Quick Keyboard Controls</h2>
        <p style={{ color: 'var(--ink-body)' }}>
          Press <Kbd>Ctrl/Cmd</Kbd> + <Kbd>K</Kbd> anywhere for the Command Palette, <Kbd>J</Kbd> /{' '}
          <Kbd>K</Kbd> to step through cases, or <Kbd>?</Kbd> to view all shortcuts.
        </p>
      </Card>
    </div>
  );
}
