import { m } from 'framer-motion';
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { SearchIcon } from '../../components/icons/Icons';
import { Button, StatusLamp, Tabs, UrgencyTag } from '../../components/ui';
import type { ScenarioName } from '../../lib/api';
import {
  formatActionLabel,
  formatSimClock,
  phaseMeta,
  sortCasesForQueue,
  urgencyMeta,
} from '../../lib/format';
import type { Alert, CaseSnapshot, Trace } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';

type QueueFilter = 'active' | 'closed' | 'all';

export function CaseQueue({
  cases,
  alerts,
  traces,
  pendingOrder,
  selectedCaseId,
  connected,
  onSelectCase,
  onLoadScenario,
}: {
  cases: readonly CaseSnapshot[];
  alerts: readonly Alert[];
  traces: readonly Trace[];
  pendingOrder: readonly string[];
  selectedCaseId: string | null;
  connected: boolean;
  onSelectCase: (caseId: string) => void;
  onLoadScenario: (name: ScenarioName) => Promise<void>;
}) {
  const { settings, strings } = useSettings();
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

  // j / k navigation in queue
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

  const handleRowKey = (e: KeyboardEvent<HTMLButtonElement>, idx: number, caseId: string) => {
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

  const recentSnippet = useMemo(() => [...traces].slice(-3).reverse(), [traces]);

  return (
    <aside className="ops-rail-left rail-surface" aria-label="Cases queue">
      <div className="rail-sticky-head">
        <div className="rail-head-top">
          <div>
            <span className="eyebrow">Queue</span>
            <h2 style={{ fontSize: '1.25rem' }}>{strings.casesTitle}</h2>
          </div>
          <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
            {visibleCases.length}/{cases.length}
          </span>
        </div>

        <Tabs<QueueFilter>
          ariaLabel="Filter cases by lifecycle"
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
            size={14}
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
            placeholder="Search case ID, place, tag"
            aria-label="Search cases"
            className="cmd-input"
            style={{ minHeight: 36, paddingInlineStart: 30, fontSize: '0.875rem' }}
          />
        </div>
      </div>

      <div className="rail-scroll">
        {alerts.length > 0 && (
          <div style={{ borderBottom: '1px solid var(--hairline-strong)' }} aria-live="polite">
            {alerts.map((a) => (
              <div
                key={`${a.caseId}-${a.code}-${a.createdAt}`}
                className="attention-once"
                style={{
                  padding: '9px var(--space-panel)',
                  background: 'var(--urgency-critical-tint)',
                  color: 'var(--urgency-critical-ink)',
                  borderBottom: '1px solid var(--urgency-critical)',
                  fontSize: '0.875rem',
                }}
              >
                <strong className="mono">{a.code}</strong> ({a.caseId}): {a.message}
              </div>
            ))}
          </div>
        )}

        {cases.length === 0 ? (
          <div style={{ padding: '24px var(--space-panel)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <strong style={{ color: 'var(--ink)' }}>No active incidents</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Load a deterministic fixture below or from the Transport bar to inspect policy triage.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Button variant="primary" size="sm" disabled={!connected} onClick={() => void onLoadScenario('compound')}>
                {strings.loadCompound}
              </Button>
              <Button variant="secondary" size="sm" disabled={!connected} onClick={() => void onLoadScenario('threshold')}>
                {strings.loadThreshold}
              </Button>
              <Button variant="secondary" size="sm" disabled={!connected} onClick={() => void onLoadScenario('contention')}>
                {strings.loadContention}
              </Button>
            </div>
          </div>
        ) : visibleCases.length === 0 ? (
          <p style={{ padding: '18px var(--space-panel)', color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
            No cases match this filter or search query.
          </p>
        ) : (
          visibleCases.map((c, idx) => {
            const urg = urgencyMeta(c.decision?.urgency, c.phase, c.alerts.length > 0);
            const ph = phaseMeta(c.phase);
            const selected = c.caseId === selectedCaseId;
            const summary =
              c.facts.placeText ||
              (c.facts.tags.length > 0 ? c.facts.tags.join(', ') : 'Awaiting incident summary');

            return (
              <m.button
                key={c.caseId}
                type="button"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className={`queue-row ${selected ? 'is-selected' : ''}`}
                aria-current={selected ? 'true' : undefined}
                onClick={() => onSelectCase(c.caseId)}
                onKeyDown={(e) => handleRowKey(e, idx, c.caseId)}
              >
                <div className="queue-row-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <UrgencyTag
                      tone={urg.tone}
                      label={urg.label}
                      wireCode={urg.wire}
                      attentionOnce={c.alerts.length > 0 && c.phase !== 'closed'}
                    />
                    <span className="mono" style={{ fontWeight: 700, fontSize: '0.9375rem' }}>
                      {c.caseId}
                    </span>
                  </div>
                  <span className="mono queue-meta">seq {c.openedSeq}</span>
                </div>

                <div
                  dir="auto"
                  className="queue-sub"
                  style={{
                    fontSize: '0.875rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {summary}
                </div>

                <div className="queue-meta">
                  <StatusLamp tone={ph.tone} label={ph.label} />
                  <span>{formatActionLabel(c.decision?.action)}</span>
                </div>
              </m.button>
            );
          })
        )}

        {/* Purposeful footer snippet eliminating blank lower rail voids */}
        <div className="rail-footer-snippet">
          <div style={{ fontWeight: 600 }}>Queue sorted by urgency, then age</div>
          {recentSnippet.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span className="eyebrow">Last events</span>
              {recentSnippet.map((t) => (
                <div key={t.seq} className="mono" style={{ fontSize: '0.75rem' }}>
                  #{t.seq} {t.caseId ?? 'GLOBAL'} t={formatSimClock(t.logicalTime, settings.timeFormat)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
