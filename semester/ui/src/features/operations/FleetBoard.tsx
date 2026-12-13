import { useMemo, useState } from 'react';
import {
  AmbulanceIcon,
  FireTruckIcon,
  RescueRingIcon,
} from '../../components/icons/Icons';
import { Button, Modal, StatusLamp } from '../../components/ui';
import type { Binding, Capability, UnitSnapshot, UnitStatus } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import { useSim } from '../../lib/simStore';

function CapabilityGlyph({ capability }: { capability: Capability }) {
  switch (capability) {
    case 'ambulance':
      return <AmbulanceIcon size={16} style={{ color: 'var(--brand)', flexShrink: 0 }} />;
    case 'fire':
      return <FireTruckIcon size={16} style={{ color: 'var(--urgency-high)', flexShrink: 0 }} />;
    case 'rescue':
      return <RescueRingIcon size={16} style={{ color: 'var(--urgency-info)', flexShrink: 0 }} />;
  }
}

function renderUnitLamp(status: UnitStatus) {
  switch (status) {
    case 'available':
      return <StatusLamp tone="standard" label="AVAILABLE" />;
    case 'held':
      return <StatusLamp tone="high" label="HELD" />;
    case 'assigned':
      return <StatusLamp tone="info" label="ASSIGNED" />;
    case 'unavailable':
      return <StatusLamp tone="unknown" label="OFFLINE" />;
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

  const availCount = units.filter((u) => u.status === 'available').length;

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
      const binding = bindings.find((b) => b.unitId === u.id);
      setConfirmUnit({ unit: u, boundCaseId: binding?.caseId ?? 'active case' });
      return;
    }
    void toggleUnitAvailability(u.id, nextServiceable);
  };

  return (
    <section className="right-half" aria-label="Simulated fleet">
      <div className="rail-sticky-head">
        <div className="rail-head-top">
          <div>
            <span className="eyebrow">Roster</span>
            <h2 style={{ fontSize: '1.25rem' }}>{strings.fleetTitle}</h2>
          </div>
          <span className="mono" style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--ink)' }}>
            {availCount} / {units.length} avail
          </span>
        </div>
      </div>

      <div className="rail-scroll">
        {grouped.map(([zoneId, zoneUnits]) => (
          <div key={zoneId}>
            <div className="zone-mini-head">{zoneId}</div>
            {zoneUnits.map((u) => (
              <div
                key={u.id}
                className={`fleet-row ${u.status === 'unavailable' ? 'pattern-offline' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                  <CapabilityGlyph capability={u.capability} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span className="mono" style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink)' }}>
                      {u.id}
                    </span>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
                      {u.capability}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {renderUnitLamp(u.status)}
                  <button
                    type="button"
                    className="text-action-btn"
                    disabled={!connected || busyAction === `avail:${u.id}`}
                    onClick={() => handleToggle(u)}
                  >
                    {u.serviceable ? 'Set offline' : 'Set online'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      <Modal
        open={confirmUnit !== null}
        title={`Set ${confirmUnit?.unit.id ?? 'unit'} offline`}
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
              Confirm set offline
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-body)' }}>
          Unit <strong className="mono">{confirmUnit?.unit.id}</strong> is currently{' '}
          <strong>{confirmUnit?.unit.status}</strong> on case{' '}
          <strong className="mono">{confirmUnit?.boundCaseId}</strong>. Setting it offline releases
          its active binding and triggers deterministic failover routing if another eligible unit exists.
        </p>
      </Modal>
    </section>
  );
}
