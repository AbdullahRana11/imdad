import { useState } from 'react';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Kbd,
  SegmentedControl,
  Select,
  Skeleton,
  StatusChip,
  Switch,
  UrgencyChip,
} from '../../components/ui';
import {
  AmbulanceIcon,
  FireTruckIcon,
  PinIcon,
  RescueRingIcon,
  SirenIcon,
} from '../../components/icons/Icons';

export default function StyleguidePage() {
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [sel, setSel] = useState<'rwp' | 'sad' | 'isb'>('rwp');
  const [sw, setSw] = useState(true);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 1200, width: '100%', margin: '0 auto' }}>
      <Card variant="panel" style={{ padding: 24 }}>
        <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: 6 }}>Calm Command Styleguide</h1>
        <p style={{ color: 'var(--ink-muted)' }}>
          Live reference of every semantic token, WCAG AAA urgency badge, form control, and surface state.
        </p>
      </Card>

      <Card variant="panel" style={{ padding: 20 }}>
        <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 14 }}>Urgency &amp; Unit Status Chips (Icon + Label + Color)</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <UrgencyChip tone="critical" label="Escalated alert" />
          <UrgencyChip tone="high" label="Prompt review" wireCode="prompt_review" />
          <UrgencyChip tone="standard" label="Standard review" wireCode="standard_review" />
          <UrgencyChip tone="unknown" label="Unknown / Clarify" wireCode="unknown" />
          <UrgencyChip tone="info" label="Approved (sim)" />
          <StatusChip tone="standard" label="Available" icon={<AmbulanceIcon size={15} />} />
          <StatusChip tone="info" label="Assigned (sim)" icon={<FireTruckIcon size={15} />} />
          <StatusChip tone="high" label="Suggested hold" icon={<RescueRingIcon size={15} />} />
          <StatusChip tone="unknown" label="Offline" className="pattern-offline" />
        </div>
      </Card>

      <Card variant="panel" style={{ padding: 20 }}>
        <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 14 }}>Buttons &amp; Controls</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <Button variant="primary">Primary Action</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="primary" loading>Loading</Button>
          <Button variant="secondary" disabled>Disabled</Button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'end' }}>
          <Input label="Run ID Input" mono defaultValue="demo1" />
          <Select
            label="Custom Zone Select"
            value={sel}
            options={[
              { value: 'rwp', label: 'RWP (Rawalpindi)' },
              { value: 'sad', label: 'SAD (Saddar)' },
              { value: 'isb', label: 'ISB (Islamabad)' },
            ]}
            onChange={setSel}
          />
          <div>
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
          </div>
          <Switch checked={sw} onChange={setSw} label="Unit Serviceable" />
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
        <Card variant="panel" style={{ padding: 20 }}>
          <EmptyState
            icon={<PinIcon size={28} />}
            title="Empty Panel Example"
            description="Calm guidance invites an operator action without alarming colors."
            actions={<Button variant="primary" size="sm">Load Fixture</Button>}
          />
        </Card>

        <Card variant="panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <ErrorState
            title="Stale Policy Conflict"
            message="Active policy changed externally before activation."
            details="HTTP 409 STALE_POLICY_HASH"
            onRetry={() => {}}
          />
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <SirenIcon size={18} />
            <Skeleton width="60%" height={16} />
            <Kbd>Ctrl+K</Kbd>
          </div>
        </Card>
      </div>
    </div>
  );
}
