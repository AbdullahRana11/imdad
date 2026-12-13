import { m } from 'framer-motion';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CloseIcon, SearchIcon } from '../icons/Icons';
import { IconButton } from './Button';
import { Kbd } from './Chip';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    if (dialog) {
      const first = dialog.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? dialog).focus();
    }

    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialog) {
        const nodes = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (nodes.length === 0) return;
        const first = nodes[0]!;
        const last = nodes[nodes.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <m.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="modal-dialog"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <IconButton label="Close dialog" onClick={onClose}>
            <CloseIcon size={18} />
          </IconButton>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-actions">{footer}</div>}
      </m.div>
    </div>
  );
}

export function Drawer({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <IconButton label="Close panel" onClick={onClose}>
            <CloseIcon size={18} />
          </IconButton>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ConnectionIndicator({
  connected,
  lastUpdatedAt,
  reconnectingLabel,
  connectedLabel,
}: {
  connected: boolean;
  lastUpdatedAt: number | null;
  connectedLabel: string;
  reconnectingLabel: string;
}) {
  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    const refresh = () => {
      if (!lastUpdatedAt) {
        setSecondsAgo(0);
      } else {
        setSecondsAgo(Math.max(0, Math.floor((Date.now() - lastUpdatedAt) / 1000)));
      }
    };
    refresh();
    const id = window.setInterval(refresh, 1000);
    return () => window.clearInterval(id);
  }, [lastUpdatedAt]);

  const tip = lastUpdatedAt ? `Updated ${secondsAgo}s ago` : 'Awaiting first state sync';

  return (
    <span
      title={tip}
      aria-label={`${connected ? connectedLabel : reconnectingLabel}. ${tip}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        padding: '4px 10px',
        borderRadius: 'var(--radius-pill)',
        background: 'var(--topbar-surface)',
        border: '1px solid var(--topbar-border)',
        fontSize: '0.8125rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: connected ? 'var(--green-400)' : 'var(--urgency-high)',
        }}
      />
      <span>{connected ? connectedLabel : reconnectingLabel}</span>
    </span>
  );
}

export interface PaletteCommand {
  id: string;
  label: string;
  section: string;
  shortcut?: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  commands,
}: {
  open: boolean;
  onClose: () => void;
  commands: readonly PaletteCommand[];
}) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.section.toLowerCase().includes(q),
    );
  }, [commands, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
    }
  }, [open]);

  if (!open) return null;

  return (
    <Modal open={open} title="Command Palette" onClose={onClose}>
      <div style={{ position: 'relative' }}>
        <SearchIcon
          size={16}
          style={{
            position: 'absolute',
            insetInlineStart: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--ink-muted)',
          }}
        />
        <input
          type="text"
          value={query}
          autoFocus
          placeholder="Type a route or simulation action..."
          aria-label="Filter commands"
          className="cmd-input"
          style={{ paddingInlineStart: 36 }}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setSelectedIdx((i) => Math.max(0, i - 1));
            } else if (e.key === 'Enter' && filtered[selectedIdx]) {
              e.preventDefault();
              filtered[selectedIdx]!.run();
              onClose();
            }
          }}
        />
      </div>
      <ul className="palette-list" role="listbox" aria-label="Available commands">
        {filtered.length === 0 ? (
          <li style={{ padding: '14px 12px', color: 'var(--ink-muted)' }}>
            No matching commands found.
          </li>
        ) : (
          filtered.map((cmd, idx) => (
            <li key={cmd.id}>
              <button
                type="button"
                className={`palette-item ${idx === selectedIdx ? 'is-selected' : ''}`}
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => {
                  cmd.run();
                  onClose();
                }}
              >
                <span>
                  <span style={{ color: 'var(--ink-muted)', marginInlineEnd: 8, fontSize: '0.8rem' }}>
                    {cmd.section}
                  </span>
                  <strong style={{ fontWeight: 600 }}>{cmd.label}</strong>
                </span>
                {cmd.shortcut && <Kbd>{cmd.shortcut}</Kbd>}
              </button>
            </li>
          ))
        )}
      </ul>
    </Modal>
  );
}
