import { useEffect, useState } from 'react';
import { Button, Input, Modal, Select, type SelectOption } from '../components/ui';
import type { FixtureName } from '../lib/api';

const FIXTURE_OPTIONS: ReadonlyArray<SelectOption<FixtureName>> = [
  { value: 'demo', label: 'demo (5 units, 6 zones)' },
  { value: 'stress', label: 'stress (10 ambulances A01-A10)' },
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
      setValidationError('New Run ID must be 1 to 64 alphanumeric, underscore, or hyphen characters.');
      return;
    }
    if (trimmed === currentRunId) {
      setValidationError('New Run ID must differ from the active run ID.');
      return;
    }
    setValidationError(null);
    await onConfirm(trimmed, fixture);
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Reset Simulation Run"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" loading={busy} onClick={() => void handleConfirm()}>
            Confirm Reset
          </Button>
        </>
      }
    >
      <p style={{ color: 'var(--ink-body)' }}>
        This clears all cases and the audit trace for run <strong className="mono">{currentRunId}</strong>.
        Export the journal first if you need it.
      </p>

      <Input
        label="New Run ID"
        mono
        value={newRunId}
        onChange={(e) => setNewRunId(e.target.value)}
        placeholder="e.g. demo2"
        hint="Alphanumeric, underscore, or hyphen (must differ from current run ID)."
      />

      <Select
        label="Fixture"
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
