import { describe, expect, it } from 'vitest';
import {
  buildWhy,
  caseHeadline,
  deriveNextAction,
  deriveProgress,
  plainTrace,
} from '../../lib/plain';
import type { Binding, CaseSnapshot, Trace } from '../../lib/schemas';

const HASH = '7e5d0e548565b114379d8b43c9f57e5164c7596e42b44c2bcf98a034c5e57d62';

function makeCase(overrides: Partial<CaseSnapshot> = {}): CaseSnapshot {
  return {
    caseId: 'C1',
    revision: 1,
    facts: {
      tags: ['crash', 'fire'],
      hazards: { injury: 'unknown', fire: 'reported', trapped: 'reported' },
      affected: null,
      placeText: null,
      evidenceFields: ['tags.crash', 'hazards.fire', 'hazards.trapped'],
      flags: [],
    },
    pin: null,
    decision: {
      action: 'suggest_dispatch',
      urgency: 'prompt_review',
      resources: ['ambulance', 'fire', 'rescue'],
      rules: ['crash_with_entrapment_and_fire', 'unlocated_emergency_clarify'],
      notes: ['Compound vehicle crash with active fire and trapped occupants.'],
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

describe('plain story step derivation & explanations', () => {
  it('blocks step 2 (Location confirmed) and sets next action to confirm_location when pin is missing', () => {
    const c = makeCase();
    const steps = deriveProgress(c, []);
    expect(steps.map((s) => `${s.number}:${s.state}`)).toEqual([
      '1:done',
      '2:blocked',
      '3:upcoming',
      '4:upcoming',
    ]);
    expect(deriveNextAction(c, [])).toEqual({ kind: 'confirm_location' });
  });

  it('activates step 4 (Your decision) with review_units when units are reserved', () => {
    const c = makeCase({
      phase: 'held',
      pin: { zoneId: 'RWP', lon: 73.06, lat: 33.61, confirmed: true },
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

    const steps = deriveProgress(c, [binding]);
    expect(steps.map((s) => `${s.number}:${s.state}`)).toEqual([
      '1:done',
      '2:done',
      '3:done',
      '4:current',
    ]);
    const next = deriveNextAction(c, [binding]);
    expect(next.kind).toBe('review_units');
  });

  it('builds caseHeadline only from real facts and falls back to Case ID', () => {
    expect(caseHeadline(makeCase())).toBe('Vehicle crash with fire and trapped people');
    expect(
      caseHeadline(
        makeCase({
          facts: {
            tags: [],
            hazards: { injury: 'unknown', fire: 'unknown', trapped: 'unknown' },
            affected: null,
            placeText: null,
            evidenceFields: [],
            flags: [],
          },
        }),
      ),
    ).toBe('Case C1');
  });

  it('builds plain sentences linking triggered rules in Why this suggestion', () => {
    const why = buildWhy(makeCase());
    expect(why.length).toBeGreaterThanOrEqual(2);
    expect(why.some((line) => line.parts.some((p) => 'rule' in p && p.rule === 'crash_with_entrapment_and_fire'))).toBe(true);
  });

  it('translates technical audit traces into plain sentences', () => {
    const blocked: Trace = {
      seq: 1,
      eventId: 'e1',
      caseId: 'C1',
      cycleId: 1,
      factsRevision: 1,
      policyHash: HASH,
      matchedRules: ['crash_with_entrapment_and_fire'],
      proposedEffects: ['DISPATCH:ambulance'],
      actualChanges: [],
      rejectedReasons: ['UNCONFIRMED_PIN'],
      oldUnitId: null,
      newUnitId: null,
      logicalTime: 0,
    };
    const pt = plainTrace(blocked);
    expect(pt.sentence).toContain('Waiting for a confirmed location');
    expect(pt.outcome.tone).toBe('critical');
  });
});
