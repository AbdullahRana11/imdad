import { useEffect, useState } from 'react';
import { Button, Modal } from '../../components/ui';
import { useSim } from '../../lib/simStore';

interface TourStep {
  number: number;
  title: string;
  body: string;
}

const TOUR_STEPS: ReadonlyArray<TourStep> = [
  {
    number: 1,
    title: 'A report comes in',
    body: 'We started the real Compound crash scenario on your screen. Simulated incidents appear in the story column on the right.',
  },
  {
    number: 2,
    title: 'The system reads the facts',
    body: 'Imdad extracts simple facts from the report: what kind of emergency it is, any hazards like fire or trapped people, and whether a location is confirmed.',
  },
  {
    number: 3,
    title: 'It follows the rulebook',
    body: 'Every decision comes from visible if-then rules sorted by priority. You can read why each suggestion happened in the "Why this suggestion?" list.',
  },
  {
    number: 4,
    title: 'It suggests units',
    body: 'Once you confirm a simulated area, Imdad ranks the closest free simulated units and temporarily reserves them for 2 minutes. Nothing is dispatched automatically.',
  },
  {
    number: 5,
    title: 'You approve or change',
    body: 'A human operator always stays in control. Review each suggested unit and click Approve when ready, or close the case.',
  },
  {
    number: 6,
    title: 'Everything is logged',
    body: 'Every report, location confirmation, rule check, and approval is saved in plain language inside Activity log and Audit trace, and can be exported as a journal.',
  },
];

/**
 * 6-step skippable, keyboard-accessible guided tour over the real UI with a real scenario loaded.
 */
export function GuidedTour({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { world, loadScenario, connected } = useSim();
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    setStepIdx(0);
    if (connected && world && world.cases.length === 0) {
      void loadScenario('compound');
    }
  }, [open, connected, world, loadScenario]);

  const step = TOUR_STEPS[stepIdx]!;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  return (
    <Modal
      open={open}
      title={`How Imdad works (Step ${step.number} of ${TOUR_STEPS.length})`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Skip tour
          </Button>
          {stepIdx > 0 && (
            <Button variant="secondary" onClick={() => setStepIdx((i) => Math.max(0, i - 1))}>
              Back
            </Button>
          )}
          {!isLast ? (
            <Button variant="primary" onClick={() => setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}>
              Next step
            </Button>
          ) : (
            <Button variant="primary" onClick={onClose}>
              Finish tour
            </Button>
          )}
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          aria-hidden="true"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, 1fr)',
            gap: 6,
          }}
        >
          {TOUR_STEPS.map((s, idx) => (
            <div
              key={s.number}
              style={{
                height: 4,
                borderRadius: 2,
                background: idx <= stepIdx ? 'var(--fresh-500)' : 'var(--hairline)',
              }}
            />
          ))}
        </div>

        <h3 style={{ fontSize: '1.375rem' }}>{step.title}</h3>
        <p style={{ color: 'var(--ink-body)', fontSize: '1rem', lineHeight: 1.55 }}>{step.body}</p>
        <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
          Simulation reminder: units, travel times, and reports shown behind this tour are all educational simulations.
        </p>
      </div>
    </Modal>
  );
}
