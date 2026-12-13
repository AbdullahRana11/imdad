import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  CodeFileIcon,
  PinIcon,
  RewindIcon,
  ShieldIcon,
} from '../../components/icons/Icons';
import {
  Button,
  Card,
  DataTable,
  Modal,
  Select,
  StatusChip,
  Tooltip,
  UrgencyChip,
  type ColumnDef,
  type SelectOption,
} from '../../components/ui';
import {
  formatActionLabel,
  phaseMeta,
  SYNTHETIC_ZONES,
  urgencyMeta,
} from '../../lib/format';
import type { Binding, Candidate, CaseSnapshot, UnitSnapshot } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import { useSim } from '../../lib/simStore';
import { ZoneSchematicGraph } from './ZoneSchematicGraph';

const ZONE_OPTIONS: ReadonlyArray<SelectOption> = Object.keys(SYNTHETIC_ZONES).map((z) => ({
  value: z,
  label: SYNTHETIC_ZONES[z]?.label ?? z,
}));

interface CandidateRow extends Candidate {
  rowKey: string;
}

const CANDIDATE_COLUMNS: ReadonlyArray<ColumnDef<CandidateRow>> = [
  {
    key: 'capability',
    header: 'Capability',
    sortValue: (r) => r.capability,
    render: (r) => <span style={{ fontWeight: 600 }}>{r.capability}</span>,
  },
  {
    key: 'unitId',
    header: 'Unit',
    sortValue: (r) => r.unitId,
    render: (r) => <span className="mono">{r.unitId}</span>,
  },
  {
    key: 'homeZone',
    header: 'Home',
    sortValue: (r) => r.homeZone,
    render: (r) => <span className="mono">{r.homeZone}</span>,
  },
  {
    key: 'etaSeconds',
    header: 'Synthetic ETA',
    align: 'end',
    sortValue: (r) => r.etaSeconds,
    render: (r) => <span className="mono">{r.etaSeconds > 0 ? `${r.etaSeconds} s` : '-'}</span>,
  },
  {
    key: 'eligible',
    header: 'Eligibility',
    sortValue: (r) => (r.eligible ? '0' : r.exclusionReason ?? 'EXCLUDED'),
    render: (r) =>
      r.eligible ? (
        <StatusChip compact tone="standard" label="Eligible" />
      ) : (
        <StatusChip compact tone="unknown" label={r.exclusionReason || 'Excluded'} />
      ),
  },
];

