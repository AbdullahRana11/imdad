import { useState, type ReactNode } from 'react';
import { CopyIcon } from '../icons/Icons';
import type { UrgencyTone } from '../../lib/format';
import { Button } from './Button';

function UrgencyShape({ tone }: { tone: UrgencyTone }) {
  // Distinct non-color shape per severity level (triangle / diamond / square / circle)
  switch (tone) {
    case 'critical':
      return (
        <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M6 1.2L11 10.5H1L6 1.2Z" fill="currentColor" />
        </svg>
      );
    case 'high':
      return (
        <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M6 1L11 6L6 11L1 6L6 1Z" fill="currentColor" />
        </svg>
      );
    case 'standard':
      return (
        <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
          <rect x="2" y="2" width="8" height="8" fill="currentColor" />
        </svg>
      );
    case 'info':
      return (
        <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
          <circle cx="6" cy="6" r="4.5" fill="currentColor" />
        </svg>
      );
    case 'unknown':
    default:
      return (
        <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
          <rect x="2" y="5" width="8" height="2" fill="currentColor" />
        </svg>
      );
  }
}

/**
 * Sole chip style in Field Instrument: solid rectangular 2px urgency tag
 * always pairing shape + AAA text label + semantic color.
 */
export function UrgencyTag({
  tone,
  label,
  wireCode,
  attentionOnce = false,
  tooltip,
}: {
  tone: UrgencyTone;
  label: string;
  wireCode?: string;
  attentionOnce?: boolean;
  tooltip?: string;
}) {
  return (
    <span
      className={`urgency-tag urgency-${tone} ${attentionOnce ? 'attention-once' : ''}`.trim()}
      title={tooltip || wireCode}
      data-urgency={wireCode}
    >
      <UrgencyShape tone={tone} />
      <span>{label}</span>
    </span>
  );
}

/**
 * Typography-first status readout: 8px lamp + 14px+ mono label without pill chrome.
 */
export function StatusLamp({
  tone,
  label,
  className = '',
}: {
  tone: UrgencyTone;
  label: string;
  className?: string;
}) {
  return (
    <span className={`status-lamp lamp-${tone} ${className}`.trim()}>
      <span className="lamp-dot" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export interface DefinitionEntry {
  key: string;
  label: string;
  value: ReactNode;
  missing?: boolean;
  missingNote?: string;
}

export function DefinitionList({ items }: { items: readonly DefinitionEntry[] }) {
  return (
    <dl className="def-list" style={{ margin: 0 }}>
      {items.map((item) => (
        <div key={item.key} className="def-item">
          <dt className="def-term">{item.label}</dt>
          <dd
            className={`def-val ${item.missing ? 'def-missing' : ''}`}
            style={{ margin: 0 }}
          >
            <span>{item.value}</span>
            {item.missing && item.missingNote && (
              <span
                style={{
                  display: 'block',
                  marginTop: 2,
                  fontSize: '0.8125rem',
                  fontStyle: 'normal',
                  color: 'var(--ink-muted)',
                }}
              >
                {item.missingNote}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function CopyButton({
  value,
  label = 'Copy',
  displayText,
  onDark = true,
}: {
  value: string;
  label?: string;
  displayText?: string;
  onDark?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restriction in headless tests
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      style={{
        appearance: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '2px 7px',
        minHeight: 28,
        borderRadius: 'var(--radius-control)',
        border: onDark ? '1px solid rgba(255,255,255,0.2)' : '1px solid var(--hairline-strong)',
        background: onDark ? 'rgba(7, 26, 20, 0.45)' : 'var(--paper)',
        color: onDark ? 'var(--on-dark)' : 'var(--ink)',
        cursor: 'pointer',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.8125rem',
      }}
    >
      <span>{copied ? 'COPIED' : (displayText ?? value)}</span>
      <CopyIcon size={13} />
    </button>
  );
}

export function Kbd({ children }: { children: string }) {
  return <kbd className="cmd-kbd">{children}</kbd>;
}

export function Skeleton({
  width = '100%',
  height = 18,
}: {
  width?: string | number;
  height?: string | number;
}) {
  return <div className="cmd-skeleton" style={{ width, height }} aria-hidden="true" />;
}

export function EmptyState({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '32px 20px',
        gap: 12,
        borderTop: '1px solid var(--hairline)',
        borderBottom: '1px solid var(--hairline)',
      }}
    >
      <h3 style={{ fontSize: '1.375rem' }}>{title}</h3>
      <p style={{ maxWidth: 460, color: 'var(--ink-muted)' }}>{description}</p>
      {actions && (
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
          {actions}
        </div>
      )}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  details,
  onRetry,
}: {
  title: string;
  message: string;
  details?: string;
  onRetry?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copyDetails = async () => {
    try {
      await navigator.clipboard.writeText(details ?? message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="alert"
      style={{
        borderLeft: '3px solid var(--urgency-critical)',
        borderTop: '1px solid var(--hairline)',
        borderRight: '1px solid var(--hairline)',
        borderBottom: '1px solid var(--hairline)',
        background: 'var(--urgency-critical-tint)',
        color: 'var(--urgency-critical-ink)',
        borderRadius: 'var(--radius-control)',
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <strong style={{ fontSize: '1rem' }}>{title}</strong>
      <p>{message}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {onRetry && (
          <Button variant="primary" size="sm" onClick={onRetry}>
            Retry
          </Button>
        )}
        {details && (
          <Button variant="ghost" size="sm" onClick={() => void copyDetails()}>
            {copied ? 'Technical details copied' : 'Copy technical details'}
          </Button>
        )}
      </div>
    </div>
  );
}
