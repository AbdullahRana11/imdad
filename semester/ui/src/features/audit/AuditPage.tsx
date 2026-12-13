import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchIcon } from '../../components/icons/Icons';
import {
  Button,
  DataTable,
  Drawer,
  EmptyState,
  Input,
  SegmentedControl,
  StatusLamp,
  type ColumnDef,
} from '../../components/ui';
import { formatShortHash, formatSimClock } from '../../lib/format';
import { plainTrace } from '../../lib/plain';
import type { Trace } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import { useSim } from '../../lib/simStore';

type ScopeFilter = 'all' | 'case' | 'global';
type OutcomeFilter = 'all' | 'changed' | 'blocked';

export default function AuditPage() {
  const { settings } = useSettings();
  const isEngineer = settings.viewMode === 'engineer';
  const { world } = useSim();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [outcome, setOutcome] = useState<OutcomeFilter>('all');
  const [minTime, setMinTime] = useState('');
  const [inspectTrace, setInspectTrace] = useState<Trace | null>(null);

  const filtered = useMemo(() => {
    const traces = world?.traces ?? [];
    const q = query.trim().toLowerCase();
    const minSec = minTime.trim() ? Number(minTime) : null;
    return [...traces]
      .reverse()
      .filter((t) => {
        if (scope === 'case' && !t.caseId) return false;
        if (scope === 'global' && t.caseId) return false;
        if (outcome === 'changed' && t.actualChanges.length === 0) return false;
        if (outcome === 'blocked' && t.rejectedReasons.length === 0) return false;
        if (minSec !== null && !Number.isNaN(minSec) && t.logicalTime < minSec) return false;
        if (!q) return true;
        const pt = plainTrace(t);
        return (
          pt.sentence.toLowerCase().includes(q) ||
          t.eventId.toLowerCase().includes(q) ||
          (t.caseId ?? 'global').toLowerCase().includes(q) ||
          t.policyHash.toLowerCase().includes(q) ||
          t.matchedRules.some((r) => r.toLowerCase().includes(q))
        );
      });
  }, [world?.traces, query, scope, outcome, minTime]);

  const columns: ReadonlyArray<ColumnDef<Trace>> = useMemo(() => {
    const base: ColumnDef<Trace>[] = [
      {
        key: 'time',
        header: 'Time',
        sortValue: (r) => r.logicalTime,
        render: (r) => (
          <span className="mono">{formatSimClock(r.logicalTime, settings.timeFormat)}</span>
        ),
      },
      {
        key: 'summary',
        header: 'What happened',
        render: (r) => <span>{plainTrace(r).sentence}</span>,
      },
      {
        key: 'outcome',
        header: 'Outcome',
        render: (r) => {
          const pt = plainTrace(r);
          return <StatusLamp tone={pt.outcome.tone} label={pt.outcome.label} />;
        },
      },
    ];

    if (isEngineer) {
      base.unshift({
        key: 'seq',
        header: 'Seq',
        sortValue: (r) => r.seq,
        render: (r) => <strong className="mono">#{r.seq}</strong>,
      });
      base.push(
        {
          key: 'policyHash',
          header: 'Version',
          sortValue: (r) => r.policyHash,
          render: (r) => <span className="mono">{formatShortHash(r.policyHash, 8)}</span>,
        },
        {
          key: 'eventId',
          header: 'Event ID',
          sortValue: (r) => r.eventId,
          render: (r) => <span className="mono">{r.eventId}</span>,
        },
      );
    }

    base.push({
      key: 'inspect',
      header: 'Details',
      align: 'end',
      render: (r) => (
        <Button variant="ghost" size="sm" onClick={() => setInspectTrace(r)}>
          See details
        </Button>
      ),
    });

    return base;
  }, [isEngineer, settings.timeFormat]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 14,
          paddingBottom: 14,
          borderBottom: '1px solid var(--hairline-strong)',
        }}
      >
        <div>
          <span className="eyebrow">Full history</span>
          <h1 style={{ fontSize: '2rem', marginTop: 4 }}>Audit trace</h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
            Plain timeline of every report, rulebook check, and approval for run{' '}
            <strong className="mono">{world?.runId ?? '-'}</strong> ({filtered.length} entries shown).
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <a className="btn btn-secondary" href="/sim/v1/journal" download="imdad-sim-journal.jsonl">
            Export journal
          </a>
        </div>
      </header>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: 14,
          paddingBottom: 14,
          borderBottom: '1px solid var(--hairline)',
        }}
      >
        <div style={{ flex: '1 1 260px', position: 'relative' }}>
          <SearchIcon
            size={15}
            style={{
              position: 'absolute',
              insetInlineStart: 10,
              bottom: 12,
              color: 'var(--ink-muted)',
              pointerEvents: 'none',
            }}
          />
          <Input
            label="Search activity"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Case ID, rule name, or plain description"
            style={{ paddingInlineStart: 32 }}
          />
        </div>

        <div className="field-wrap">
          <span className="field-label">Scope</span>
          <SegmentedControl<ScopeFilter>
            ariaLabel="Filter by scope"
            value={scope}
            options={[
              { value: 'all', label: 'All' },
              { value: 'case', label: 'Case' },
              { value: 'global', label: 'System' },
            ]}
            onChange={setScope}
          />
        </div>

        <div className="field-wrap">
          <span className="field-label">Outcome</span>
          <SegmentedControl<OutcomeFilter>
            ariaLabel="Filter by outcome"
            value={outcome}
            options={[
              { value: 'all', label: 'All' },
              { value: 'changed', label: 'Done' },
              { value: 'blocked', label: 'Blocked' },
            ]}
            onChange={setOutcome}
          />
        </div>

        <div style={{ width: 140 }}>
          <Input
            label="From time (s)"
            mono
            value={minTime}
            onChange={(e) => setMinTime(e.target.value)}
            placeholder="0"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No activity recorded yet"
          description="Start a scenario on Operations to watch how Imdad logs every report and suggestion."
          actions={
            <Link to="/operations" className="btn btn-primary">
              Go to Operations
            </Link>
          }
        />
      ) : (
        <div style={{ maxHeight: '64vh', overflowY: 'auto' }}>
          <DataTable
            rows={filtered}
            columns={columns}
            rowKey={(r) => String(r.seq)}
            caption="Simulation audit trace entries"
          />
        </div>
      )}

      <Drawer
        open={inspectTrace !== null}
        title={inspectTrace ? `Event #${inspectTrace.seq}` : 'Event details'}
        onClose={() => setInspectTrace(null)}
      >
        {inspectTrace && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={{ fontWeight: 600, color: 'var(--ink)' }}>
              {plainTrace(inspectTrace).sentence}
            </p>
            <pre
              className="code-mono"
              style={{
                margin: 0,
                padding: 14,
                borderRadius: 'var(--radius-control)',
                background: 'var(--rail)',
                border: '1px solid var(--hairline)',
                fontSize: '0.8125rem',
                maxWidth: '100%',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                overflowX: 'auto',
              }}
            >
              {JSON.stringify(inspectTrace, null, 2)}
            </pre>
          </div>
        )}
      </Drawer>
    </div>
  );
}
