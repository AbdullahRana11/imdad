import { SYNTHETIC_EDGES } from './format';
import type { Binding, CaseSnapshot, Trace } from './schemas';

export type PipelineStepId = 'facts' | 'pin' | 'routing' | 'suggestion' | 'review';
export type PipelineStepStatus = 'done' | 'active' | 'blocked' | 'pending';

export interface PipelineStep {
  id: PipelineStepId;
  label: string;
  status: PipelineStepStatus;
  blockerCode?: string;
  detail: string;
}

/**
 * Derives the 5 operator-visible workflow stages strictly from real CaseSnapshot,
 * active Binding[], and recent Trace[] state returned by the simulator.
 */
export function deriveCasePipeline(
  c: CaseSnapshot,
  bindings: readonly Binding[],
  traces: readonly Trace[],
): PipelineStep[] {
  const caseBindings = bindings.filter((b) => b.caseId === c.caseId);
  const latestTrace = [...traces].reverse().find((t) => t.caseId === c.caseId);
  const gateConflict = c.alerts.find((a) => a.code === 'POLICY_CONFLICT');
  const holdExpiredAlert = c.alerts.find((a) => a.code === 'HOLD_EXPIRED');
  const shortageAlert = c.alerts.find((a) => a.code === 'SHORTAGE');

  const needsDispatch =
    c.decision?.action === 'suggest_dispatch' && c.decision.resources.length > 0;
  const pinConfirmed = Boolean(c.pin?.confirmed);
  const routingComputed = Object.keys(c.candidates).length > 0;

  // 1. Facts read
  const factsStep: PipelineStep = {
    id: 'facts',
    label: 'Facts read',
    status: c.revision >= 1 ? 'done' : 'pending',
    detail: `Revision ${c.revision} normalized (${c.facts.tags.join(', ') || 'no tags'})`,
  };

  // 2. Pin confirmed
  let pinStep: PipelineStep;
  if (pinConfirmed && c.pin) {
    pinStep = {
      id: 'pin',
      label: 'Pin confirmed',
      status: 'done',
      detail: `Confirmed in zone ${c.pin.zoneId}`,
    };
  } else if (c.phase === 'needs_pin' || (needsDispatch && !pinConfirmed)) {
    const blockedTrace = latestTrace?.rejectedReasons.find((r) => r.includes('UNCONFIRMED_PIN'));
    pinStep = {
      id: 'pin',
      label: 'Pin confirmed',
      status: 'blocked',
      blockerCode: blockedTrace || 'UNCONFIRMED_PIN',
      detail: 'Holds stay blocked until a simulated pin is confirmed.',
    };
  } else {
    pinStep = {
      id: 'pin',
      label: 'Pin confirmed',
      status: 'pending',
      detail: 'No confirmed pin recorded yet.',
    };
  }

  // 3. Routing computed
  let routingStep: PipelineStep;
  if (gateConflict || c.phase === 'manual_review') {
    routingStep = {
      id: 'routing',
      label: 'Routing computed',
      status: 'blocked',
      blockerCode: 'POLICY_CONFLICT',
      detail: gateConflict?.message ?? 'Execution safety gate flagged a policy conflict.',
    };
  } else if (routingComputed) {
    const totalCandidates = Object.values(c.candidates).reduce((acc, arr) => acc + arr.length, 0);
    routingStep = {
      id: 'routing',
      label: 'Routing computed',
      status: 'done',
      detail: `Evaluated ${totalCandidates} unit candidate(s) across synthetic zones.`,
    };
  } else if (c.phase === 'waiting' && pinConfirmed && c.missingCapabilities.length > 0) {
    routingStep = {
      id: 'routing',
      label: 'Routing computed',
      status: 'blocked',
      blockerCode: 'SHORTAGE',
      detail: `No available unit for ${c.missingCapabilities.join(', ')}.`,
    };
  } else {
    routingStep = {
      id: 'routing',
      label: 'Routing computed',
      status: 'pending',
      detail: needsDispatch
        ? 'Waiting for confirmed pin before searching zone graph.'
        : 'Decision does not request units.',
    };
  }

  // 4. Suggestion ready
  let suggestionStep: PipelineStep;
  if (c.phase === 'paused' || holdExpiredAlert) {
    suggestionStep = {
      id: 'suggestion',
      label: 'Suggestion ready',
      status: 'blocked',
      blockerCode: 'HOLD_EXPIRED',
      detail: holdExpiredAlert?.message ?? 'Hold expired without operator approval; case paused.',
    };
  } else if (c.phase === 'manual_review' || gateConflict) {
    suggestionStep = {
      id: 'suggestion',
      label: 'Suggestion ready',
      status: 'blocked',
      blockerCode: 'POLICY_CONFLICT',
      detail: 'Requires policy adjustment or manual review.',
    };
  } else if (c.missingCapabilities.length > 0 && c.phase !== 'closed') {
    suggestionStep = {
      id: 'suggestion',
      label: 'Suggestion ready',
      status: 'blocked',
      blockerCode: shortageAlert ? 'SHORTAGE' : 'UNMET_CAPABILITY',
      detail: `Waiting for unmet capability: ${c.missingCapabilities.join(', ')}.`,
    };
  } else if (
    caseBindings.length > 0 ||
    c.phase === 'closed' ||
    (c.decision !== null && c.decision.action !== 'suggest_dispatch')
  ) {
    suggestionStep = {
      id: 'suggestion',
      label: 'Suggestion ready',
      status: 'done',
      detail:
        caseBindings.length > 0
          ? `Prepared ${caseBindings.length} unit suggestion(s) under policy rules.`
          : `Advisory action: ${c.decision?.action ?? 'clarify'}.`,
    };
  } else {
    suggestionStep = {
      id: 'suggestion',
      label: 'Suggestion ready',
      status: 'pending',
      detail: 'Awaiting completed routing candidates.',
    };
  }

  // 5. Operator review
  let reviewStep: PipelineStep;
  const allAssigned =
    caseBindings.length > 0 && caseBindings.every((b) => b.stage === 'assigned');
  const hasHeld = caseBindings.some((b) => b.stage === 'held');

  if (c.phase === 'closed' || allAssigned) {
    reviewStep = {
      id: 'review',
      label: 'Operator review',
      status: 'done',
      detail:
        c.phase === 'closed'
          ? 'Case closed by operator.'
          : 'Operator approved all suggested units (simulation).',
    };
  } else if (hasHeld || c.phase === 'review' || c.phase === 'manual_review') {
    reviewStep = {
      id: 'review',
      label: 'Operator review',
      status: 'active',
      detail: hasHeld
        ? 'Suggested unit hold is awaiting explicit operator approval.'
        : 'Case requires operator review or clarification.',
    };
  } else {
    reviewStep = {
      id: 'review',
      label: 'Operator review',
      status: 'pending',
      detail: 'Waiting for prior pipeline steps.',
    };
  }

  return [factsStep, pinStep, routingStep, suggestionStep, reviewStep];
}

