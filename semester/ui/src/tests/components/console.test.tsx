import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { simApi } from '../../lib/api';
import type { WorldView } from '../../lib/schemas';

const HASH_A = '7e5d0e548565b114379d8b43c9f57e5164c7596e42b44c2bcf98a034c5e57d62';
const HASH_B = 'be5a9f9f3c76bdd0feb5bb400c59c5e45b277d7c476a464afbd8312edd4f5c50';

const SAMPLE_POLICY = `RULE crash_with_injury PRIORITY 50:\n  WHEN TAG "crash" AND HAZARD injury IS "reported"\n  THEN DISPATCH "ambulance", ACTION "suggest_dispatch", URGENCY "prompt_review"\n`;

function worldWithCase(options: { confirmedPin?: boolean; heldUnit?: boolean } = {}): WorldView {
  const confirmed = options.confirmedPin ?? true;
  const held = options.heldUnit ?? true;
  return {
    runId: 'demo1',
    seq: 2,
    now: 0,
    activePolicy: {
      hash: HASH_A,
      ruleCount: 1,
      rules: [{ name: 'crash_with_injury', priority: 50, sourceIndex: 0 }],
    },
    cases: [
      {
        caseId: 'C1',
        revision: 1,
        facts: {
          tags: ['crash'],
          hazards: { injury: 'reported', fire: 'unknown', trapped: 'unknown' },
          affected: 2,
          placeText: 'Murree Road',
          evidenceFields: ['tags.crash', 'hazards.injury'],
          flags: [],
        },
        pin: confirmed ? { zoneId: 'RWP', lon: 73.06, lat: 33.61, confirmed: true } : null,
        decision: {
          action: 'suggest_dispatch',
          urgency: 'prompt_review',
          resources: ['ambulance'],
          rules: ['crash_with_injury'],
          notes: ['Suggest 1 ambulance'],
          policyHash: HASH_A,
          factsRevision: 1,
        },
        phase: confirmed ? (held ? 'held' : 'review') : 'needs_pin',
        missingCapabilities: [],
        alerts: [],
        candidates: confirmed
          ? {
              ambulance: [
                { unitId: 'RWP-A1', homeZone: 'RWP', capability: 'ambulance', etaSeconds: 240, eligible: true, exclusionReason: null },
              ],
            }
          : {},
        openedSeq: 1,
        generation: 1,
      },
    ],
    units: [
      { id: 'RWP-A1', homeZone: 'RWP', capability: 'ambulance', serviceable: true, status: held && confirmed ? 'held' : 'available' },
      { id: 'SAD-A2', homeZone: 'SAD', capability: 'ambulance', serviceable: true, status: 'available' },
    ],
    bindings:
      held && confirmed
        ? [
            {
              id: 'B-1-1',
              caseId: 'C1',
              unitId: 'RWP-A1',
              capability: 'ambulance',
              stage: 'held',
              createdAt: 0,
              expiresAt: 120,
              policyHash: HASH_A,
              factsRevision: 1,
              etaSeconds: 240,
            },
          ]
        : [],
    pendingOrder: ['C1'],
    alerts: [],
    traces: [
      {
        seq: 1,
        eventId: 'e-1',
        caseId: 'C1',
        cycleId: 1,
        factsRevision: 1,
        policyHash: HASH_A,
        matchedRules: ['crash_with_injury'],
        proposedEffects: ['DISPATCH:ambulance'],
        actualChanges: confirmed ? ['HOLD:RWP-A1:ambulance'] : [],
        rejectedReasons: confirmed ? [] : ['UNCONFIRMED_PIN'],
        oldUnitId: null,
        newUnitId: null,
        logicalTime: 0,
      },
    ],
  };
}

