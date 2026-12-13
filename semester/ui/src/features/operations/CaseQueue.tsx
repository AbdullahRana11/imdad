import { m } from 'framer-motion';
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { AlertIcon, SearchIcon } from '../../components/icons/Icons';
import { Card, SegmentedControl, StatusChip, UrgencyChip } from '../../components/ui';
import {
  formatActionLabel,
  phaseMeta,
  sortCasesForQueue,
  urgencyMeta,
} from '../../lib/format';
import type { Alert, CaseSnapshot } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';

type QueueFilter = 'active' | 'closed' | 'all';

export function CaseQueue({
  cases,
  alerts,
  pendingOrder,
  selectedCaseId,
  onSelectCase,
}: {
  cases: readonly CaseSnapshot[];
  alerts: readonly Alert[];
  pendingOrder: readonly string[];
  selectedCaseId: string | null;
  onSelectCase: (caseId: string) => void;
}) {
  const { strings } = useSettings();
  const [filter, setFilter] = useState<QueueFilter>('active');
  const [query, setQuery] = useState('');

  const ordered = useMemo(() => sortCasesForQueue(cases, pendingOrder), [cases, pendingOrder]);

  const activeCount = useMemo(() => cases.filter((c) => c.phase !== 'closed').length, [cases]);
  const closedCount = useMemo(() => cases.filter((c) => c.phase === 'closed').length, [cases]);

  const visibleCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ordered.filter((c) => {
      if (filter === 'active' && c.phase === 'closed') return false;
      if (filter === 'closed' && c.phase !== 'closed') return false;
      if (!q) return true;
      return (
        c.caseId.toLowerCase().includes(q) ||
        (c.facts.placeText ?? '').toLowerCase().includes(q) ||
        c.facts.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [ordered, filter, query]);

  // j/k global queue step shortcuts
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (visibleCases.length === 0) return;
      const key = e.key.toLowerCase();
      if (key !== 'j' && key !== 'k') return;
      e.preventDefault();
      const idx = visibleCases.findIndex((c) => c.caseId === selectedCaseId);
      const nextIdx =
        key === 'j'
          ? Math.min(visibleCases.length - 1, idx < 0 ? 0 : idx + 1)
          : Math.max(0, idx < 0 ? 0 : idx - 1);
      const nextCase = visibleCases[nextIdx];
      if (nextCase) onSelectCase(nextCase.caseId);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visibleCases, selectedCaseId, onSelectCase]);

  const handleRowKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number, caseId: string) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = visibleCases[Math.min(visibleCases.length - 1, idx + 1)];
      if (next) onSelectCase(next.caseId);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = visibleCases[Math.max(0, idx - 1)];
      if (prev) onSelectCase(prev.caseId);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      onSelectCase(caseId);
    }
  };

  return (
    <Card variant="panel" className="ops-col-left" style={{ padding: 0 }}>
      <div className="panel-sticky-head">
        <div className="panel-head-row">
          <h2>{strings.casesTitle}</h2>
          <span className="mono" style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
            {visibleCases.length} / {cases.length}
          </span>
        </div>

        <SegmentedControl<QueueFilter>
          ariaLabel="Filter cases by status"
          value={filter}
          options={[
            { value: 'active', label: 'Active', count: activeCount },
            { value: 'closed', label: 'Closed', count: closedCount },
            { value: 'all', label: 'All', count: cases.length },
          ]}
          onChange={setFilter}
        />

        <div style={{ position: 'relative' }}>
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
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search case ID, place, tag..."
            aria-label="Search cases"
            className="cmd-input"
            style={{ minHeight: 38, paddingInlineStart: 32, fontSize: 'var(--text-sm)' }}
          />
        </div>
      </div>

      <div className="panel-scroll-body">
        {alerts.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }} aria-live="polite">
            {alerts.map((a) => (
              <div
                key={`${a.caseId}-${a.code}-${a.createdAt}`}
                className="attention-once"
                style={{
                  padding: '9px 11px',
                  borderRadius: 'var(--radius-control)',
                  border: '1px solid var(--urgency-critical)',
                  background: 'var(--urgency-critical-tint)',
                  color: 'var(--urgency-critical-ink)',
                  fontSize: 'var(--text-sm)',
                  display: 'flex',
                  gap: 8,
                  alignItems: 'flex-start',
                }}
              >
                <AlertIcon size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong className="mono">{a.code}</strong> ({a.caseId}): {a.message}
                </div>
              </div>
            ))}
          </div>
        )}

        {visibleCases.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', padding: '12px 4px', fontSize: 'var(--text-sm)' }}>
            {cases.length === 0
              ? 'No cases in this run yet. Load a scenario from the bar above.'
              : 'No cases match the active filter and search query.'}
          </p>
        ) : (
          visibleCases.map((c, idx) => {
            const urg = urgencyMeta(c.decision?.urgency, c.phase, c.alerts.length > 0);
            const ph = phaseMeta(c.phase);
            const summary =
              c.facts.placeText ||
              (c.facts.tags.length > 0 ? c.facts.tags.join(', ') : 'Pending details');

            return (
              <m.button
                key={c.caseId}
                type="button"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className={`case-row-btn ${c.caseId === selectedCaseId ? 'is-selected' : ''}`}
                aria-current={c.caseId === selectedCaseId ? 'true' : undefined}
                onClick={() => onSelectCase(c.caseId)}
                onKeyDown={(e) => handleRowKeyDown(e, idx, c.caseId)}
              >
                <div className="case-row-top">
                  <span className="mono" style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: 'var(--ink)' }}>
                    {c.caseId}
                  </span>
                  <UrgencyChip
                    compact
                    tone={urg.tone}
                    label={urg.label}
                    wireCode={urg.wire}
                    attentionOnce={c.alerts.length > 0 && c.phase !== 'closed'}
                  />
                </div>

                <div
                  dir="auto"
                  style={{
                    fontSize: 'var(--text-sm)',
                    color: 'var(--ink-body)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {summary}
                </div>

                <div className="case-row-meta">
                  <StatusChip compact tone={ph.tone} label={ph.label} />
                  <span>{formatActionLabel(c.decision?.action)}</span>
                  <span className="mono">seq {c.openedSeq}</span>
                </div>
              </m.button>
            );
          })
        )}
      </div>
    </Card>
  );
}
