import { describe, expect, it } from 'vitest';
import {
  aggregateZonesFromFleet,
  formatSimClock,
  sortCasesForQueue,
} from '../../lib/format';
import { formatStraightLine, haversineKm } from '../../lib/geo';
import { humanizeRule, plainUrgency } from '../../lib/plain';
import { computePolicyDiffLite } from '../../lib/policyDiff';
import type { CaseSnapshot, PolicyRuleMeta, UnitSnapshot } from '../../lib/schemas';

function makeCase(
  caseId: string,
  urgency: 'prompt_review' | 'standard_review' | 'unknown',
  phase: CaseSnapshot['phase'],
  openedSeq: number,
  hasAlert = false,
): CaseSnapshot {
  return {
    caseId,
    revision: 1,
    facts: {
      tags: ['crash'],
      hazards: { injury: 'reported', fire: 'unknown', trapped: 'unknown' },
      affected: 1,
      placeText: 'Murree Road',
      evidenceFields: ['tags.crash'],
      flags: [],
    },
    pin: { zoneId: 'RWP', lon: 73.05, lat: 33.6, confirmed: true },
    decision: {
      action: 'suggest_dispatch',
      urgency,
      resources: ['ambulance'],
      rules: ['crash_with_injury'],
      notes: [],
      policyHash: 'a'.repeat(64),
      factsRevision: 1,
    },
    phase,
    missingCapabilities: [],
    alerts: hasAlert
      ? [{ code: 'SHORTAGE_60S', caseId, message: 'No ambulance available', createdAt: 60, missingCapabilities: ['ambulance'] }]
      : [],
    candidates: {},
    openedSeq,
    generation: 1,
  };
}

describe('formatSimClock', () => {
  it('formats mm:ss and raw seconds accurately', () => {
    expect(formatSimClock(0, 'mmss')).toBe('00:00');
    expect(formatSimClock(65, 'mmss')).toBe('01:05');
    expect(formatSimClock(125, 'mmss')).toBe('02:05');
    expect(formatSimClock(125, 'seconds')).toBe('125 s');
  });
});

describe('sortCasesForQueue', () => {
  it('orders active alerts first, then urgency descending, then closed last', () => {
    const cases = [
      makeCase('C1', 'unknown', 'review', 1),
      makeCase('C2', 'prompt_review', 'closed', 2),
      makeCase('C3', 'standard_review', 'held', 3),
      makeCase('C4', 'prompt_review', 'waiting', 4),
      makeCase('C5', 'standard_review', 'waiting', 5, true),
    ];

    const sorted = sortCasesForQueue(cases, ['C3', 'C4', 'C1', 'C5']);
    expect(sorted.map((c) => c.caseId)).toEqual(['C5', 'C4', 'C3', 'C1', 'C2']);
  });
});

describe('aggregateZonesFromFleet', () => {
  it('aggregates available, bound, and offline counts strictly from unit roster', () => {
    const units: UnitSnapshot[] = [
      { id: 'RWP-A1', homeZone: 'RWP', capability: 'ambulance', serviceable: true, status: 'available' },
      { id: 'RWP-A2', homeZone: 'RWP', capability: 'ambulance', serviceable: true, status: 'held' },
      { id: 'CHK-R1', homeZone: 'CHK', capability: 'rescue', serviceable: false, status: 'unavailable' },
    ];
    const zones = aggregateZonesFromFleet(units);
    expect(zones.map((z) => z.zoneId)).toEqual(['CHK', 'RWP']);
    const rwp = zones.find((z) => z.zoneId === 'RWP')!;
    expect(rwp.availableByCap.ambulance).toBe(1);
    expect(rwp.boundCount).toBe(1);
    const chk = zones.find((z) => z.zoneId === 'CHK')!;
    expect(chk.offlineCount).toBe(1);
    expect(chk.availableByCap.rescue).toBe(0);
  });
});

describe('computePolicyDiffLite', () => {
  it('computes added, removed, priority-changed, and unchanged rules', () => {
    const active: PolicyRuleMeta[] = [
      { name: 'r_keep', priority: 50, sourceIndex: 0 },
      { name: 'r_change', priority: 30, sourceIndex: 1 },
      { name: 'r_drop', priority: 10, sourceIndex: 2 },
    ];
    const candidate: PolicyRuleMeta[] = [
      { name: 'r_keep', priority: 50, sourceIndex: 0 },
      { name: 'r_change', priority: 75, sourceIndex: 1 },
      { name: 'r_new', priority: 20, sourceIndex: 2 },
    ];

    const diff = computePolicyDiffLite(active, candidate);
    expect(diff.addedCount).toBe(1);
    expect(diff.removedCount).toBe(1);
    expect(diff.changedCount).toBe(1);
    expect(diff.unchangedCount).toBe(1);
    expect(diff.entries.map((e) => `${e.kind}:${e.name}`)).toEqual([
      'priority_changed:r_change',
      'added:r_new',
      'removed:r_drop',
    ]);
  });
});

describe('straight-line distance & plain language helpers', () => {
  it('computes realistic Rawalpindi-Islamabad great-circle distance and plain label', () => {
    const km = haversineKm([73.06, 33.61], [73.048, 33.684]);
    expect(km).toBeGreaterThan(7);
    expect(km).toBeLessThan(10);
    expect(formatStraightLine(km)).toContain('km in a straight line');
    expect(formatStraightLine(0.5)).toBe('under 1 km in a straight line');
  });

  it('humanizes rule names and urgencies cleanly without jargon', () => {
    expect(humanizeRule('crash_with_entrapment_and_fire')).toBe('Crash with entrapment and fire');
    expect(plainUrgency('prompt_review').label).toBe('Needs your review soon');
    expect(plainUrgency('standard_review').label).toBe('Review when ready');
    expect(plainUrgency('unknown').label).toBe('Not enough detail yet');
  });
});
