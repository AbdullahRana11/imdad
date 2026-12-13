import type {
  Action,
  Capability,
  CasePhase,
  CaseSnapshot,
  UnitSnapshot,
  Urgency,
} from './schemas';

export const SYNTHETIC_ZONES: Readonly<
  Record<string, { x: number; y: number; label: string }>
> = {
  RWP: { x: 64, y: 56, label: 'RWP' },
  SAD: { x: 168, y: 32, label: 'SAD' },
  SAT: { x: 168, y: 116, label: 'SAT' },
  CHK: { x: 274, y: 74, label: 'CHK' },
  ISB: { x: 358, y: 116, label: 'ISB' },
  ISO: { x: 432, y: 42, label: 'ISO (isolated)' },
};

export const SYNTHETIC_EDGES: ReadonlyArray<readonly [string, string]> = [
  ['RWP', 'SAD'],
  ['RWP', 'SAT'],
  ['SAD', 'CHK'],
  ['SAT', 'CHK'],
  ['SAT', 'ISB'],
];

/** Formats logical seconds as mm:ss (e.g., 125 -> "02:05"). */
export function formatSimClock(totalSeconds: number, mode: 'mmss' | 'seconds' = 'mmss'): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (mode === 'seconds') {
    return `${safe} s`;
  }
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShortHash(hash: string, chars = 12): string {
  if (!hash) return '-';
  return hash.slice(0, chars);
}

export type UrgencyTone = 'critical' | 'high' | 'standard' | 'unknown' | 'info';

export function urgencyRank(urgency: Urgency | undefined): number {
  switch (urgency) {
    case 'prompt_review':
      return 3;
    case 'standard_review':
      return 2;
    case 'unknown':
    default:
      return 1;
  }
}

export function urgencyMeta(
  urgency: Urgency | undefined,
  casePhase?: CasePhase,
  hasAlert?: boolean,
): {
  tone: UrgencyTone;
  label: string;
  wire: string;
  explanation: string;
} {
  if (hasAlert && casePhase !== 'closed') {
    return {
      tone: 'critical',
      label: urgency === 'prompt_review' ? 'Prompt review (Alert)' : 'Escalated alert',
      wire: urgency ?? 'unknown',
      explanation:
        'An active simulation escalation (such as a unit shortage past the 60 s deadline or paused review) requires operator attention.',
    };
  }
  switch (urgency) {
    case 'prompt_review':
      return {
        tone: 'high',
        label: 'Prompt review',
        wire: 'prompt_review',
        explanation:
          'IDRL high-priority rule output (prompt_review): urgent incident indicators are present; suggested units await explicit operator review.',
      };
    case 'standard_review':
      return {
        tone: 'standard',
        label: 'Standard review',
        wire: 'standard_review',
        explanation:
          'IDRL standard-priority rule output (standard_review): incident requires routine verification before operator approval.',
      };
    case 'unknown':
    default:
      return {
        tone: 'unknown',
        label: 'Unknown / Clarify',
        wire: 'unknown',
        explanation:
          'IDRL fallback urgency (unknown): insufficient confirmed incident signals to suggest dispatch; clarification needed.',
      };
  }
}

export function phaseMeta(phase: CasePhase): {
  tone: UrgencyTone;
  label: string;
} {
  switch (phase) {
    case 'paused':
    case 'manual_review':
      return { tone: 'critical', label: phase === 'paused' ? 'Paused' : 'Manual review' };
    case 'needs_pin':
    case 'waiting':
    case 'partial':
    case 'review':
      return {
        tone: 'high',
        label:
          phase === 'needs_pin'
            ? 'Needs pin'
            : phase === 'waiting'
              ? 'Waiting'
              : phase === 'partial'
                ? 'Partial hold'
                : 'Review',
      };
    case 'held':
      return { tone: 'standard', label: 'Suggested hold' };
    case 'assigned':
      return { tone: 'info', label: 'Approved (sim)' };
    case 'closed':
    default:
      return { tone: 'unknown', label: 'Closed' };
  }
}

export function formatActionLabel(action: Action | undefined): string {
  switch (action) {
    case 'suggest_dispatch':
      return 'Suggest dispatch';
    case 'clarify':
      return 'Clarify facts';
    case 'review_referral':
      return 'Review referral';
    case 'review_non_emergency':
      return 'Review non-emergency';
    default:
      return 'Pending evaluation';
  }
}

export function sortCasesForQueue(
  cases: readonly CaseSnapshot[],
  pendingOrder: readonly string[],
): CaseSnapshot[] {
  const pendingRank = new Map<string, number>();
  pendingOrder.forEach((cid, idx) => pendingRank.set(cid, idx));

  return [...cases].sort((a, b) => {
    const aClosed = a.phase === 'closed' ? 1 : 0;
    const bClosed = b.phase === 'closed' ? 1 : 0;
    if (aClosed !== bClosed) return aClosed - bClosed;

    const aAlert = a.alerts.length > 0 ? 1 : 0;
    const bAlert = b.alerts.length > 0 ? 1 : 0;
    if (aAlert !== bAlert) return bAlert - aAlert;

    const uDiff = urgencyRank(b.decision?.urgency) - urgencyRank(a.decision?.urgency);
    if (uDiff !== 0) return uDiff;

    const aPend = pendingRank.get(a.caseId) ?? Number.MAX_SAFE_INTEGER;
    const bPend = pendingRank.get(b.caseId) ?? Number.MAX_SAFE_INTEGER;
    if (aPend !== bPend) return aPend - bPend;

    if (a.openedSeq !== b.openedSeq) return a.openedSeq - b.openedSeq;
    return a.caseId.localeCompare(b.caseId);
  });
}

export interface ZoneSummary {
  zoneId: string;
  totalUnits: number;
  availableByCap: Record<Capability, number>;
  totalByCap: Record<Capability, number>;
  offlineCount: number;
  boundCount: number;
}

export function aggregateZonesFromFleet(units: readonly UnitSnapshot[]): ZoneSummary[] {
  const map = new Map<string, ZoneSummary>();
  for (const u of units) {
    let z = map.get(u.homeZone);
    if (!z) {
      z = {
        zoneId: u.homeZone,
        totalUnits: 0,
        availableByCap: { ambulance: 0, fire: 0, rescue: 0 },
        totalByCap: { ambulance: 0, fire: 0, rescue: 0 },
        offlineCount: 0,
        boundCount: 0,
      };
      map.set(u.homeZone, z);
    }
    z.totalUnits += 1;
    z.totalByCap[u.capability] += 1;
    if (u.status === 'available') {
      z.availableByCap[u.capability] += 1;
    } else if (u.status === 'unavailable') {
      z.offlineCount += 1;
    } else {
      z.boundCount += 1;
    }
  }
  return Array.from(map.values()).sort((a, b) => a.zoneId.localeCompare(b.zoneId));
}
