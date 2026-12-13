import { useMemo, useState } from 'react';
import {
  AmbulanceIcon,
  FireTruckIcon,
  RescueRingIcon,
} from '../../components/icons/Icons';
import { Button, Card, Modal, StatusChip, Switch } from '../../components/ui';
import type { Binding, Capability, UnitSnapshot, UnitStatus } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import { useSim } from '../../lib/simStore';

function CapabilityGlyph({ capability }: { capability: Capability }) {
  switch (capability) {
    case 'ambulance':
      return <AmbulanceIcon size={17} style={{ color: 'var(--brand)' }} />;
    case 'fire':
      return <FireTruckIcon size={17} style={{ color: 'var(--urgency-high)' }} />;
    case 'rescue':
      return <RescueRingIcon size={17} style={{ color: 'var(--urgency-info)' }} />;
  }
}

function unitStatusBadge(status: UnitStatus) {
  switch (status) {
    case 'available':
      return <StatusChip compact tone="standard" label="Available" />;
    case 'held':
      return <StatusChip compact tone="high" label="Held" />;
    case 'assigned':
      return <StatusChip compact tone="info" label="Assigned (sim)" />;
    case 'unavailable':
      return <StatusChip compact tone="unknown" label="Offline" className="pattern-offline" />;
  }
}

export function FleetBoard({
  units,
  bindings,
  connected,
}: {
  units: readonly UnitSnapshot[];
  bindings: readonly Binding[];
  connected: boolean;
}) {
  const { strings } = useSettings();
  const { busyAction, toggleUnitAvailability } = useSim();
  const [confirmUnit, setConfirmUnit] = useState<{
    unit: UnitSnapshot;
    boundCaseId: string;
  } | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<string, UnitSnapshot[]>();
    for (const u of units) {
      const list = map.get(u.homeZone) ?? [];
      list.push(u);
      map.set(u.homeZone, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [units]);

  const handleToggle = (u: UnitSnapshot) => {
    const nextServiceable = !u.serviceable;
    if (!nextServiceable && (u.status === 'assigned' || u.status === 'held')) {
      const activeBinding = bindings.find((b) => b.unitId === u.id);
      setConfirmUnit({ unit: u, boundCaseId: activeBinding?.caseId ?? 'active case' });
      return;
    }
    void toggleUnitAvailability(u.id, nextServiceable);
  };

  return (
    <Card variant="panel" className="fleet-pane" style={{ padding: 0 }}>
      <div className="panel-sticky-head">
        <div className="panel-head-row">
          <h2>{strings.fleetTitle}</h2>
          <span className="mono" style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
            {units.filter((u) => u.status === 'available').length} / {units.length} avail
          </span>
        </div>
      </div>

      <div className="panel-scroll-body" style={{ gap: 14 }}>
        {grouped.map(([zoneId, zoneUnits]) => (
          <div key={zoneId}>
            <div className="zone-group-title">{zoneId}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {zoneUnits.map((u) => (
                <div
                  key={u.id}
                  className={`unit-tile ${u.status === 'unavailable' ? 'pattern-offline' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <CapabilityGlyph capability={u.capability} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span className="unit-code">{u.id}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                        {u.capability}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {unitStatusBadge(u.status)}
                    <Switch
                      checked={u.serviceable}
                      disabled={!connected || busyAction === `avail:${u.id}`}
                      label={u.serviceable ? 'Online' : 'Offline'}
                      onChange={() => handleToggle(u)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={confirmUnit !== null}
        title={`Set ${confirmUnit?.unit.id ?? 'unit'} Offline`}
        onClose={() => setConfirmUnit(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmUnit(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (confirmUnit) {
                  void toggleUnitAvailability(confirmUnit.unit.id, false).then(() =>
                    setConfirmUnit(null),
                  );
                }
              }}
            >
              Confirm Set Offline
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-body)' }}>
          Unit <strong className="mono">{confirmUnit?.unit.id}</strong> is currently{' '}
          <strong>{confirmUnit?.unit.status}</strong> on case{' '}
          <strong className="mono">{confirmUnit?.boundCaseId}</strong>. Setting it offline releases
          the binding and triggers deterministic failover routing if another eligible unit exists.
        </p>
      </Modal>
    </Card>
  );
}
