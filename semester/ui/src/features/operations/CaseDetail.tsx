import { Button, DataTable, DefinitionList, StatusLamp, Tooltip, UrgencyTag, type ColumnDef, type DefinitionEntry } from '../../components/ui';
import type { ScenarioName } from '../../lib/api';
import { formatActionLabel, phaseMeta, urgencyMeta } from '../../lib/format';
import type { Binding, Candidate, CaseSnapshot, Trace, UnitSnapshot } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import { useSim } from '../../lib/simStore';
import { DecisionSlip } from './DecisionSlip';
import { SituationStage } from './SituationStage';

interface CandidateRow extends Candidate {
  rank: number;
  rowKey: string;
}

const CANDIDATE_COLUMNS: ReadonlyArray<ColumnDef<CandidateRow>> = [
  {
    key: 'rank',
    header: 'Rank',
    sortValue: (r) => r.rank,
    render: (r) => <span className="mono">{r.rank}</span>,
  },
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
  {
    key: 'capability',
    header: 'Cap',
    sortValue: (r) => r.capability,
    render: (r) => <span>{r.capability}</span>,
  },
  {
    key: 'homeZone',
    header: 'Zone',
    sortValue: (r) => r.homeZone,
    render: (r) => <span className="mono">{r.homeZone}</span>,
  },
  {
    key: 'etaSeconds',
    header: 'Basis (Synthetic ETA)',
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
        <StatusLamp tone="standard" label="ELIGIBLE" />
      ) : (
        <StatusLamp tone="unknown" label={r.exclusionReason || 'EXCLUDED'} />
      ),
  },
];

