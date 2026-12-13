import { useMemo, useState } from 'react';
import { Button, Drawer, Modal, StatusLamp } from '../../components/ui';
import { capabilityWord, plainUnitStatus } from '../../lib/plain';
import type { Binding, UnitSnapshot } from '../../lib/schemas';
import { useSim } from '../../lib/simStore';
import { zoneLabel } from '../map/zone-centers';

export function UnitsDrawer({
  open,
  onClose,
  units,
  bindings,
  connected,
}: {
  open: boolean;
  onClose: () => void;
  units: readonly UnitSnapshot[];
  bindings: readonly Binding[];
  connected: boolean;
}) {
  const { busyAction, toggleUnitAvailability } = useSim();
  const [confirmUnit, setConfirmUnit] = useState<{ unit: UnitSnapshot; boundCase: string | null } | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<string, UnitSnapshot[]>();
    for (const u of units) {
      if (!map.has(u.homeZone)) map.set(u.homeZone, []);
      map.get(u.homeZone)!.push(u);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [units]);

  const availableCount = units.filter((u) => u.status === 'available' && u.serviceable).length;

  const handleToggleClick = (unit: UnitSnapshot) => {
    if (unit.serviceable) {
      const bound = bindings.find((b) => b.unitId === unit.id);
      if (bound || unit.status === 'held' || unit.status === 'assigned') {
        setConfirmUnit({ unit, boundCase: bound?.caseId ?? null });
        return;
      }
      void toggleUnitAvailability(unit.id, false);
    } else {
      void toggleUnitAvailability(unit.id, true);
    }
  };

  return (
    <>
      <Drawer open={open} title={`Units (${availableCount} of ${units.length} available)`} onClose={onClose}>
        <p style={{ fontSize: '0.9375rem', color: 'var(--ink-muted)' }}>
          Fictional units used by the simulation. Taking a reserved unit offline cancels its hold and triggers a backup search.
        </p>

        {grouped.map(([zone, list]) => (
          <div key={zone}>
            <div className="unit-drawer-zone">Area {zoneLabel(zone)}</div>
            {list.map((u) => {
              const st = plainUnitStatus(u, bindings);
              return (
                <div
                  key={u.id}
                  className={`unit-drawer-row ${!u.serviceable ? 'pattern-offline' : ''}`.trim()}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <div>
                      <strong className="mono">{u.id}</strong>{' '}
                      <span style={{ color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
                        {capabilityWord(u.capability)}
                      </span>
                    </div>
                    <StatusLamp tone={st.tone} label={st.label} />
                  </div>

                  <button
                    type="button"
                    className="text-action-btn"
                    disabled={!connected || busyAction !== null}
                    onClick={() => handleToggleClick(u)}
                  >
                    {u.serviceable ? 'Take offline' : 'Bring online'}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </Drawer>

      <Modal
        open={confirmUnit !== null}
        title={`Take ${confirmUnit?.unit.id ?? ''} offline?`}
        onClose={() => setConfirmUnit(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmUnit(null)}>
              Keep online
            </Button>
            <Button
              variant="danger"
              loading={Boolean(confirmUnit && busyAction === `avail:${confirmUnit.unit.id}`)}
              onClick={async () => {
                if (!confirmUnit) return;
                const uid = confirmUnit.unit.id;
                setConfirmUnit(null);
                await toggleUnitAvailability(uid, false);
              }}
            >
              Take offline
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-body)' }}>
          Unit <strong className="mono">{confirmUnit?.unit.id}</strong> is currently reserved for{' '}
          <strong className="mono">{confirmUnit?.boundCase ?? 'an active case'}</strong>. Taking it
          offline removes it from this case and asks the simulation to look for a backup unit.
        </p>
      </Modal>
    </>
  );
}
