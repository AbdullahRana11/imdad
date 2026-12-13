import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DownloadIcon, JournalIcon, SearchIcon } from '../../components/icons/Icons';
import {
  Button,
  Card,
  DataTable,
  Drawer,
  EmptyState,
  Input,
  SegmentedControl,
  StatusChip,
  type ColumnDef,
} from '../../components/ui';
import { formatSimClock } from '../../lib/format';
import type { Trace } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import { useSim } from '../../lib/simStore';

type ScopeFilter = 'all' | 'case' | 'global';
type OutcomeFilter = 'all' | 'changed' | 'blocked';

export default function AuditPage() {
  const { settings } = useSettings();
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
        return (
          t.eventId.toLowerCase().includes(q) ||
          (t.caseId ?? 'global').toLowerCase().includes(q) ||
          t.matchedRules.some((r) => r.toLowerCase().includes(q)) ||
          t.actualChanges.some((c) => c.toLowerCase().includes(q)) ||
          t.rejectedReasons.some((r) => r.toLowerCase().includes(q))
        );
      });
  }, [world?.traces, query, scope, outcome, minTime]);

  const columns: ReadonlyArray<ColumnDef<Trace>> = [
    {
      key: 'seq',
      header: 'Seq',
      sortValue: (r) => r.seq,
      render: (r) => <span className="mono">#{r.seq}</span>,
    },
    {
      key: 'time',
      header: 'Sim Time',
      sortValue: (r) => r.logicalTime,
      render: (r) => (
        <span className="mono">{formatSimClock(r.logicalTime, settings.timeFormat)}</span>
      ),
    },
    {
      key: 'caseId',
      header: 'Scope',
      sortValue: (r) => r.caseId ?? 'GLOBAL',
      render: (r) => <span className="mono">{r.caseId ?? 'GLOBAL'}</span>,
    },
    {
      key: 'eventId',
      header: 'Event',
      sortValue: (r) => r.eventId,
      render: (r) => <span className="mono">{r.eventId}</span>,
    },
    {
      key: 'rules',
      header: 'Matched Rules',
      render: (r) =>
        r.matchedRules.length ? (
          <span className="mono">{r.matchedRules.join(', ')}</span>
        ) : (
          <span style={{ color: 'var(--ink-muted)' }}>-</span>
        ),
    },
    {
      key: 'outcome',
      header: 'Committed Changes / Blocks',
      render: (r) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {r.actualChanges.length > 0 && <span>{r.actualChanges.join('; ')}</span>}
          {r.rejectedReasons.length > 0 && (
            <StatusChip compact tone="critical" label={`Blocked: ${r.rejectedReasons.join(', ')}`} />
          )}
          {r.actualChanges.length === 0 && r.rejectedReasons.length === 0 && (
            <span style={{ color: 'var(--ink-muted)' }}>No state change</span>
          )}
        </div>
      ),
    },
    {
      key: 'inspect',
      header: 'Detail',
      align: 'end',
      render: (r) => (
        <Button variant="ghost" size="sm" onClick={() => setInspectTrace(r)}>
          JSON
        </Button>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Card variant="panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 'var(--text-2xl)' }}>Simulation Audit Trace</h1>
            <p style={{ color: 'var(--ink-muted)', fontSize: 'var(--text-sm)' }}>
              Deterministic coordinator event log showing matched rules, proposed effects, committed transitions, and safety gate blocks.
            </p>
          </div>

          <a
            className="btn btn-primary btn-sm"
            href="/sim/v1/journal"
            download="imdad-sim-journal.jsonl"
          >
            <DownloadIcon size={15} />
            <span>Export Full Journal (.jsonl)</span>
          </a>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 220px', position: 'relative' }}>
            <SearchIcon
              size={15}
              style={{
                position: 'absolute',
                insetInlineStart: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ink-muted)',
              }}
            />
            <input
              type="text"
              className="cmd-input"
              style={{ paddingInlineStart: 32 }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search event, case ID, rule name, or transition..."
              aria-label="Search audit trace"
            />
          </div>

          <SegmentedControl<ScopeFilter>
            ariaLabel="Scope filter"
            value={scope}
            options={[
              { value: 'all', label: 'All Events' },
              { value: 'case', label: 'Case Only' },
              { value: 'global', label: 'Global' },
            ]}
            onChange={setScope}
          />

          <SegmentedControl<OutcomeFilter>
            ariaLabel="Outcome filter"
            value={outcome}
            options={[
              { value: 'all', label: 'Any Outcome' },
              { value: 'changed', label: 'State Changed' },
              { value: 'blocked', label: 'Blocked' },
            ]}
            onChange={setOutcome}
          />

          <div style={{ width: 130 }}>
            <Input
              label="Min time (s)"
              type="number"
              min={0}
              mono
              value={minTime}
              onChange={(e) => setMinTime(e.target.value)}
              placeholder="0"
            />
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card variant="panel" style={{ padding: 24 }}>
          <EmptyState
            icon={<JournalIcon size={32} style={{ color: 'var(--brand)' }} />}
            title="No audit events to display"
            description="Run a scenario or advance the simulated clock in Operations to generate trace entries."
            actions={
              <Link to="/operations" className="btn btn-primary">
                Go to Operations
              </Link>
            }
          />
        </Card>
      ) : (
        <DataTable
          rows={filtered}
          columns={columns}
          rowKey={(r) => String(r.seq)}
          caption="Simulation audit trace entries"
        />
      )}

      <Drawer
        open={inspectTrace !== null}
        title={inspectTrace ? `Trace #${inspectTrace.seq}` : 'Trace Detail'}
        onClose={() => setInspectTrace(null)}
      >
        {inspectTrace && (
          <pre
            className="mono"
            style={{
              margin: 0,
              padding: 14,
              borderRadius: 'var(--radius-card)',
              background: 'var(--surface-subtle)',
              border: '1px solid var(--hairline)',
              fontSize: '0.8125rem',
              overflowX: 'auto',
            }}
          >
            {JSON.stringify(inspectTrace, null, 2)}
          </pre>
        )}
      </Drawer>
    </div>
  );
}