export function CaseDetail({
  selectedCase,
  units,
  bindings,
  traces,
  simNow,
  connected,
  onLoadScenario,
}: {
  selectedCase: CaseSnapshot | null;
  units: readonly UnitSnapshot[];
  bindings: readonly Binding[];
  traces: readonly Trace[];
  simNow: number;
  connected: boolean;
  onLoadScenario: (name: ScenarioName) => Promise<void>;
}) {
  const { strings } = useSettings();
  const { busyAction, confirmPin, approveBinding, retryCase, closeCase } = useSim();

  if (!selectedCase) {
    return (
      <main className="ops-center" aria-label="Case detail workspace">
        <div className="case-hero-bar">
          <span className="eyebrow">Standby</span>
          <h1 className="case-hero-title" style={{ fontSize: 'clamp(2rem, 3.2vw, 3rem)' }}>
            {strings.noCaseSelected}
          </h1>
          <div className="case-meta-line">
            <span>{strings.emptyCaseGuidance}</span>
          </div>
        </div>

        <SituationStage units={units} selectedCase={null} />

        <div
          className="flat-panel"
          style={{
            padding: '18px 20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Button
              variant="primary"
              disabled={!connected || busyAction !== null}
              loading={busyAction === 'scenario:compound'}
              onClick={() => void onLoadScenario('compound')}
            >
              {strings.loadCompound}
            </Button>
            <Button
              variant="secondary"
              disabled={!connected || busyAction !== null}
              loading={busyAction === 'scenario:threshold'}
              onClick={() => void onLoadScenario('threshold')}
            >
              {strings.loadThreshold}
            </Button>
            <Button
              variant="secondary"
              disabled={!connected || busyAction !== null}
              loading={busyAction === 'scenario:contention'}
              onClick={() => void onLoadScenario('contention')}
            >
              {strings.loadContention}
            </Button>
          </div>

          <span style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
            Or run{' '}
            <code className="code-mono">python -m semester.bridge.produce --scenario urdu</code>
          </span>
        </div>
      </main>
    );
  }

  const urg = urgencyMeta(
    selectedCase.decision?.urgency,
    selectedCase.phase,
    selectedCase.alerts.length > 0,
  );
  const ph = phaseMeta(selectedCase.phase);

  const factItems: DefinitionEntry[] = [
    {
      key: 'place',
      label: 'Place',
      missing: !selectedCase.facts.placeText,
      value: selectedCase.facts.placeText ? (
        <a
          href="#inline-pin-resolver"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('inline-pin-resolver')?.scrollIntoView({ behavior: 'smooth' });
          }}
          dir="auto"
          className="urdu-text"
          style={{ color: 'var(--brand)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 }}
        >
          {selectedCase.facts.placeText}
        </a>
      ) : (
        'Not specified'
      ),
    },
    {
      key: 'tags',
      label: 'Tags',
      missing: selectedCase.facts.tags.length === 0,
      value: selectedCase.facts.tags.length > 0 ? selectedCase.facts.tags.join(', ') : 'Not specified',
    },
    {
      key: 'affected',
      label: 'Affected persons',
      missing: selectedCase.facts.affected === null,
      value:
        selectedCase.facts.affected !== null ? (
          <span className="mono">{selectedCase.facts.affected}</span>
        ) : (
          'Not specified'
        ),
    },
    {
      key: 'hazards',
      label: 'Hazards',
      value: (
        <span className="mono" style={{ fontSize: '0.875rem' }}>
          injury={selectedCase.facts.hazards.injury}, fire={selectedCase.facts.hazards.fire}, trapped=
          {selectedCase.facts.hazards.trapped}
        </span>
      ),
    },
    {
      key: 'evidence',
      label: 'Evidence fields',
      missing: selectedCase.facts.evidenceFields.length === 0,
      value:
        selectedCase.facts.evidenceFields.length > 0 ? (
          <span className="mono" style={{ fontSize: '0.875rem' }}>
            {selectedCase.facts.evidenceFields.join(', ')}
          </span>
        ) : (
          'Not specified'
        ),
    },
    {
      key: 'flags',
      label: 'Bridge flags',
      missing: selectedCase.facts.flags.length === 0,
      value:
        selectedCase.facts.flags.length > 0 ? (
          <span className="mono" style={{ fontSize: '0.875rem' }}>
            {selectedCase.facts.flags.join(', ')}
          </span>
        ) : (
          'None'
        ),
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
    <main className="ops-center" aria-label={`Case ${selectedCase.caseId} detail`}>
      {/* 1. Dramatic Hero Header */}
      <header className="case-hero-bar">
        <span className="eyebrow">Case {selectedCase.caseId}</span>
        <div className="case-hero-top">
          <h1 className="case-hero-title">Case {selectedCase.caseId}</h1>
          <Tooltip text={urg.explanation}>
            <span tabIndex={0}>
              <UrgencyTag
                tone={urg.tone}
                label={urg.label}
                wireCode={urg.wire}
                attentionOnce={selectedCase.alerts.length > 0 && selectedCase.phase !== 'closed'}
              />
            </span>
          </Tooltip>
        </div>

        <div className="case-meta-line">
          <StatusLamp tone={ph.tone} label={ph.label} />
          <span>rev {selectedCase.revision}</span>
          <span>gen {selectedCase.generation}</span>
          <span>opened seq {selectedCase.openedSeq}</span>
          <span>{formatActionLabel(selectedCase.decision?.action)}</span>
        </div>
      </header>

      {/* 2 & 3. Elevated Dark Pine Situation Stage + Overlapping Elevated White Decision Slip */}
      <div className="stage-slip-stack">
        <SituationStage units={units} selectedCase={selectedCase} />
        <DecisionSlip
          selectedCase={selectedCase}
          bindings={bindings}
          traces={traces}
          simNow={simNow}
          connected={connected}
          busyAction={busyAction}
          onConfirmPin={confirmPin}
          onApproveBinding={approveBinding}
          onRetryCase={retryCase}
          onCloseCase={closeCase}
        />
      </div>

      {/* 4. Hairline Two-Column Definition List (no gray tiles) */}
      <section aria-label="Normalized facts and evidence">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
          <div>
            <span className="eyebrow">Evidence</span>
            <h2 style={{ fontSize: '1.25rem' }}>Normalized facts &amp; evidence</h2>
          </div>
          {selectedCase.pin && (
            <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
              Pin {selectedCase.pin.zoneId} [{selectedCase.pin.lon.toFixed(4)}, {selectedCase.pin.lat.toFixed(4)}]
            </span>
          )}
        </div>
        <DefinitionList items={factItems} />
      </section>

      {/* 5. Ranked Routing Candidates */}
      <section aria-label="Ranked routing candidates">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <span className="eyebrow">Recursive component search</span>
            <h2 style={{ fontSize: '1.25rem' }}>Ranked routing candidates</h2>
          </div>
          <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
            {candidateRows.length} evaluated
          </span>
        </div>

        {candidateRows.length === 0 ? (
          <div
            style={{
              padding: '12px 0',
              borderTop: '1px solid var(--hairline)',
              borderBottom: '1px solid var(--hairline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              fontSize: '0.9375rem',
              color: 'var(--ink-muted)',
            }}
          >
            <span>Routing requires a confirmed simulated pin and a dispatch capability.</span>
            {!selectedCase.pin?.confirmed && selectedCase.phase !== 'closed' && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const el = document.getElementById('inline-pin-resolver');
                  el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  const btn = el?.querySelector<HTMLButtonElement>('button');
                  btn?.focus();
                }}
              >
                Go to inline pin confirmation
              </Button>
            )}
          </div>
        ) : (
          <div className="table-condensed">
            <DataTable
              rows={candidateRows}
              columns={CANDIDATE_COLUMNS}
              rowKey={(r) => r.rowKey}
              caption="Ranked routing candidates"
            />
          </div>
        )}
      </section>
    </main>
  );
}