/**
 * Computes shortest hop distances from startZone using only the real SYNTHETIC_EDGES graph.
 * Disconnected zones (such as ISO) are omitted from the result map.
 */
export function computeZoneHops(startZone: string): Record<string, number> {
  const adj = new Map<string, string[]>();
  for (const [a, b] of SYNTHETIC_EDGES) {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a)!.push(b);
    adj.get(b)!.push(a);
  }
  if (!adj.has(startZone)) {
    return { [startZone]: 0 };
  }

  const dist: Record<string, number> = { [startZone]: 0 };
  const q: string[] = [startZone];
  while (q.length > 0) {
    const cur = q.shift()!;
    const d = dist[cur]!;
    for (const nxt of adj.get(cur) ?? []) {
      if (dist[nxt] === undefined) {
        dist[nxt] = d + 1;
        q.push(nxt);
      }
    }
  }
  return dist;
}

export interface TimeRulerModel {
  spanSeconds: number;
  stepSeconds: number;
  ticks: number[];
  cursorPct: number;
  markers: Array<{ seq: number; time: number; pct: number; label: string; blocked: boolean }>;
}

/**
 * Builds an adaptive horizontal scale (1s, 10s, or 60s intervals) for the Transport Time Ruler.
 */
export function buildTimeRulerTicks(now: number, traces: readonly Trace[]): TimeRulerModel {
  const maxTrace = traces.reduce((m, t) => Math.max(m, t.logicalTime), 0);
  const rawMax = Math.max(now, maxTrace);
  const stepSeconds = rawMax <= 12 ? 1 : rawMax <= 120 ? 10 : 60;
  const minSpan = stepSeconds === 1 ? 15 : stepSeconds === 10 ? 120 : 300;
  const spanSeconds = Math.max(minSpan, Math.ceil((rawMax + stepSeconds) / stepSeconds) * stepSeconds);

  const ticks: number[] = [];
  for (let s = 0; s <= spanSeconds; s += stepSeconds) {
    ticks.push(s);
  }

  const cursorPct = Math.min(100, Math.max(0, (now / spanSeconds) * 100));
  const markers = traces.map((t) => ({
    seq: t.seq,
    time: t.logicalTime,
    pct: Math.min(100, Math.max(0, (t.logicalTime / spanSeconds) * 100)),
    label: `#${t.seq} ${t.caseId ?? 'GLOBAL'} at ${t.logicalTime}s`,
    blocked: t.rejectedReasons.length > 0,
  }));

  return { spanSeconds, stepSeconds, ticks, cursorPct, markers };
}
