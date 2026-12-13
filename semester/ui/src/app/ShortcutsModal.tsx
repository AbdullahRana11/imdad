import { Button, Kbd, Modal } from '../components/ui';

const SHORTCUTS: ReadonlyArray<{ keys: string[]; desc: string }> = [
  { keys: ['Ctrl / Cmd', 'K'], desc: 'Open Command Palette (jump to pages, scenarios, clock)' },
  { keys: ['J', 'K'], desc: 'Select next / previous case in Operations queue' },
  { keys: ['ArrowDown', 'ArrowUp'], desc: 'Move focus through cases in queue' },
  { keys: ['Enter'], desc: 'Open focused case detail' },
  { keys: ['G', 'O'], desc: 'Navigate to Operations' },
  { keys: ['G', 'P'], desc: 'Navigate to Policy Editor' },
  { keys: ['G', 'A'], desc: 'Navigate to Audit Trace' },
  { keys: ['?'], desc: 'Show keyboard shortcuts reference' },
  { keys: ['Esc'], desc: 'Close modal, drawer, or select menu' },
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      title="Keyboard Shortcuts"
      onClose={onClose}
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {SHORTCUTS.map((s) => (
          <div
            key={s.desc}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '6px 0',
              borderBottom: '1px solid var(--hairline)',
            }}
          >
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-body)' }}>{s.desc}</span>
            <span style={{ display: 'inline-flex', gap: 4, flexShrink: 0 }}>
              {s.keys.map((k) => (
                <Kbd key={k}>{k}</Kbd>
              ))}
            </span>
          </div>
        ))}
      </div>
    </Modal>
  );
}
