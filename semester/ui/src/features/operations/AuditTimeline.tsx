import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui';
import { formatSimClock } from '../../lib/format';
import type { Trace } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';

export function AuditTimeline({ traces }: { traces: readonly Trace[] }) {
  const { settings, strings } = useSettings();
  const [filterText, setFilterText] = useState('');
  const [expandedSeq, setExpandedSeq] = useState<number | null>(null);

  const visible = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const reversed = [...traces].reverse();
    if (!q) return reversed;
    return reversed.filter(
      (t) =>
        t.eventId.toLowerCase().includes(q) ||
        (t.caseId ?? 'global').toLowerCase().includes(q) ||
        t.matchedRules.some((r) => r.toLowerCase().includes(q)) ||
        t.actualChanges.some((c) => c.toLowerCase().includes(q)),
    );
  }, [traces, filterText]);

  return (
    <Card variant="panel" className="timeline-pane" style={{ padding: 0 }}>
      <div className="panel-sticky-head">
        <div className="panel-head-row">
          <h2>{strings.auditTitle}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="mono" style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
              {traces.length} entries
            </span>
            <Link to="/audit" style={{ fontSize: 'var(--text-sm)', color: 'var(--brand)', fontWeight: 700, textDecoration: 'none' }}>
              Full view
            </Link>
          </div>
        </div>

        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter audit trace..."
          aria-label="Filter audit trace"
          className="cmd-input"
          style={{ minHeight: 36, fontSize: 'var(--text-sm)' }}
        />
      </div>

      <div className="panel-scroll-body">
        {visible.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', fontSize: 'var(--text-sm)' }}>
            No audit events recorded yet.
          </p>
        ) : (
          visible.map((tr) => {
            const expanded = expandedSeq === tr.seq;
            return (
              <div key={tr.seq} className="trace-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--ink)' }}>
                    #{tr.seq} · {tr.caseId || 'GLOBAL'}
                  </span>
                  <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    t={formatSimClock(tr.logicalTime, settings.timeFormat)}
                  </span>
                </div>

                <div style={{ color: 'var(--ink-body)' }}>
                  {tr.actualChanges.length > 0
                    ? tr.actualChanges.join('; ')
                    : tr.matchedRules.length > 0
                      ? `Matched ${tr.matchedRules.join(', ')}`
                      : `Event ${tr.eventId}`}
                </div>

                {tr.rejectedReasons.length > 0 && (
                  <div style={{ color: 'var(--urgency-critical-ink)', fontWeight: 600 }}>
                    Blocked: {tr.rejectedReasons.join(', ')}
                  </div>
                )}

                <button
                  type="button"
                  className="trace-detail-btn"
                  aria-expanded={expanded}
                  onClick={() => setExpandedSeq(expanded ? null : tr.seq)}
                >
                  {expanded ? 'Hide detail' : 'Inspect detail'}
                </button>

                {expanded && (
                  <pre
                    className="mono"
                    style={{
                      margin: 0,
                      padding: 8,
                      borderRadius: 'var(--radius-control)',
                      background: 'var(--surface-subtle)',
                      fontSize: '0.78rem',
                      overflowX: 'auto',
                    }}
                  >
                    {JSON.stringify(tr, null, 2)}
                  </pre>
                )}
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
