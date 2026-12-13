import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AmbulanceIcon,
  FireTruckIcon,
  RescueRingIcon,
} from '../../components/icons/Icons';
import { Button, Modal, StatusLamp } from '../../components/ui';
import { deriveCasePipeline } from '../../lib/pipeline';
import type { Binding, Capability, CaseSnapshot, Trace } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import { PipelineTrack } from './PipelineTrack';

function CapabilityIconInline({ cap }: { cap: Capability }) {
  switch (cap) {
    case 'ambulance':
      return <AmbulanceIcon size={16} style={{ color: 'var(--brand)', verticalAlign: 'text-bottom' }} />;
    case 'fire':
      return <FireTruckIcon size={16} style={{ color: 'var(--urgency-high)', verticalAlign: 'text-bottom' }} />;
    case 'rescue':
      return <RescueRingIcon size={16} style={{ color: 'var(--urgency-info)', verticalAlign: 'text-bottom' }} />;
  }
}

export function DecisionSlip({
  selectedCase,
  bindings,
  traces,
  simNow,
  connected,
  busyAction,
  onConfirmPin,
  onApproveBinding,
  onRetryCase,
  onCloseCase,
}: {
  selectedCase: CaseSnapshot;
  bindings: readonly Binding[];
  traces: readonly Trace[];
  simNow: number;
  connected: boolean;
  busyAction: string | null;
  onConfirmPin: (caseId: string, zoneId: string) => Promise<void>;
  onApproveBinding: (caseId: string, bindingId: string, expectedGeneration: number) => Promise<void>;
  onRetryCase: (caseId: string) => Promise<void>;
  onCloseCase: (caseId: string) => Promise<void>;
}) {
  const { strings } = useSettings();
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  const steps = useMemo(
    () => deriveCasePipeline(selectedCase, bindings, traces),
    [selectedCase, bindings, traces],
  );

  const caseBindings = bindings.filter((b) => b.caseId === selectedCase.caseId);
  const assignedBindings = caseBindings.filter((b) => b.stage === 'assigned');

  const resourcesText = (() => {
    const res = selectedCase.decision?.resources ?? [];
    if (res.length === 0) return 'No unit capabilities requested (clarification or manual review).';
    const labels = res.map((r) =>
      r === 'ambulance' ? '1 ambulance' : r === 'fire' ? '1 fire unit' : '1 rescue unit',
    );
    return `Suggested: ${labels.join(', ')}. Waiting for operator review.`;
  })();

  return (
    <section className="plate-slip decision-slip" aria-label="Decision Slip">
      <div className="slip-head">
        <div>
          <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
            SLIP {selectedCase.caseId} r{selectedCase.revision}
          </div>
          <h2 style={{ fontSize: '1.375rem', marginTop: 2 }}>Suggested dispatch</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', marginTop: 2 }}>
            {strings.suggestedBlockLabel}
          </p>
        </div>

        {selectedCase.phase !== 'closed' && (
          <Button
            variant="danger-text"
            size="sm"
            disabled={!connected || busyAction !== null}
            onClick={() => setConfirmCloseOpen(true)}
          >
            Close case
          </Button>
        )}
      </div>

      {/* Plain-sentence suggested resources + capability glyphs */}
      {selectedCase.decision && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {selectedCase.decision.resources.map((cap) => (
              <span key={cap} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <CapabilityIconInline cap={cap} />
              </span>
            ))}
            <strong style={{ color: 'var(--ink)', fontSize: '1rem' }}>{resourcesText}</strong>
          </div>

          {selectedCase.decision.notes.length > 0 && (
            <ul
              style={{
                margin: 0,
                paddingInlineStart: 18,
                color: 'var(--ink-body)',
                fontSize: '0.9375rem',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              {selectedCase.decision.notes.map((n, idx) => (
                <li key={idx}>{n}</li>
              ))}
            </ul>
          )}

          {/* Triggered rules as plain mono links separated by thin dividers, never pills */}
          <div className="rule-link-row">
            <span className="eyebrow" style={{ marginInlineEnd: 4 }}>
              Triggered rules
            </span>
            {selectedCase.decision.rules.length === 0 ? (
              <span style={{ color: 'var(--ink-muted)' }}>None (default fallback)</span>
            ) : (
              selectedCase.decision.rules.map((r, i) => (
                <Fragment key={r}>
                  {i > 0 && <span className="rule-divider">/</span>}
                  <Link
                    to={`/policy?rule=${encodeURIComponent(r)}`}
                    className="rule-link-item"
                    title={`Inspect rule ${r} in Policy Editor`}
                  >
                    {r}
                  </Link>
                </Fragment>
              ))
            )}
          </div>
        </div>
      )}

      {/* Operator-approved bindings readout */}
      {assignedBindings.length > 0 && (
        <div
          style={{
            padding: '10px 12px',
            borderTop: '1px solid var(--hairline)',
            borderBottom: '1px solid var(--hairline)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          {assignedBindings.map((b) => (
            <StatusLamp
              key={b.id}
              tone="info"
              label={`ASSIGNED (SIM) ${b.unitId} (${b.capability}) ETA ${b.etaSeconds}s`}
            />
          ))}
        </div>
      )}

      {/* 5-step inline Pipeline Track resolving blockers where they occur */}
      <PipelineTrack
        steps={steps}
        selectedCase={selectedCase}
        bindings={bindings}
        simNow={simNow}
        connected={connected}
        busyAction={busyAction}
        onConfirmPin={onConfirmPin}
        onApproveBinding={onApproveBinding}
        onRetryCase={onRetryCase}
      />

      <Modal
        open={confirmCloseOpen}
        title={`Close Case ${selectedCase.caseId}`}
        onClose={() => setConfirmCloseOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmCloseOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={busyAction === `close:${selectedCase.caseId}`}
              onClick={() => {
                void onCloseCase(selectedCase.caseId).then(() => setConfirmCloseOpen(false));
              }}
            >
              Confirm close case
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-body)' }}>
          Closing case <strong className="mono">{selectedCase.caseId}</strong> marks it completed and
          releases any held or assigned unit bindings back to the simulated fleet.
        </p>
      </Modal>
    </section>
  );
}
