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
  InlineHelp,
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
          <span className="eyebrow">Design system reference</span>
          <h1 style={{ fontSize: '2.25rem', marginTop: 4 }}>Margalla Morning Styleguide</h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
            Identity, urgency labels, status lamps, inline plain-English help, and hairline layout primitives.
          </p>
        </div>
        <span className="sim-mark">Simulation only</span>
      </header>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 20, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Identity &amp; meaningful icons</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}>
          <div style={{ padding: '10px 16px', background: 'var(--green-900)', borderRadius: 'var(--radius-control)' }}>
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
        <span className="eyebrow">Single Tag Style (UrgencyTag) &amp; StatusLamp</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <UrgencyTag tone="critical" label="Needs attention now" />
          <UrgencyTag tone="high" label="Needs your review soon" />
          <UrgencyTag tone="standard" label="Review when ready" />
          <UrgencyTag tone="unknown" label="Not enough detail yet" />
          <UrgencyTag tone="info" label="Approved (simulated)" />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center' }}>
          <StatusLamp tone="standard" label="Available" />
          <StatusLamp tone="high" label="Reserved for C1" />
          <StatusLamp tone="info" label="Approved" />
          <StatusLamp tone="unknown" label="Offline" />
          <StatusLamp tone="critical" label="Waiting for a location" />
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 20, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Controls &amp; Inline Plain-English Help</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <Button variant="primary">Primary Action</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="danger-text">Close case</Button>
          <Button variant="primary" loading>Saving</Button>
          <Button variant="secondary" disabled>Disabled</Button>
          <InlineHelp
            term="Reserved for you"
            explanation="The system holds this unit for 2 minutes so no other report takes it while you decide."
            example="Example: RWP-A1 reserved for C1."
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'end' }}>
          <Input label="Run name" mono defaultValue="demo1" />
          <Select
            label="Area select"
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
              { value: 'a', label: 'Active', count: 1 },
              { value: 'b', label: 'Closed', count: 0 },
              { value: 'c', label: 'All', count: 1 },
            ]}
            onChange={setSeg}
          />
          <Switch checked={sw} onChange={setSw} label="Setting toggle" />
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <span className="eyebrow">Definition List, Empty, Error &amp; Kbd</span>
        <DefinitionList
          items={[
            { key: 'place', label: 'Place', value: 'Not provided', missing: true, missingNote: 'Pick a zone before reserving units.' },
            { key: 'hazards', label: 'Hazards', value: 'Fire reported, trapped people reported' },
          ]}
        />
        <EmptyState title="No case yet" description="Start a scenario to watch Imdad suggest units." />
        <ErrorState title="Connection error" message="Simulation server could not be reached." details="HTTP 503" />
        <div>
          <Kbd>Ctrl / Cmd + K</Kbd>
        </div>
      </section>
    </div>
  );
}
