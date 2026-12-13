import { useState, type ReactNode } from 'react';
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  HelpIcon,
  PinIcon,
  ShieldIcon,
} from '../icons/Icons';
import type { UrgencyTone } from '../../lib/format';
import { Button } from './Button';

function toneClass(tone: UrgencyTone): string {
  switch (tone) {
    case 'critical':
      return 'tone-critical';
    case 'high':
      return 'tone-high';
    case 'standard':
      return 'tone-standard';
    case 'info':
      return 'tone-info';
    case 'unknown':
    default:
      return 'tone-unknown';
  }
}

function ToneIcon({ tone }: { tone: UrgencyTone }) {
  switch (tone) {
    case 'critical':
      return <AlertIcon size={15} />;
    case 'high':
      return <ClockIcon size={15} />;
    case 'standard':
      return <ShieldIcon size={15} />;
    case 'info':
      return <CheckIcon size={15} />;
    case 'unknown':
    default:
      return <HelpIcon size={15} />;
  }
}

export function UrgencyChip({
  tone,
  label,
  wireCode,
  compact = false,
  attentionOnce = false,
  tooltip,
}: {
  tone: UrgencyTone;
  label: string;
  wireCode?: string;
  compact?: boolean;
  attentionOnce?: boolean;
  tooltip?: string;
}) {
  return (
    <span
      className={`status-chip ${compact ? 'status-chip-compact' : ''} ${toneClass(tone)} ${attentionOnce ? 'attention-once' : ''}`.trim()}
      title={tooltip || wireCode}
      data-urgency={wireCode}
    >
      <ToneIcon tone={tone} />
      <span>{label}</span>
    </span>
  );
}

export function StatusChip({
  tone,
  label,
  icon,
  compact = false,
  className = '',
}: {
  tone: UrgencyTone;
  label: string;
  icon?: ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`status-chip ${compact ? 'status-chip-compact' : ''} ${toneClass(tone)} ${className}`.trim()}
    >
      {icon ?? <ToneIcon tone={tone} />}
      <span>{label}</span>
    </span>
  );
}

export function CopyButton({
  value,
  label = 'Copy',
  displayText,
}: {
  value: string;
  label?: string;
  displayText?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback in restricted headless environments
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 9px',
        minHeight: 32,
        borderRadius: 'var(--radius-control)',
        border: '1px solid rgba(134, 232, 190, 0.25)',
        background: 'rgba(4, 38, 27, 0.35)',
        color: 'inherit',
        cursor: 'pointer',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.8rem',
      }}
    >
      <span>{displayText ?? value}</span>
      {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
    </button>
  );
}

export function Kbd({ children }: { children: string }) {
  return <kbd className="cmd-kbd">{children}</kbd>;
}

export function Card({
  children,
  variant = 'card',
  className = '',
  style,
}: {
  children: ReactNode;
  variant?: 'panel' | 'card' | 'subtle';
  className?: string;
  style?: React.CSSProperties;
}) {
  const cls =
    variant === 'panel'
      ? 'cmd-panel'
      : variant === 'subtle'
        ? ''
        : 'cmd-card';

  return (
    <div
      className={`${cls} ${className}`.trim()}
      style={{
        ...(variant === 'subtle'
          ? {
              background: 'var(--surface-subtle)',
              border: '1px solid var(--hairline)',
              borderRadius: 'var(--radius-card)',
            }
          : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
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
  icon,
  actions,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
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
        padding: '36px 24px',
        gap: 14,
        minHeight: 280,
      }}
    >
      {icon ?? <PinIcon size={32} style={{ color: 'var(--brand)' }} />}
      <h3 style={{ fontSize: 'var(--text-2xl)' }}>{title}</h3>
      <p style={{ maxWidth: 480, color: 'var(--ink-muted)' }}>{description}</p>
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
        border: '1px solid var(--urgency-critical)',
        background: 'var(--urgency-critical-tint)',
        color: 'var(--urgency-critical-ink)',
        borderRadius: 'var(--radius-card)',
        padding: 18,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
        <AlertIcon size={20} />
        <span>{title}</span>
      </div>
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
