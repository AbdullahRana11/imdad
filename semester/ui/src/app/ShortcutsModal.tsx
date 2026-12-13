import { Button, Kbd, Modal } from '../components/ui';

const SHORTCUTS: ReadonlyArray<{ keys: string[]; desc: string }> = [
  { keys: ['Ctrl / Cmd', 'K'], desc: 'Open quick command search (pages, scenarios, clock)' },
  { keys: ['J', 'K'], desc: 'Step to next / previous case on Operations' },
  { keys: ['G', 'O'], desc: 'Go to Operations' },
  { keys: ['G', 'P'], desc: 'Go to Rulebook editor' },
  { keys: ['G', 'A'], desc: 'Go to Audit trace' },
  { keys: ['?'], desc: 'Show keyboard shortcuts' },
  { keys: ['Esc'], desc: 'Close any dialog, drawer, or help popover' },
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      title="Keyboard shortcuts"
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
            <span style={{ fontSize: '0.9375rem', color: 'var(--ink-body)' }}>{s.desc}</span>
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
