import { useEffect, useState } from 'react';
import { Button, Select, type SelectOption } from '../../components/ui';
import { SYNTHETIC_ZONES } from '../../lib/format';
import type { PipelineStep } from '../../lib/pipeline';
import type { Binding, CaseSnapshot } from '../../lib/schemas';

const ZONE_OPTIONS: ReadonlyArray<SelectOption> = Object.keys(SYNTHETIC_ZONES).map((z) => ({
  value: z,
  label: SYNTHETIC_ZONES[z]?.label ?? z,
}));

export function PipelineTrack({
  steps,
  selectedCase,
  bindings,
  simNow,
  connected,
  busyAction,
  onConfirmPin,
  onApproveBinding,
  onRetryCase,
}: {
  steps: readonly PipelineStep[];
  selectedCase: CaseSnapshot;
  bindings: readonly Binding[];
  simNow: number;
  connected: boolean;
  busyAction: string | null;
  onConfirmPin: (caseId: string, zoneId: string) => Promise<void>;
  onApproveBinding: (caseId: string, bindingId: string, expectedGeneration: number) => Promise<void>;
  onRetryCase: (caseId: string) => Promise<void>;
}) {
  const [pinZone, setPinZone] = useState(selectedCase.pin?.zoneId ?? 'RWP');

  useEffect(() => {
    setPinZone(selectedCase.pin?.zoneId ?? 'RWP');
  }, [selectedCase.caseId, selectedCase.pin?.zoneId]);

  const heldBindings = bindings.filter(
    (b) => b.caseId === selectedCase.caseId && b.stage === 'held',
  );

  return (
    <div id="pipeline-track" className="pipeline-track" aria-label="Case decision pipeline">
      <div className="eyebrow" style={{ marginBottom: 10 }}>
        Decision Pipeline
      </div>

      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        const nodeClass =
          step.status === 'done'
            ? 'is-done'
            : step.status === 'blocked'
              ? 'is-blocked'
              : step.status === 'active'
                ? 'is-active'
                : '';

        return (
          <div key={step.id} className="pipe-step">
            <div className="pipe-rail" aria-hidden="true">
              <span className={`pipe-node ${nodeClass}`} />
              {!isLast && <span className={`pipe-connector ${step.status === 'done' ? 'is-done' : ''}`} />}
            </div>

            <div className="pipe-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '0.9375rem', color: 'var(--ink)' }}>{step.label}</strong>
                <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
                  {step.status}
                </span>
              </div>

              {step.status === 'blocked' && (
                <div className="pipe-blocker-inline" role="status">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {step.blockerCode && (
                      <strong className="mono" style={{ fontSize: '0.875rem' }}>
                        {step.blockerCode}
                      </strong>
                    )}
                    <span>{step.detail}</span>
                  </div>

                  {/* Resolve UNCONFIRMED_PIN inline right at the blocked Pin step */}
                  {step.id === 'pin' && selectedCase.phase !== 'closed' && (
                    <div
                      id="inline-pin-resolver"
                      style={{ display: 'flex', alignItems: 'flex-end', gap: 10, flexWrap: 'wrap' }}
                    >
                      <Select
                        label="Target Zone"
                        value={pinZone}
                        options={ZONE_OPTIONS}
                        disabled={!connected}
                        onChange={setPinZone}
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={!connected || busyAction !== null}
                        loading={busyAction === `pin:${selectedCase.caseId}`}
                        onClick={() => void onConfirmPin(selectedCase.caseId, pinZone)}
                      >
                        Confirm simulated pin
                      </Button>
                    </div>
                  )}

                  {/* Resolve HOLD_EXPIRED inline right at blocked Suggestion step */}
                  {step.id === 'suggestion' && selectedCase.phase === 'paused' && (
                    <div>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={!connected || busyAction !== null}
                        loading={busyAction === `retry:${selectedCase.caseId}`}
                        onClick={() => void onRetryCase(selectedCase.caseId)}
                      >
                        Retry case
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {step.status !== 'blocked' && (
                <div style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>{step.detail}</div>
              )}

              {/* Also allow confirming/updating pin inline on Pin step when pending (e.g. non-dispatch) */}
              {step.id === 'pin' && step.status === 'pending' && selectedCase.phase !== 'closed' && (
                <div
                  id="inline-pin-resolver"
                  style={{ display: 'flex', alignItems: 'flex-end', gap: 10, flexWrap: 'wrap', marginTop: 4 }}
                >
                  <Select
                    ariaLabel="Simulated pin zone"
                    value={pinZone}
                    options={ZONE_OPTIONS}
                    disabled={!connected}
                    onChange={setPinZone}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!connected || busyAction !== null}
                    loading={busyAction === `pin:${selectedCase.caseId}`}
                    onClick={() => void onConfirmPin(selectedCase.caseId, pinZone)}
                  >
                    Confirm simulated pin
                  </Button>
                </div>
              )}

              {/* Inline Operator Review actions for held units */}
              {step.id === 'review' && step.status === 'active' && heldBindings.length > 0 && (
                <div className="pipe-action-inline">
                  {heldBindings.map((b) => {
                    const rem = b.expiresAt !== null ? Math.max(0, b.expiresAt - simNow) : null;
                    return (
                      <div
                        key={b.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div className="mono" style={{ fontSize: '0.875rem', color: 'var(--ink)' }}>
                          <strong>{b.unitId}</strong> ({b.capability}) · synthetic ETA {b.etaSeconds} s
                          {rem !== null ? ` · hold expires in ${rem} s` : ''}
                        </div>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={!connected || busyAction !== null}
                          loading={busyAction === `approve:${b.id}`}
                          onClick={() =>
                            void onApproveBinding(selectedCase.caseId, b.id, selectedCase.generation)
                          }
                        >
                          Approve suggested unit
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
