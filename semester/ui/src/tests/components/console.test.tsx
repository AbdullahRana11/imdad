import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { simApi } from '../../lib/api';
import type { WorldView } from '../../lib/schemas';

const HASH_A = '7e5d0e548565b114379d8b43c9f57e5164c7596e42b44c2bcf98a034c5e57d62';
const HASH_B = 'be5a9f9f3c76bdd0feb5bb400c59c5e45b277d7c476a464afbd8312edd4f5c50';

const SAMPLE_POLICY = `RULE crash_with_injury PRIORITY 50:\n  WHEN TAG "crash" AND HAZARD injury IS "reported"\n  THEN DISPATCH "ambulance", ACTION "suggest_dispatch", URGENCY "prompt_review"\n`;

function baseWorld(withCase = false): WorldView {
  return {
    runId: 'demo1',
    seq: withCase ? 2 : 0,
    now: 0,
    activePolicy: {
      hash: HASH_A,
      ruleCount: 1,
      rules: [{ name: 'crash_with_injury', priority: 50, sourceIndex: 0 }],
    },
    cases: withCase
      ? [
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
            pin: { zoneId: 'RWP', lon: 73.06, lat: 33.61, confirmed: true },
            decision: {
              action: 'suggest_dispatch',
              urgency: 'prompt_review',
              resources: ['ambulance'],
              rules: ['crash_with_injury'],
              notes: ['Suggest 1 ambulance'],
              policyHash: HASH_A,
              factsRevision: 1,
            },
            phase: 'held',
            missingCapabilities: [],
            alerts: [],
            candidates: {},
            openedSeq: 1,
            generation: 1,
          },
        ]
      : [],
    units: [
      { id: 'RWP-A1', homeZone: 'RWP', capability: 'ambulance', serviceable: true, status: withCase ? 'held' : 'available' },
      { id: 'SAD-A2', homeZone: 'SAD', capability: 'ambulance', serviceable: true, status: 'available' },
    ],
    bindings: withCase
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
    pendingOrder: withCase ? ['C1'] : [],
    alerts: [],
    traces: [],
  };
}

describe('Imdad Console component flows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.history.pushState({}, '', '/operations');
  });

  it('loads compound fixture, confirms reset modal, and confirms unit offline toggle', async () => {
    vi.spyOn(simApi, 'fetchState').mockResolvedValue(baseWorld(true));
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
    const resetSpy = vi.spyOn(simApi, 'resetRun').mockResolvedValue(baseWorld(false));
    const eventSpy = vi.spyOn(simApi, 'sendEvent').mockResolvedValue({
      runId: 'demo1',
      eventId: 'avail-1',
      seq: 4,
      eventType: 'availability',
      changedCaseIds: ['C1'],
      policyHash: HASH_A,
      logicalTime: 0,
      idempotentReplay: false,
    });

    render(<App />);

    // Verify persistent safety elements + case loads
    expect(await screen.findByRole('heading', { name: 'Case C1' })).toBeInTheDocument();
    expect(screen.getByText('SIMULATION ONLY')).toBeInTheDocument();
    expect(screen.getByText(/Not Rescue 1122 approved/i)).toBeInTheDocument();

    // Load Compound scenario
    fireEvent.click(screen.getByRole('button', { name: 'Load Compound' }));
    await waitFor(() => expect(loadSpy).toHaveBeenCalledWith('demo1', expect.any(String), 'compound'));

    // Set held unit RWP-A1 offline -> triggers confirmation modal
    const switches = screen.getAllByRole('switch');
    fireEvent.click(switches[0]!);
    expect(await screen.findByRole('dialog', { name: 'Set RWP-A1 Offline' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Set Offline' }));
    await waitFor(() =>
      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'availability',
          data: { unitId: 'RWP-A1', serviceable: false },
        }),
      ),
    );

    // Reset modal flow
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(await screen.findByRole('dialog', { name: 'Reset Simulation Run' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Reset' }));
    await waitFor(() => expect(resetSpy).toHaveBeenCalledWith('demo1', expect.any(String), 'demo'));
  });

  it('validates and activates candidate policy via confirmation dialog', async () => {
    window.history.pushState({}, '', '/policy');
    vi.spyOn(simApi, 'fetchState').mockResolvedValue(baseWorld(false));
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

    const valBtn = await screen.findByRole('button', { name: 'Validate' });
    fireEvent.click(valBtn);
    await waitFor(() => expect(validateSpy).toHaveBeenCalled());

    const actBtn = await screen.findByRole('button', { name: 'Activate Policy' });
    await waitFor(() => expect(actBtn).not.toBeDisabled());
    fireEvent.click(actBtn);

    expect(
      await screen.findByRole('dialog', { name: 'Activate Candidate Policy' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Activation' }));
    await waitFor(() =>
      expect(activateSpy).toHaveBeenCalledWith('demo1', expect.any(String), expect.any(String), HASH_A),
    );
  });
});
