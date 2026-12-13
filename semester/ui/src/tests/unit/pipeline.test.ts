import { describe, expect, it } from 'vitest';
import {
  buildTimeRulerTicks,
  computeZoneHops,
  deriveCasePipeline,
} from '../../lib/pipeline';
import type { Binding, CaseSnapshot, Trace } from '../../lib/schemas';

const HASH = 'a'.repeat(64);

function makeCase(overrides: Partial<CaseSnapshot> = {}): CaseSnapshot {
  return {
    caseId: 'C1',
    revision: 1,
    facts: {
      tags: ['crash'],
      hazards: { injury: 'reported', fire: 'unknown', trapped: 'unknown' },
      affected: 2,
      placeText: 'Murree Road',
      evidenceFields: ['tags.crash'],
      flags: [],
    },
    pin: null,
    decision: {
      action: 'suggest_dispatch',
      urgency: 'prompt_review',
      resources: ['ambulance'],
      rules: ['crash_with_injury'],
      notes: [],
      policyHash: HASH,
      factsRevision: 1,
    },
    phase: 'needs_pin',
    missingCapabilities: [],
    alerts: [],
    candidates: {},
    openedSeq: 1,
    generation: 1,
    ...overrides,
  };
}

describe('deriveCasePipeline', () => {
  it('marks Pin confirmed as blocked with UNCONFIRMED_PIN when pin is missing', () => {
    const c = makeCase({ phase: 'needs_pin', pin: null });
    const trace: Trace = {
      seq: 1,
      eventId: 'e1',
      caseId: 'C1',
      cycleId: 1,
      factsRevision: 1,
      policyHash: HASH,
      matchedRules: ['crash_with_injury'],
      proposedEffects: [],
      actualChanges: [],
      rejectedReasons: ['UNCONFIRMED_PIN'],
      oldUnitId: null,
      newUnitId: null,
      logicalTime: 0,
    };

    const steps = deriveCasePipeline(c, [], [trace]);
    expect(steps.map((s) => `${s.id}:${s.status}`)).toEqual([
      'facts:done',
      'pin:blocked',
      'routing:pending',
      'suggestion:pending',
      'review:pending',
    ]);
    expect(steps[1]?.blockerCode).toBe('UNCONFIRMED_PIN');
  });

  it('marks Operator review as active when unit binding is held', () => {
    const c = makeCase({
      phase: 'held',
      pin: { zoneId: 'RWP', lon: 73.05, lat: 33.61, confirmed: true },
      candidates: {
        ambulance: [
          { unitId: 'RWP-A1', homeZone: 'RWP', capability: 'ambulance', etaSeconds: 240, eligible: true, exclusionReason: null },
        ],
      },
    });
    const binding: Binding = {
      id: 'B-1',
      caseId: 'C1',
      unitId: 'RWP-A1',
      capability: 'ambulance',
      stage: 'held',
      createdAt: 0,
      expiresAt: 120,
      policyHash: HASH,
      factsRevision: 1,
      etaSeconds: 240,
    };

    const steps = deriveCasePipeline(c, [binding], []);
    expect(steps.map((s) => `${s.id}:${s.status}`)).toEqual([
      'facts:done',
      'pin:done',
      'routing:done',
      'suggestion:done',
      'review:active',
    ]);
  });

  it('marks Suggestion ready as blocked on HOLD_EXPIRED when paused', () => {
    const c = makeCase({
      phase: 'paused',
      pin: { zoneId: 'RWP', lon: 73.05, lat: 33.61, confirmed: true },
      candidates: { ambulance: [] },
      alerts: [{ code: 'HOLD_EXPIRED', caseId: 'C1', message: 'Expired at 120s', createdAt: 120, missingCapabilities: [] }],
    });
    const steps = deriveCasePipeline(c, [], []);
    expect(steps[3]?.status).toBe('blocked');
    expect(steps[3]?.blockerCode).toBe('HOLD_EXPIRED');
  });
});

describe('computeZoneHops', () => {
  it('computes shortest synthetic graph hops and omits disconnected ISO', () => {
    const hops = computeZoneHops('RWP');
    expect(hops).toEqual({ RWP: 0, SAD: 1, SAT: 1, CHK: 2, ISB: 2 });
    expect(hops.ISO).toBeUndefined();
  });
});

describe('buildTimeRulerTicks', () => {
  it('adapts interval cleanly from 1s to 10s to 60s and marks blocked events', () => {
    const tShort = buildTimeRulerTicks(5, []);
    expect(tShort.stepSeconds).toBe(1);

    const tMed = buildTimeRulerTicks(65, []);
    expect(tMed.stepSeconds).toBe(10);

    const tLong = buildTimeRulerTicks(180, [
      {
        seq: 1,
        eventId: 'e1',
        caseId: 'C1',
        cycleId: 1,
        factsRevision: 1,
        policyHash: HASH,
        matchedRules: [],
        proposedEffects: [],
        actualChanges: [],
        rejectedReasons: ['UNCONFIRMED_PIN'],
        oldUnitId: null,
        newUnitId: null,
        logicalTime: 60,
      },
    ]);
    expect(tLong.stepSeconds).toBe(60);
    expect(tLong.markers[0]?.blocked).toBe(true);
  });
});
