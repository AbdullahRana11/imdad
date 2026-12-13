import { useState } from 'react';
import {
  AmbulanceIcon,
  ClockIcon,
  FireTruckIcon,
  JournalIcon,
  PinIcon,
  RescueRingIcon,
  ShieldIcon,
} from '../../components/icons/Icons';
import { AlifDewLogo } from '../../components/icons/AlifDewLogo';
import {
  Button,
  DefinitionList,
  EmptyState,
  ErrorState,
  Input,
  Kbd,
  SegmentedControl,
  Select,
  StatusLamp,
  Switch,
  UrgencyTag,
} from '../../components/ui';

export default function StyleguidePage() {
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [sel, setSel] = useState<'RWP' | 'SAD' | 'ISB'>('RWP');
  const [sw, setSw] = useState(true);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28, maxWidth: 1120, width: '100%', margin: '0 auto' }}>
      <header style={{ paddingBottom: 16, borderBottom: '1px solid var(--hairline-strong)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span className="eyebrow">System Reference</span>
          <h1 style={{ fontSize: '2.25rem', marginTop: 4 }}>Field Instrument Styleguide</h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
            Identity, tokens, urgency tags, status lamps, pipeline states, and hairline layout primitives.
          </p>
        </div>
        <span className="brass-stamp">SIMULATION ONLY</span>
      </header>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 20, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Identity &amp; Meaningful Glyphs</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}>
          <div style={{ padding: '10px 16px', background: 'var(--pine-900)', borderRadius: 'var(--radius-control)' }}>
            <AlifDewLogo variant="onDark" size={28} />
          </div>
          <AlifDewLogo variant="onLight" size={28} />
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', color: 'var(--ink)' }}>
            <AmbulanceIcon />
            <FireTruckIcon />
            <RescueRingIcon />
            <PinIcon />
            <ClockIcon />
            <JournalIcon />
            <ShieldIcon />
          </div>
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 20, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Single Chip Style (UrgencyTag) &amp; StatusLamp</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <UrgencyTag tone="critical" label="Escalated alert" />
          <UrgencyTag tone="high" label="Prompt review" wireCode="prompt_review" />
          <UrgencyTag tone="standard" label="Standard review" wireCode="standard_review" />
          <UrgencyTag tone="unknown" label="Unknown / Clarify" wireCode="unknown" />
          <UrgencyTag tone="info" label="Info" />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center' }}>
          <StatusLamp tone="standard" label="AVAILABLE" />
          <StatusLamp tone="high" label="HELD" />
          <StatusLamp tone="info" label="ASSIGNED" />
          <StatusLamp tone="unknown" label="OFFLINE" />
          <StatusLamp tone="critical" label="BLOCKED: UNCONFIRMED_PIN" />
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 20, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Controls &amp; Form Primitives (4px radius)</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Button variant="primary">Primary Action</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="danger-text">Close Case (danger-text)</Button>
          <Button variant="primary" loading>Loading</Button>
          <Button variant="secondary" disabled>Disabled</Button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'end' }}>
          <Input label="Run ID Input" mono defaultValue="demo1" />
          <Select
            label="Custom Zone Select"
            value={sel}
            options={[
              { value: 'RWP', label: 'RWP' },
              { value: 'SAD', label: 'SAD' },
              { value: 'ISB', label: 'ISB' },
            ]}
            onChange={setSel}
          />
          <SegmentedControl
            ariaLabel="Sample filter"
            value={seg}
            options={[
              { value: 'a', label: 'Active', count: 3 },
              { value: 'b', label: 'Closed', count: 1 },
              { value: 'c', label: 'All', count: 4 },
            ]}
            onChange={setSeg}
          />
          <Switch checked={sw} onChange={setSw} label="Preference Toggle" />
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 20, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Pipeline Track States (Styleguide Specimen)</span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div style={{ borderTop: '2px solid var(--signal-500)', paddingTop: 8 }}>
            <StatusLamp tone="standard" label="1. FACTS READ (DONE)" />
          </div>
          <div style={{ borderTop: '2px solid var(--urgency-critical)', paddingTop: 8 }}>
            <StatusLamp tone="critical" label="2. PIN (UNCONFIRMED_PIN)" />
          </div>
          <div style={{ borderTop: '2px solid var(--urgency-high)', paddingTop: 8 }}>
            <StatusLamp tone="high" label="3. ROUTING (PENDING)" />
          </div>
          <div style={{ borderTop: '2px solid var(--urgency-info)', paddingTop: 8 }}>
            <StatusLamp tone="info" label="4. OPERATOR REVIEW (ACTIVE)" />
          </div>
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <span className="eyebrow">Hairline Definition List &amp; States</span>
        <DefinitionList
          items={[
            { key: 'place', label: 'Place', value: 'Murree Road' },
            { key: 'affected', label: 'Affected persons', value: 'Not specified', missing: true },
          ]}
        />
        <ErrorState
          title="Stale Policy Conflict"
          message="Active policy changed before activation."
          details="HTTP 409 STALE_POLICY_HASH"
          onRetry={() => {}}
        />
        <EmptyState
          title="Empty Region Specimen"
          description="Calm instructional empty state with direct trigger."
          actions={<Button variant="primary" size="sm">Load Compound</Button>}
        />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="eyebrow">Shortcut badge</span>
          <Kbd>Ctrl+K</Kbd>
        </div>
      </section>
    </div>
  );
}
