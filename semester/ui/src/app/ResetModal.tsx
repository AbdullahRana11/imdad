import { useEffect, useState } from 'react';
import { Button, Input, Modal, Select, type SelectOption } from '../components/ui';
import type { FixtureName } from '../lib/api';

const FIXTURE_OPTIONS: ReadonlyArray<SelectOption<FixtureName>> = [
  { value: 'demo', label: 'Standard (5 units across 6 areas)' },
  { value: 'stress', label: 'Busy test (10 ambulances)' },
];

export function ResetModal({
  open,
  currentRunId,
  onClose,
  onConfirm,
  busy,
}: {
  open: boolean;
  currentRunId: string;
  onClose: () => void;
  onConfirm: (newRunId: string, fixture: FixtureName) => Promise<void>;
  busy: boolean;
}) {
  const [newRunId, setNewRunId] = useState('');
  const [fixture, setFixture] = useState<FixtureName>('demo');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setNewRunId(`run-${Date.now()}`);
      setFixture('demo');
      setValidationError(null);
    }
  }, [open]);

  const handleConfirm = async () => {
    const trimmed = newRunId.trim();
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(trimmed)) {
      setValidationError('New run name must use 1 to 64 letters, numbers, underscores or hyphens.');
      return;
    }
    if (trimmed === currentRunId) {
      setValidationError('New run name must be different from the current run.');
      return;
    }
    setValidationError(null);
    await onConfirm(trimmed, fixture);
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Reset this run"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" loading={busy} onClick={() => void handleConfirm()}>
            Reset run
          </Button>
        </>
      }
    >
      <p style={{ color: 'var(--ink-body)' }}>
        This clears all cases for run <strong className="mono">{currentRunId}</strong>. Export the
        journal first if you need it.
      </p>

      <Input
        label="New run name"
        mono
        value={newRunId}
        onChange={(e) => setNewRunId(e.target.value)}
        placeholder="e.g. demo2"
        hint="Letters, numbers, underscores or hyphens (must differ from current run)."
      />

      <Select
        label="Starting units"
        value={fixture}
        options={FIXTURE_OPTIONS}
        onChange={(val) => setFixture(val)}
      />

      {validationError && (
        <p role="alert" style={{ color: 'var(--urgency-critical-ink)', fontWeight: 600 }}>
          {validationError}
        </p>
      )}
    </Modal>
  );
}