export function CaseDetail({
  selectedCase,
  units,
  bindings,
  simNow,
  connected,
}: {
  selectedCase: CaseSnapshot | null;
  units: readonly UnitSnapshot[];
  bindings: readonly Binding[];
  simNow: number;
  connected: boolean;
}) {
  const { strings } = useSettings();
  const {
    busyAction,
    loadScenario,
    confirmPin,
    approveBinding,
    retryCase,
    closeCase,
  } = useSim();

  const [pinZone, setPinZone] = useState<string>('RWP');
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  useEffect(() => {
    if (selectedCase?.pin?.zoneId) {
      setPinZone(selectedCase.pin.zoneId);
    } else {
      setPinZone('RWP');
    }
  }, [selectedCase?.caseId, selectedCase?.pin?.zoneId]);

  if (!selectedCase) {
    return (
      <Card variant="panel" className="ops-col-center" style={{ padding: 28, justifyContent: 'center' }}>
        <div style={{ maxWidth: 620, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <ZoneSchematicGraph units={units} compact />

          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h1 style={{ fontSize: 'var(--text-2xl)' }}>{strings.noCaseSelected}</h1>
            <p style={{ color: 'var(--ink-muted)', fontSize: 'var(--text-md)' }}>
              {strings.emptyCaseGuidance}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
            <Button
              variant="primary"
              disabled={!connected || busyAction !== null}
              loading={busyAction === 'scenario:compound'}
              onClick={() => void loadScenario('compound')}
            >
              {strings.loadCompound}
            </Button>
            <Button
              variant="secondary"
              disabled={!connected || busyAction !== null}
              loading={busyAction === 'scenario:threshold'}
              onClick={() => void loadScenario('threshold')}
            >
              {strings.loadThreshold}
            </Button>
            <Button
              variant="secondary"
              disabled={!connected || busyAction !== null}
              loading={busyAction === 'scenario:contention'}
              onClick={() => void loadScenario('contention')}
            >
              {strings.loadContention}
            </Button>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-card)',
              background: 'var(--surface-subtle)',
              border: '1px solid var(--hairline)',
              fontSize: 'var(--text-sm)',
              color: 'var(--ink-body)',
              textAlign: 'center',
            }}
          >
            <strong>Python facts bridge:</strong> run{' '}
            <code className="mono">python -m semester.bridge.produce --scenario urdu</code> to stream a bilingual incident offline.
          </div>
        </div>
      </Card>
    );
  }

  const urg = urgencyMeta(
    selectedCase.decision?.urgency,
    selectedCase.phase,
    selectedCase.alerts.length > 0,
  );
  const ph = phaseMeta(selectedCase.phase);
  const caseBindings = bindings.filter((b) => b.caseId === selectedCase.caseId);

  const candidateRows: CandidateRow[] = Object.entries(selectedCase.candidates).flatMap(
    ([cap, list]) =>
      list.map((c) => ({
        ...c,
        rowKey: `${cap}:${c.unitId}`,
      })),
  );

  return (
    <Card variant="panel" className="ops-col-center" style={{ padding: 24, gap: 20 }}>
      {/* Hero Case Header */}
      <header className="hero-header">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="hero-case-title">Case {selectedCase.caseId}</h1>
            <StatusChip tone={ph.tone} label={ph.label} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', color: 'var(--ink-muted)', fontSize: 'var(--text-sm)' }}>
            <span className="mono">rev {selectedCase.revision} / gen {selectedCase.generation}</span>
            <span className="mono">opened seq {selectedCase.openedSeq}</span>
            <span>{formatActionLabel(selectedCase.decision?.action)}</span>
          </div>
        </div>

        <Tooltip text={urg.explanation}>
          <span tabIndex={0}>
            <UrgencyChip
              tone={urg.tone}
              label={urg.label}
              wireCode={urg.wire}
              attentionOnce={selectedCase.alerts.length > 0 && selectedCase.phase !== 'closed'}
            />
          </span>
        </Tooltip>
      </header>

      {/* Suggested Dispatch & Human-in-the-loop Review */}
      <section className="suggested-box" aria-label="Suggested dispatch and operator controls">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldIcon size={20} style={{ color: 'var(--brand)' }} />
            <h2 style={{ fontSize: 'var(--text-lg)' }}>Suggested Dispatch</h2>
          </div>
          <span
            style={{
              fontSize: 'var(--text-sm)',
              fontWeight: 700,
              color: 'var(--urgency-standard-ink)',
            }}
          >
            {strings.suggestedBlockLabel}
          </span>
        </div>

        {selectedCase.decision ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 'var(--text-base)' }}>
              <div>
                <strong>Suggested resources:</strong>{' '}
                {selectedCase.decision.resources.length > 0
                  ? selectedCase.decision.resources.join(', ')
                  : 'None (review or clarification only)'}
              </div>
              {selectedCase.missingCapabilities.length > 0 && (
                <div style={{ color: 'var(--urgency-critical-ink)', fontWeight: 700 }}>
                  Shortage (unmet): {selectedCase.missingCapabilities.join(', ')}
                </div>
              )}
            </div>

            {selectedCase.decision.notes.length > 0 && (
              <ul style={{ margin: 0, paddingInlineStart: 20, color: 'var(--ink-body)', fontSize: 'var(--text-sm)' }}>
                {selectedCase.decision.notes.map((n, idx) => (
                  <li key={idx}>{n}</li>
                ))}
              </ul>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--ink-muted)' }}>
                Triggered rules:
              </span>
              {selectedCase.decision.rules.length === 0 ? (
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>No rule matched (default clarify)</span>
              ) : (
                selectedCase.decision.rules.map((ruleName) => (
                  <Link
                    key={ruleName}
                    to={`/policy?rule=${encodeURIComponent(ruleName)}`}
                    className="btn btn-secondary btn-sm mono"
                    style={{ minHeight: 34 }}
                  >
                    <CodeFileIcon size={14} />
                    <span>{ruleName}</span>
                  </Link>
                ))
              )}
            </div>
          </div>
        ) : (
          <p style={{ color: 'var(--ink-muted)' }}>Awaiting symbolic policy evaluation.</p>
        )}

        {/* Active Holds & Operator Approvals */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {caseBindings.length === 0 ? (
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
              No active suggested unit holds or operator-approved bindings on this case.
            </p>
          ) : (
            caseBindings.map((b) => {
              const remSec = b.expiresAt !== null ? Math.max(0, b.expiresAt - simNow) : null;
              return (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-control)',
                    background: 'var(--surface)',
                    border: '1px solid var(--hairline-strong)',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong className="mono" style={{ fontSize: 'var(--text-base)' }}>
                        {b.unitId}
                      </strong>
                      <span>({b.capability})</span>
                      <StatusChip
                        compact
                        tone={b.stage === 'assigned' ? 'info' : 'standard'}
                        label={b.stage === 'assigned' ? 'Approved (sim)' : 'Suggested hold'}
                      />
                    </div>
                    <span className="mono" style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
                      binding {b.id} · synthetic ETA {b.etaSeconds} s
                      {remSec !== null ? ` · hold expires in ${remSec} s` : ''}
                    </span>
                  </div>

                  {b.stage === 'held' && (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={!connected || busyAction !== null}
                      loading={busyAction === `approve:${b.id}`}
                      icon={<CheckIcon size={15} />}
                      onClick={() => void approveBinding(selectedCase.caseId, b.id, selectedCase.generation)}
                    >
                      Approve Suggested Unit
                    </Button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Explicit Operator Case Actions */}
        {selectedCase.phase !== 'closed' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}>
            {selectedCase.phase === 'paused' && (
              <Button
                variant="secondary"
                size="sm"
                disabled={!connected || busyAction !== null}
                loading={busyAction === `retry:${selectedCase.caseId}`}
                icon={<RewindIcon size={15} />}
                onClick={() => void retryCase(selectedCase.caseId)}
              >
                Retry Case
              </Button>
            )}
            <Button
              variant="danger"
              size="sm"
              disabled={!connected || busyAction !== null}
              icon={<AlertIcon size={15} />}
              onClick={() => setConfirmCloseOpen(true)}
            >
              Close Case
            </Button>
          </div>
        )}
      </section>

      {/* Facts & Evidence */}
      <section aria-label="Normalized facts and evidence" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ fontSize: 'var(--text-lg)' }}>Normalized Facts &amp; Evidence</h2>
        <div className="facts-grid">
          <div className="fact-cell">
            <span className="fact-label">Place</span>
            <span dir="auto" className="urdu-text" style={{ fontWeight: 600, color: 'var(--ink)' }}>
              {selectedCase.facts.placeText || 'Not specified'}
            </span>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Tags</span>
            <span>{selectedCase.facts.tags.join(', ') || 'none'}</span>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Affected Persons</span>
            <span className="mono">{selectedCase.facts.affected ?? 'unknown'}</span>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Hazards</span>
            <span className="mono" style={{ fontSize: 'var(--text-sm)' }}>
              inj={selectedCase.facts.hazards.injury}, fire={selectedCase.facts.hazards.fire}, trap={selectedCase.facts.hazards.trapped}
            </span>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Evidence Fields</span>
            <span className="mono" style={{ fontSize: 'var(--text-sm)' }}>
              {selectedCase.facts.evidenceFields.join(', ') || 'none'}
            </span>
          </div>
          <div className="fact-cell">
            <span className="fact-label">Bridge Flags</span>
            <span className="mono" style={{ fontSize: 'var(--text-sm)' }}>
              {selectedCase.facts.flags.join(', ') || 'none'}
            </span>
          </div>
        </div>
      </section>

      {/* Simulated Location Pin & Zone Schematic */}
      <section aria-label="Simulated pin and zone schematic" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ fontSize: 'var(--text-lg)' }}>Simulated Pin &amp; Zone Schematic</h2>
        <ZoneSchematicGraph units={units} selectedCase={selectedCase} />
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <PinIcon size={17} style={{ color: 'var(--brand)' }} />
            <span className="mono" style={{ fontSize: 'var(--text-sm)' }}>
              {selectedCase.pin
                ? `Zone ${selectedCase.pin.zoneId} [${selectedCase.pin.lon.toFixed(4)}, ${selectedCase.pin.lat.toFixed(4)}] (${selectedCase.pin.confirmed ? 'CONFIRMED' : 'UNCONFIRMED'})`
                : 'No confirmed pin (holds blocked until confirmed)'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
            <Select
              ariaLabel="Simulated pin zone"
              value={pinZone}
              options={ZONE_OPTIONS}
              disabled={!connected || selectedCase.phase === 'closed'}
              onChange={setPinZone}
            />
            <Button
              variant="secondary"
              disabled={!connected || selectedCase.phase === 'closed' || busyAction !== null}
              loading={busyAction === `pin:${selectedCase.caseId}`}
              icon={<PinIcon size={15} />}
              onClick={() => void confirmPin(selectedCase.caseId, pinZone)}
            >
              Confirm Simulated Pin
            </Button>
          </div>
        </div>
      </section>

      {/* Ranked Candidates */}
      <section aria-label="Ranked candidates" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 'var(--text-lg)' }}>Ranked Routing Candidates</h2>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
            <ClockIcon size={14} style={{ verticalAlign: 'text-bottom', marginInlineEnd: 4 }} />
            Recursive component search
          </span>
        </div>

        {candidateRows.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', fontSize: 'var(--text-sm)' }}>
            No candidate routing run (confirmed pin and dispatch capability required).
          </p>
        ) : (
          <DataTable
            rows={candidateRows}
            columns={CANDIDATE_COLUMNS}
            rowKey={(r) => r.rowKey}
            caption="Ranked unit candidates for selected case"
          />
        )}
      </section>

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
                void closeCase(selectedCase.caseId).then(() => setConfirmCloseOpen(false));
              }}
            >
              Confirm Close Case
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-body)' }}>
          Closing <strong className="mono">{selectedCase.caseId}</strong> marks the case completed and releases any held or approved unit bindings back to the simulated fleet.
        </p>
      </Modal>
    </Card>
  );
}
