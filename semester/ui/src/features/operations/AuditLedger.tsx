import { m } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchIcon } from '../../components/icons/Icons';
import { Drawer, StatusLamp } from '../../components/ui';
import { formatSimClock } from '../../lib/format';
import type { Trace } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';

export function AuditLedger({ traces }: { traces: readonly Trace[] }) {
  const { settings, strings } = useSettings();
  const [filterText, setFilterText] = useState('');
  const [inspectTrace, setInspectTrace] = useState<Trace | null>(null);

  const visible = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const reversed = [...traces].reverse();
    if (!q) return reversed;
    return reversed.filter(
      (t) =>
        t.eventId.toLowerCase().includes(q) ||
        (t.caseId ?? 'global').toLowerCase().includes(q) ||
        t.matchedRules.some((r) => r.toLowerCase().includes(q)) ||
        t.actualChanges.some((c) => c.toLowerCase().includes(q)) ||
        t.rejectedReasons.some((r) => r.toLowerCase().includes(q)),
    );
  }, [traces, filterText]);

  return (
    <section className="right-half" aria-label="Audit trace ledger">
      <div className="rail-sticky-head">
        <div className="rail-head-top">
          <div>
            <span className="eyebrow">Ledger</span>
            <h2 style={{ fontSize: '1.25rem' }}>{strings.auditTitle}</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
              {traces.length} entries
            </span>
            <Link
              to="/audit"
              style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--brand)', textDecoration: 'none' }}
            >
              Full view
            </Link>
          </div>
        </div>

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
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter audit trace"
            aria-label="Filter audit trace"
            className="cmd-input"
            style={{ minHeight: 34, paddingInlineStart: 30, fontSize: '0.875rem' }}
          />
        </div>
      </div>

      <div className="rail-scroll">
        {visible.length === 0 ? (
          <p style={{ padding: '16px var(--space-panel)', color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
            No audit events recorded yet.
          </p>
        ) : (
          visible.map((tr, idx) => {
            const hasBlocked = tr.rejectedReasons.length > 0;
            const summary =
              tr.actualChanges.length > 0
                ? tr.actualChanges.join('; ')
                : tr.matchedRules.length > 0
                  ? `Matched ${tr.matchedRules.join(', ')}`
                  : `Event ${tr.eventId}`;

            return (
              <m.div
                key={tr.seq}
                className="ledger-row"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.18,
                  delay: Math.min(idx * 0.03, 0.18),
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--ink)', fontSize: '0.8125rem' }}>
                    #{tr.seq} {tr.caseId ?? 'GLOBAL'} t={formatSimClock(tr.logicalTime, settings.timeFormat)}
                  </span>
                  <button
                    type="button"
                    className="text-action-btn"
                    style={{ padding: 0, minHeight: 24, fontSize: '0.8125rem' }}
                    onClick={() => setInspectTrace(tr)}
                  >
                    Inspect detail
                  </button>
                </div>

                <div style={{ color: 'var(--ink-body)' }}>{summary}</div>

                {hasBlocked ? (
                  <StatusLamp tone="critical" label={`Blocked: ${tr.rejectedReasons.join(', ')}`} />
                ) : tr.actualChanges.length > 0 ? (
                  <StatusLamp tone="standard" label="COMMITTED" />
                ) : null}
              </m.div>
            );
          })
        )}
      </div>

      <Drawer
        open={inspectTrace !== null}
        title={inspectTrace ? `Trace #${inspectTrace.seq}` : 'Trace Detail'}
        onClose={() => setInspectTrace(null)}
      >
        {inspectTrace && (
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
        )}
      </Drawer>
    </section>
  );
}
