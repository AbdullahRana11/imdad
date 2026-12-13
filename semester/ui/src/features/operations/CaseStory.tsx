import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  CopyButton,
  DataTable,
  DefinitionList,
  InlineHelp,
  Modal,
  Select,
  StatusLamp,
  UrgencyTag,
  type ColumnDef,
  type DefinitionEntry,
  type SelectOption,
} from '../../components/ui';
import type { ScenarioName } from '../../lib/api';
import { formatShortHash, formatSimClock } from '../../lib/format';
import { formatStraightLine, haversineKm } from '../../lib/geo';
import {
  buildWhy,
  capabilitySentence,
  capabilityWord,
  caseHeadline,
  deriveNextAction,
  deriveProgress,
  formatRemaining,
  formatTravel,
  humanizeRule,
  plainPhase,
  plainTrace,
  plainUrgency,
  reviewNoteText,
  urgencyRankPlain,
} from '../../lib/plain';
import type { Binding, Candidate, CaseSnapshot, Trace, UnitSnapshot } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import { ZONE_CENTERS, zoneLabel, zoneLonLat } from '../map/zone-centers';

interface CandidateRow extends Candidate {
  rank: number;
  rowKey: string;
}

const CANDIDATE_COLUMNS: ReadonlyArray<ColumnDef<CandidateRow>> = [
  { key: 'rank', header: '#', sortValue: (r) => r.rank, render: (r) => <span className="mono">{r.rank}</span> },
  {
    key: 'unitId',
    header: 'Unit',
    sortValue: (r) => r.unitId,
    render: (r) => (
      <strong className="mono" style={{ whiteSpace: 'nowrap' }}>
        {r.unitId}
      </strong>
    ),
  },
  { key: 'homeZone', header: 'Area', sortValue: (r) => r.homeZone, render: (r) => <span className="mono">{r.homeZone}</span> },
  {
    key: 'etaSeconds',
    header: 'Simulated ETA',
    align: 'end',
    sortValue: (r) => r.etaSeconds,
    render: (r) => <span className="mono">{r.etaSeconds > 0 ? `${r.etaSeconds} s` : 'None'}</span>,
  },
  {
    key: 'eligible',
    header: 'Status',
    sortValue: (r) => (r.eligible ? '0' : r.exclusionReason ?? 'EXCLUDED'),
    render: (r) =>
      r.eligible ? (
        <StatusLamp tone="standard" label="Eligible" />
      ) : (
        <StatusLamp tone="unknown" label={r.exclusionReason || 'Excluded'} />
      ),
  },
];

const ZONE_OPTIONS: ReadonlyArray<SelectOption> = Object.keys(ZONE_CENTERS).map((code) => ({
  value: code,
  label:
    code === 'ISO'
      ? 'ISO (synthetic test zone, no map location)'
      : `${zoneLabel(code)} (simulated zone)`,
}));