describe('Margalla Morning console component flows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.history.pushState({}, '', '/operations');
  });

  it('confirms location inline, toggles Plain/Engineer mode, and loads a scenario', async () => {
    vi.spyOn(simApi, 'fetchState').mockResolvedValue(
      worldWithCase({ confirmedPin: false, heldUnit: false }),
    );
    vi.spyOn(simApi, 'fetchPolicy').mockResolvedValue({
      source: SAMPLE_POLICY,
      hash: HASH_A,
      rules: [{ name: 'crash_with_injury', priority: 50, sourceIndex: 0 }],
    });
    const loadSpy = vi.spyOn(simApi, 'loadScenario').mockResolvedValue({
      runId: 'demo1',
      eventId: 'sc-1',
      seq: 3,
      eventType: 'scenario',
      changedCaseIds: ['C1'],
      policyHash: HASH_A,
      logicalTime: 0,
      idempotentReplay: false,
    });
    const eventSpy = vi.spyOn(simApi, 'sendEvent').mockResolvedValue({
      runId: 'demo1',
      eventId: 'pin-1',
      seq: 4,
      eventType: 'pin',
      changedCaseIds: ['C1'],
      policyHash: HASH_A,
      logicalTime: 0,
      idempotentReplay: false,
    });

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Vehicle crash with injuries' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Simulation only')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Confirm the incident location' }),
    ).toBeInTheDocument();

    // Switch Plain -> Engineer and back cleanly
    const techDetails = document.querySelector('details.tech-details') as HTMLDetailsElement;
    expect(techDetails.open).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Engineer' }));
    await waitFor(() => expect(techDetails.open).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Plain' }));
    await waitFor(() => expect(techDetails.open).toBe(false));

    // Confirm location using primary Next Action button
    fireEvent.click(screen.getByRole('button', { name: 'Confirm location' }));
    await waitFor(() =>
      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'pin',
          caseId: 'C1',
          data: expect.objectContaining({ zoneId: 'RWP', confirmed: true }),
        }),
      ),
    );

    // Load scenario from Clock Strip dropdown
    fireEvent.click(screen.getByRole('button', { name: 'Start a scenario' }));
    fireEvent.click(screen.getByRole('option', { name: 'Vehicle crash with fire & trapped people' }));
    await waitFor(() => expect(loadSpy).toHaveBeenCalledWith('demo1', expect.any(String), 'compound'));
  });

  it('approves unit, confirms taking reserved unit offline in Units drawer, closes case, and resets run', async () => {
    vi.spyOn(simApi, 'fetchState').mockResolvedValue(
      worldWithCase({ confirmedPin: true, heldUnit: true }),
    );
    vi.spyOn(simApi, 'fetchPolicy').mockResolvedValue({
      source: SAMPLE_POLICY,
      hash: HASH_A,
      rules: [{ name: 'crash_with_injury', priority: 50, sourceIndex: 0 }],
    });
    const resetSpy = vi.spyOn(simApi, 'resetRun').mockResolvedValue(
      worldWithCase({ confirmedPin: true, heldUnit: false }),
    );
    const eventSpy = vi.spyOn(simApi, 'sendEvent').mockResolvedValue({
      runId: 'demo1',
      eventId: 'ev-1',
      seq: 4,
      eventType: 'approve',
      changedCaseIds: ['C1'],
      policyHash: HASH_A,
      logicalTime: 0,
      idempotentReplay: false,
    });

    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'Review the suggested units' }),
    ).toBeInTheDocument();

    // Approve suggested unit
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() =>
      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'approve', caseId: 'C1' }),
      ),
    );

    // Open Units drawer and take reserved unit offline -> confirmation modal
    fireEvent.click(screen.getAllByRole('button', { name: /Units/i })[0]!);
    expect(await screen.findByRole('dialog', { name: /Units/i })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Take offline' })[0]!);
    const offlineDialog = await screen.findByRole('dialog', { name: 'Take RWP-A1 offline?' });
    fireEvent.click(within(offlineDialog).getByRole('button', { name: 'Take offline' }));
    await waitFor(() =>
      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'availability',
          data: { unitId: 'RWP-A1', serviceable: false },
        }),
      ),
    );

    // Close case confirmation
    fireEvent.click(screen.getByRole('button', { name: 'Close case' }));
    expect(await screen.findByRole('dialog', { name: 'Close case C1?' })).toBeInTheDocument();
    const dialogs = screen.getAllByRole('button', { name: 'Close case' });
    fireEvent.click(dialogs[dialogs.length - 1]!);
    await waitFor(() =>
      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'close', caseId: 'C1' }),
      ),
    );

    // Reset modal flow
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(await screen.findByRole('dialog', { name: 'Reset this run' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reset run' }));
    await waitFor(() => expect(resetSpy).toHaveBeenCalledWith('demo1', expect.any(String), 'demo'));
  });

  it('validates and activates candidate rulebook via confirmation modal', async () => {
    window.history.pushState({}, '', '/policy');
    vi.spyOn(simApi, 'fetchState').mockResolvedValue(worldWithCase());
    vi.spyOn(simApi, 'fetchPolicy').mockResolvedValue({
      source: SAMPLE_POLICY,
      hash: HASH_A,
      rules: [{ name: 'crash_with_injury', priority: 50, sourceIndex: 0 }],
    });
    const validateSpy = vi.spyOn(simApi, 'validatePolicy').mockResolvedValue({
      valid: true,
      diagnostics: [],
      candidateHash: HASH_B,
      rules: [{ name: 'crash_with_injury', priority: 50, sourceIndex: 0 }],
    });
    const activateSpy = vi.spyOn(simApi, 'activatePolicy').mockResolvedValue({
      runId: 'demo1',
      eventId: 'pol-1',
      seq: 5,
      newHash: HASH_B,
      policyHash: HASH_B,
      changedCaseIds: [],
      logicalTime: 0,
      idempotentReplay: false,
    });

    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'Check rules' }));
    await waitFor(() => expect(validateSpy).toHaveBeenCalled());

    const actBtn = await screen.findByRole('button', { name: 'Use this rulebook' });
    await waitFor(() => expect(actBtn).not.toBeDisabled());
    fireEvent.click(actBtn);

    expect(
      await screen.findByRole('dialog', { name: 'Use this rulebook?' }),
    ).toBeInTheDocument();
    const confirmBtns = screen.getAllByRole('button', { name: 'Use this rulebook' });
    fireEvent.click(confirmBtns[confirmBtns.length - 1]!);
    await waitFor(() =>
      expect(activateSpy).toHaveBeenCalledWith('demo1', expect.any(String), expect.any(String), HASH_A),
    );
  });
});