export function CaseStory({
  cases,
  selectedCase,
  onSelectCase,
  units,
  bindings,
  traces,
  simNow,
  connected,
  busyAction,
  onLoadScenario,
  onConfirmPin,
  onApproveBinding,
  onRetryCase,
  onCloseCase,
  onOpenUnits,
  onStartTour,
}: {
  cases: readonly CaseSnapshot[];
  selectedCase: CaseSnapshot | null;
  onSelectCase: (id: string) => void;
  units: readonly UnitSnapshot[];
  bindings: readonly Binding[];
  traces: readonly Trace[];
  simNow: number;
  connected: boolean;
  busyAction: string | null;
  onLoadScenario: (name: ScenarioName) => Promise<void>;
  onConfirmPin: (caseId: string, zoneId: string) => Promise<void>;
  onApproveBinding: (caseId: string, bindingId: string, expectedGeneration: number) => Promise<void>;
  onRetryCase: (caseId: string) => Promise<void>;
  onCloseCase: (caseId: string) => Promise<void>;
  onOpenUnits: () => void;
  onStartTour: () => void;
}) {
  const { settings, strings } = useSettings();
  const isEngineer = settings.viewMode === 'engineer';

  const [caseFilter, setCaseFilter] = useState<'active' | 'closed' | 'all'>('active');
  const [pinZone, setPinZone] = useState(selectedCase?.pin?.zoneId ?? 'RWP');
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);

  useEffect(() => {
    setPinZone(selectedCase?.pin?.zoneId ?? 'RWP');
  }, [selectedCase?.caseId, selectedCase?.pin?.zoneId]);

  const sortedCases = useMemo(() => {
    return [...cases].sort((a, b) => {
      const ac = a.phase === 'closed' ? 1 : 0;
      const bc = b.phase === 'closed' ? 1 : 0;
      if (ac !== bc) return ac - bc;
      const ud = urgencyRankPlain(b.decision?.urgency) - urgencyRankPlain(a.decision?.urgency);
      if (ud !== 0) return ud;
      return a.openedSeq - b.openedSeq;
    });
  }, [cases]);

  const filteredCases = useMemo(() => {
    return sortedCases.filter((c) => {
      if (caseFilter === 'active') return c.phase !== 'closed';
      if (caseFilter === 'closed') return c.phase === 'closed';
      return true;
    });
  }, [sortedCases, caseFilter]);

  const activeCount = useMemo(() => cases.filter((c) => c.phase !== 'closed').length, [cases]);

  // J / K case stepping shortcut on Operations
  useEffect(() => {
    if (sortedCases.length <= 1) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key !== 'j' && e.key !== 'k') return;
      const idx = sortedCases.findIndex((c) => c.caseId === selectedCase?.caseId);
      const next =
        e.key === 'j'
          ? Math.min(sortedCases.length - 1, idx + 1)
          : Math.max(0, idx - 1);
      if (sortedCases[next]) onSelectCase(sortedCases[next]!.caseId);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sortedCases, selectedCase?.caseId, onSelectCase]);

  const switcherOptions: ReadonlyArray<SelectOption> = useMemo(() => {
    const list = filteredCases.length > 0 ? filteredCases : sortedCases;
    return list.map((c) => ({
      value: c.caseId,
      label: `${c.caseId} — ${caseHeadline(c)} (${plainUrgency(c.decision?.urgency, c.phase, c.alerts.length > 0).label})`,
    }));
  }, [filteredCases, sortedCases]);

  const recentTraces = useMemo(() => [...traces].slice(-3).reverse(), [traces]);

  return (
    <div className="ops-story-col">
      {/* Top Case Switcher when any cases exist */}
      {cases.length > 0 && (
        <div className="ops-story-switcher" aria-label="Case switcher">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 600, fontSize: '0.9375rem', color: 'var(--ink)' }}>
              {activeCount} active {activeCount === 1 ? 'case' : 'cases'}
              {cases.length > activeCount ? ` (${cases.length - activeCount} closed)` : ''}
            </span>
            {cases.some((c) => c.phase === 'closed') && (
              <div className="seg-control" role="group" aria-label="Filter cases">
                {(['active', 'closed', 'all'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="seg-btn"
                    aria-pressed={caseFilter === k}
                    onClick={() => setCaseFilter(k)}
                    style={{ minHeight: 30, padding: '3px 9px', fontSize: '0.8125rem' }}
                  >
                    {k === 'active' ? 'Active' : k === 'closed' ? 'Closed' : 'All'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {switcherOptions.length > 0 && (
            <Select
              ariaLabel="Switch case"
              value={selectedCase?.caseId ?? switcherOptions[0]!.value}
              options={switcherOptions}
              onChange={onSelectCase}
            />
          )}
        </div>
      )}

      {/* Main Story Body */}
      <div className="ops-story-body">
        {!selectedCase ? (
          /* Designed Empty State (Section 3.4) */
          <section aria-label="No case yet" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <span className="eyebrow">Ready</span>
              <h1 className="story-title" style={{ marginTop: 4 }}>
                {strings.noCaseSelected}
              </h1>
              <p style={{ marginTop: 10, color: 'var(--ink-body)', fontSize: '1.0625rem' }}>
                {strings.emptyCaseGuidance}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="scenario-pick-btn"
                disabled={!connected || busyAction !== null}
                onClick={() => void onLoadScenario('compound')}
              >
                <strong>{strings.loadCompound}</strong>
                <span style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
                  Starts 1 simulated report needing 1 ambulance, 1 fire unit and 1 rescue unit.
                </span>
              </button>

              <button
                type="button"
                className="scenario-pick-btn"
                disabled={!connected || busyAction !== null}
                onClick={() => void onLoadScenario('threshold')}
              >
                <strong>{strings.loadThreshold}</strong>
                <span style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
                  Starts 1 report mentioning 3 injured people, crossing the higher rulebook threshold.
                </span>
              </button>

              <button
                type="button"
                className="scenario-pick-btn"
                disabled={!connected || busyAction !== null}
                onClick={() => void onLoadScenario('contention')}
              >
                <strong>{strings.loadContention}</strong>
                <span style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
                  Starts 2 parallel reports competing for the same simulated units.
                </span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 14, borderTop: '1px solid var(--hairline)' }}>
              <div>
                <Button variant="secondary" size="sm" onClick={onStartTour}>
                  {strings.tourTrigger}
                </Button>
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
                To connect test reports from Python, run{' '}
                <code
                  className="code-mono"
                  style={{
                    display: 'inline-block',
                    whiteSpace: 'nowrap',
                    maxWidth: '100%',
                    overflowX: 'auto',
                    verticalAlign: 'bottom',
                  }}
                >
                  python -m semester.bridge.produce --scenario urdu
                </code>
              </p>
            </div>
          </section>
        ) : (
          /* Case Story in Strict Order (Section 3.3) */
          <CaseDetailStory
            selectedCase={selectedCase}
            units={units}
            bindings={bindings}
            traces={traces}
            simNow={simNow}
            connected={connected}
            busyAction={busyAction}
            isEngineer={isEngineer}
            pinZone={pinZone}
            setPinZone={setPinZone}
            onConfirmPin={onConfirmPin}
            onApproveBinding={onApproveBinding}
            onRetryCase={onRetryCase}
            onOpenUnits={onOpenUnits}
            onOpenClose={() => setConfirmCloseOpen(true)}
          />
        )}
      </div>

      {/* Collapsible Activity Log Bar at Bottom */}
      <div className="activity-bar" aria-label="Recent activity log">
        <div className="activity-bar-head">
          <button
            type="button"
            className="text-action-btn"
            style={{ padding: 0, minHeight: 28, color: 'var(--ink)', textDecoration: 'none' }}
            aria-expanded={activityOpen}
            onClick={() => setActivityOpen((o) => !o)}
          >
            {activityOpen ? strings.hideLog : strings.showLog} ({traces.length})
          </button>
          <Link to="/audit" style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--brand)', textDecoration: 'none' }}>
            {strings.openFullAudit}
          </Link>
        </div>

        {activityOpen && (
          recentTraces.length === 0 ? (
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>No activity recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentTraces.map((tr) => {
                const pt = plainTrace(tr);
                return (
                  <div key={tr.seq} className="activity-entry">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ color: 'var(--ink)' }}>{pt.sentence}</span>
                      <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', flexShrink: 0 }}>
                        {formatSimClock(tr.logicalTime, settings.timeFormat)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {selectedCase && (
        <Modal
          open={confirmCloseOpen}
          title={`Close case ${selectedCase.caseId}?`}
          onClose={() => setConfirmCloseOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmCloseOpen(false)}>
                Keep open
              </Button>
              <Button
                variant="danger"
                loading={busyAction === `close:${selectedCase.caseId}`}
                onClick={async () => {
                  setConfirmCloseOpen(false);
                  await onCloseCase(selectedCase.caseId);
                }}
              >
                Close case
              </Button>
            </>
          }
        >
          <p style={{ color: 'var(--ink-body)' }}>
            Closing case <strong className="mono">{selectedCase.caseId}</strong> marks it finished
            and returns any reserved units to available.
          </p>
        </Modal>
      )}
    </div>
  );
}

function CaseDetailStory({
  selectedCase,
  units,
  bindings,
  traces,
  simNow,
  connected,
  busyAction,
  isEngineer,
  pinZone,
  setPinZone,
  onConfirmPin,
  onApproveBinding,
  onRetryCase,
  onOpenUnits,
  onOpenClose,
}: {
  selectedCase: CaseSnapshot;
  units: readonly UnitSnapshot[];
  bindings: readonly Binding[];
  traces: readonly Trace[];
  simNow: number;
  connected: boolean;
  busyAction: string | null;
  isEngineer: boolean;
  pinZone: string;
  setPinZone: (z: string) => void;
  onConfirmPin: (caseId: string, zoneId: string) => Promise<void>;
  onApproveBinding: (caseId: string, bindingId: string, expectedGeneration: number) => Promise<void>;
  onRetryCase: (caseId: string) => Promise<void>;
  onOpenUnits: () => void;
  onOpenClose: () => void;
}) {
  const { settings, strings } = useSettings();
  const [showRawJson, setShowRawJson] = useState(false);

  const headline = caseHeadline(selectedCase);
  const urg = plainUrgency(
    selectedCase.decision?.urgency,
    selectedCase.phase,
    selectedCase.alerts.length > 0,
  );
  const phaseInfo = plainPhase(selectedCase.phase);
  const openedTrace = traces.find((t) => t.caseId === selectedCase.caseId);
  const openedAt = formatSimClock(openedTrace?.logicalTime ?? 0, settings.timeFormat);

  const steps = useMemo(() => deriveProgress(selectedCase, bindings), [selectedCase, bindings]);
  const next = useMemo(() => deriveNextAction(selectedCase, bindings), [selectedCase, bindings]);
  const whySentences = useMemo(() => buildWhy(selectedCase), [selectedCase]);

  const missingSummary = (() => {
    const gaps: string[] = [];
    if (!selectedCase.pin?.confirmed) {
      gaps.push('No confirmed location yet (units cannot be reserved without a zone).');
    }
    if (!selectedCase.facts.placeText) {
      gaps.push('No place name in the report text.');
    }
    if (selectedCase.facts.affected === null) {
      gaps.push('Number of people affected is not stated (mass-casualty rule cannot fire).');
    }
    if (
      selectedCase.facts.hazards.injury === 'unknown' &&
      selectedCase.facts.hazards.fire === 'unknown' &&
      selectedCase.facts.hazards.trapped === 'unknown'
    ) {
      gaps.push('No specific danger has been confirmed yet.');
    }
    return gaps;
  })();

  const whatWeKnowItems: DefinitionEntry[] = [
    {
      key: 'place',
      label: 'Place',
      missing: !selectedCase.facts.placeText && !selectedCase.pin?.confirmed,
      value: selectedCase.facts.placeText
        ? selectedCase.pin?.confirmed
          ? `${selectedCase.facts.placeText} (confirmed in ${selectedCase.pin.zoneId})`
          : selectedCase.facts.placeText
        : selectedCase.pin?.confirmed
          ? `Confirmed in ${selectedCase.pin.zoneId} (no street text)`
          : 'Not provided',
      missingNote:
        !selectedCase.facts.placeText && !selectedCase.pin?.confirmed
          ? 'The system needs a confirmed area before reserving units.'
          : undefined,
    },
    {
      key: 'type',
      label: 'Type of incident',
      missing: selectedCase.facts.tags.length === 0,
      value:
        selectedCase.facts.tags.length > 0
          ? selectedCase.facts.tags.join(', ')
          : 'Not provided',
      missingNote:
        selectedCase.facts.tags.length === 0
          ? 'Without a crash, medical or fire tag, the system cannot suggest specific vehicles.'
          : undefined,
    },
    {
      key: 'affected',
      label: 'People affected',
      missing: selectedCase.facts.affected === null,
      value:
        selectedCase.facts.affected !== null
          ? `${selectedCase.facts.affected}`
          : 'Not provided',
      missingNote:
        selectedCase.facts.affected === null
          ? 'Only fires the larger-incident rule if 3 or more people are reported.'
          : undefined,
    },
    {
      key: 'hazards',
      label: 'Hazards',
      value: (() => {
        const h = selectedCase.facts.hazards;
        const parts = [
          `Injury: ${h.injury}`,
          `Fire: ${h.fire}`,
          `Trapped: ${h.trapped}`,
        ];
        return parts.join(' | ');
      })(),
    },
    {
      key: 'missing',
      label: 'Missing information',
      value: missingSummary.length > 0 ? missingSummary.join(' ') : 'All key fields present.',
    },
  ];

  const candidateRows: CandidateRow[] = Object.entries(selectedCase.candidates).flatMap(
    ([cap, list]) =>
      list.map((c, idx) => ({
        ...c,
        rank: idx + 1,
        rowKey: `${cap}:${c.unitId}`,
      })),
  );

  return (
    <>
      {/* 1. Header */}
      <header>
        <h1 className="story-title">{headline}</h1>
        <div className="story-subline">
          <span className="mono" style={{ fontWeight: 600, color: 'var(--ink)' }}>
            {selectedCase.caseId}
          </span>
          <UrgencyTag
            tone={urg.tone}
            label={urg.label}
            wireCode={isEngineer ? urg.wire : undefined}
            tooltip={urg.explanation}
            attentionOnce={selectedCase.alerts.length > 0 && selectedCase.phase !== 'closed'}
          />
          <span>Opened at {openedAt}</span>
          <StatusLamp tone={phaseInfo.tone} label={phaseInfo.label} />
        </div>
      </header>

      {/* 2. Simple 4-Step Horizontal Progress Tracker */}
      <nav className="progress-strip" aria-label="Case progress steps">
        {steps.map((s, idx) => (
          <div key={s.id} className={`progress-step is-${s.state}`}>
            <div className="progress-bar-row">
              <span
                className={`progress-dot ${
                  s.state === 'done'
                    ? 'is-done'
                    : s.state === 'current'
                      ? 'is-current'
                      : s.state === 'blocked'
                        ? 'is-blocked'
                        : ''
                }`.trim()}
                aria-hidden="true"
              />
              {idx < steps.length - 1 && (
                <span className={`progress-line ${s.state === 'done' ? 'is-done' : ''}`.trim()} aria-hidden="true" />
              )}
            </div>
            <div className="progress-step-label">
              {s.number} {s.label}
            </div>
            <div className="progress-step-note">{s.note}</div>
          </div>
        ))}
      </nav>

      {/* 3. Next Action Block (THE ONLY ELEVATED SURFACE ON OPERATIONS) */}
      <section className="next-action-plate" aria-label="Next action">
        {next.kind === 'confirm_location' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="next-action-head">
              <span className="next-action-eyebrow">{strings.nextStepEyebrow}</span>
              <InlineHelp
                term="Waiting for a location"
                label={strings.whatIsThis}
                explanation="The rulebook already decided what type of units to suggest, but the system never reserves units until you confirm where the incident is."
                example={`In ${selectedCase.caseId}, choosing an area lets the system look up the closest free units.`}
              />
            </div>
            <h2 style={{ fontSize: '1.375rem' }}>{strings.confirmLocationTitle}</h2>
            <p style={{ color: 'var(--ink-body)' }}>
              {selectedCase.decision && selectedCase.decision.resources.length > 0
                ? `Suggested: ${capabilitySentence(selectedCase.decision.resources)}. `
                : ''}
              Pick the area below (or click one on the map) so the system can reserve the closest free units.
            </p>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
              <Select
                label="Area"
                value={pinZone}
                options={ZONE_OPTIONS}
                disabled={!connected}
                onChange={setPinZone}
              />
              <Button
                variant="primary"
                disabled={!connected || busyAction !== null}
                loading={busyAction === `pin:${selectedCase.caseId}`}
                onClick={() => void onConfirmPin(selectedCase.caseId, pinZone)}
              >
                Confirm location
              </Button>
            </div>
          </div>
        )}

        {next.kind === 'review_units' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="next-action-head">
              <span className="next-action-eyebrow">{strings.nextStepEyebrow}</span>
              <InlineHelp
                term="Reserved for you"
                label={strings.whatIsThis}
                explanation="The system has temporarily reserved each suggested unit and will release it in 2 minutes unless you approve it."
                example={`Holding a unit stops another case from taking it while you decide.`}
              />
            </div>
            <h2 style={{ fontSize: '1.375rem' }}>{strings.reviewUnitsTitle}</h2>
            <p style={{ color: 'var(--ink-body)' }}>
              Suggested: {capabilitySentence(selectedCase.decision?.resources ?? [])}. Each reservation ends if not approved in 2 simulated minutes.
            </p>

            <div>
              {next.held.map((b) => {
                const rem = b.expiresAt !== null ? Math.max(0, b.expiresAt - simNow) : null;
                const u = units.find((item) => item.id === b.unitId);
                const pin = selectedCase.pin;
                const uCoord = u ? zoneLonLat(u.homeZone) : null;
                const distText =
                  pin && uCoord ? formatStraightLine(haversineKm([pin.lon, pin.lat], uCoord)) : null;

                return (
                  <div key={b.id} className="suggested-unit-row">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong className="mono" style={{ fontSize: '1rem', color: 'var(--ink)' }}>
                          {b.unitId}
                        </strong>
                        <span style={{ fontWeight: 600, color: 'var(--ink)' }}>
                          {capabilityWord(b.capability)}
                        </span>
                        {u && (
                          <span style={{ color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
                            from {u.homeZone}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
                        Estimated travel time (simulated): {formatTravel(b.etaSeconds)}
                        {distText ? ` (${distText})` : ''}
                        {rem !== null ? ` — Reserved for ${formatRemaining(rem)}` : ''}
                      </div>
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
                      Approve
                    </Button>
                  </div>
                );
              })}

              {next.assigned.map((b) => (
                <div key={b.id} className="suggested-unit-row">
                  <div>
                    <strong className="mono">{b.unitId}</strong> {capabilityWord(b.capability)} —{' '}
                    <span style={{ color: 'var(--urgency-info-ink)', fontWeight: 600 }}>
                      Approved (simulated)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {next.kind === 'retry_paused' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="next-action-head">
              <span className="next-action-eyebrow">Needs action</span>
            </div>
            <h2 style={{ fontSize: '1.375rem' }}>Reservation ran out</h2>
            <p style={{ color: 'var(--ink-body)' }}>
              A suggested unit was not approved before the 2-minute limit, so the case paused. Look for available units again.
            </p>
            <div>
              <Button
                variant="primary"
                disabled={!connected || busyAction !== null}
                loading={busyAction === `retry:${selectedCase.caseId}`}
                onClick={() => void onRetryCase(selectedCase.caseId)}
              >
                Try reserving units again
              </Button>
            </div>
          </div>
        )}

        {next.kind === 'manual_check' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="next-action-head">
              <span className="next-action-eyebrow">Manual decision needed</span>
            </div>
            <h2 style={{ fontSize: '1.375rem' }}>Two rules disagree</h2>
            <p style={{ color: 'var(--ink-body)' }}>
              {selectedCase.alerts.find((a) => a.code === 'POLICY_CONFLICT')?.message ??
                'The rulebook asked for units even though the action says not to send any.'}{' '}
              Check the rulebook or close the case after manual review.
            </p>
            <div>
              <Link to="/policy" className="btn btn-primary btn-sm">
                Open Rulebook editor
              </Link>
            </div>
          </div>
        )}

        {next.kind === 'wait_for_units' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="next-action-head">
              <span className="next-action-eyebrow">Waiting</span>
            </div>
            <h2 style={{ fontSize: '1.375rem' }}>Waiting for a free unit</h2>
            <p style={{ color: 'var(--ink-body)' }}>
              No free {next.missing.map((m) => capabilityWord(m)).join(' or ')} is available right now. Check the simulated units drawer to free one up.
            </p>
            <div>
              <Button variant="primary" size="sm" onClick={onOpenUnits}>
                Open units list
              </Button>
            </div>
          </div>
        )}

        {next.kind === 'all_approved' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: '1.375rem' }}>All suggested units approved</h2>
            <p style={{ color: 'var(--ink-body)' }}>
              You approved every suggested unit (simulated). When you are finished with this incident, close the case below.
            </p>
          </div>
        )}

        {next.kind === 'review_note' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: '1.375rem' }}>{reviewNoteText(next.action).title}</h2>
            <p style={{ color: 'var(--ink-body)' }}>{reviewNoteText(next.action).body}</p>
          </div>
        )}

        {next.kind === 'closed' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 style={{ fontSize: '1.375rem' }}>Case closed</h2>
            <p style={{ color: 'var(--ink-muted)' }}>
              This simulated case is finished. Choose another case at the top or start a new scenario.
            </p>
          </div>
        )}
      </section>

      {/* 4. Why this suggestion? */}
      <section className="story-section" aria-label={strings.whyTitle}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <h2>{strings.whyTitle}</h2>
          <InlineHelp
            term="Rulebook"
            label={strings.whatIsThis}
            explanation="Imdad checks simple if-then rules written in the Rulebook. Every rule checks what is in the report and adds to the suggestion."
            example={
              selectedCase.decision?.rules[0]
                ? `Click any rule link like "${humanizeRule(selectedCase.decision.rules[0])}" to read or change it.`
                : undefined
            }
          />
        </div>
        <ul className="why-list">
          {whySentences.map((line) => (
            <li key={line.id}>
              {line.parts.map((part, idx) =>
                'rule' in part ? (
                  <Link
                    key={idx}
                    to={`/policy?rule=${encodeURIComponent(part.rule)}`}
                    className="rule-inline-link"
                  >
                    {humanizeRule(part.rule)}
                  </Link>
                ) : (
                  <Fragment key={idx}>{part.text}</Fragment>
                ),
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* 5. What we know */}
      <section className="story-section" aria-label={strings.whatWeKnowTitle}>
        <h2>{strings.whatWeKnowTitle}</h2>
        <DefinitionList items={whatWeKnowItems} />
      </section>

      {/* 6. Technical Details (collapsed by default in Plain view, open in Engineer view) */}
      <details className="tech-details" open={isEngineer}>
        <summary className="tech-summary">
          Technical details {isEngineer ? '(Engineer view)' : '(click to expand)'}
        </summary>
        <div className="tech-details-body">
          <DefinitionList
            items={[
              {
                key: 'rev',
                label: 'Facts update number (rev)',
                value: <span className="mono">{selectedCase.revision}</span>,
              },
              {
                key: 'gen',
                label: 'Case change counter (gen)',
                value: <span className="mono">{selectedCase.generation}</span>,
              },
              {
                key: 'seq',
                label: 'Opened event number (seq)',
                value: <span className="mono">{selectedCase.openedSeq}</span>,
              },
              {
                key: 'pol',
                label: 'Rulebook version (hash)',
                value: selectedCase.decision ? (
                  <CopyButton
                    value={selectedCase.decision.policyHash}
                    label="policy hash"
                    displayText={formatShortHash(selectedCase.decision.policyHash, 14)}
                    onDark={false}
                  />
                ) : (
                  'None'
                ),
              },
              {
                key: 'ev',
                label: 'Evidence fields',
                value: (
                  <span className="mono" style={{ fontSize: '0.875rem' }}>
                    {selectedCase.facts.evidenceFields.join(', ') || 'None'}
                  </span>
                ),
              },
              {
                key: 'flags',
                label: 'Bridge flags',
                value: (
                  <span className="mono" style={{ fontSize: '0.875rem' }}>
                    {selectedCase.facts.flags.join(', ') || 'None'}
                  </span>
                ),
              },
            ]}
          />

          {selectedCase.decision && (
            <div style={{ fontSize: '0.875rem', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <span style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>Rule IDs:</span>
              {selectedCase.decision.rules.map((r) => (
                <Link key={r} to={`/policy?rule=${encodeURIComponent(r)}`} className="mono rule-inline-link">
                  {r}
                </Link>
              ))}
            </div>
          )}

          {candidateRows.length > 0 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: '0.9375rem' }}>Closest available units (routing candidates)</strong>
                <InlineHelp
                  term="Closest available units"
                  explanation="Checks every linked area by recursive graph search and ranks free units by estimated simulated travel time."
                />
              </div>
              <DataTable
                rows={candidateRows}
                columns={CANDIDATE_COLUMNS}
                rowKey={(r) => r.rowKey}
                caption="Ranked routing candidates"
              />
            </div>
          )}

          <div>
            <Button variant="secondary" size="sm" onClick={() => setShowRawJson((s) => !s)}>
              {showRawJson ? 'Hide raw JSON' : 'Show raw JSON'}
            </Button>
            {showRawJson && (
              <pre
                className="code-mono"
                style={{
                  marginTop: 10,
                  padding: 12,
                  borderRadius: 'var(--radius-control)',
                  background: 'var(--rail)',
                  border: '1px solid var(--hairline)',
                  fontSize: '0.8125rem',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {JSON.stringify(selectedCase, null, 2)}
              </pre>
            )}
          </div>
        </div>
      </details>

      {/* 7. Quiet Close Case Action */}
      {selectedCase.phase !== 'closed' && (
        <div style={{ paddingTop: 10, borderTop: '1px solid var(--hairline)' }}>
          <Button
            variant="danger-text"
            size="sm"
            disabled={!connected || busyAction !== null}
            onClick={onOpenClose}
          >
            Close case
          </Button>
        </div>
      )}
    </>
  );
}
