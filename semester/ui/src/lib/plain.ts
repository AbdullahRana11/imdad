import type {
  Action,
  Binding,
  Capability,
  CasePhase,
  CaseSnapshot,
  Trace,
  UnitSnapshot,
  Urgency,
} from './schemas';

/**
 * Plain-language layer. Every function here turns real simulator data into short plain wording.
 * Nothing here invents data: when the data does not say something, the wording says so.
 */

export type ViewMode = 'plain' | 'engineer';
export type PlainTone = 'critical' | 'high' | 'standard' | 'unknown' | 'info';

/* ---------- Units, time and capability words ---------- */

export function capabilityWord(cap: Capability, count = 1): string {
  const base = cap === 'ambulance' ? 'ambulance' : cap === 'fire' ? 'fire unit' : 'rescue unit';
  if (count === 1) return base;
  return cap === 'ambulance' ? `${base}s` : `${base}s`;
}

export function capabilitySentence(caps: readonly Capability[]): string {
  if (caps.length === 0) return 'no units';
  const counts = new Map<Capability, number>();
  for (const c of caps) counts.set(c, (counts.get(c) ?? 0) + 1);
  const parts = [...counts.entries()].map(([cap, n]) => `${n} ${capabilityWord(cap, n)}`);
  if (parts.length === 1) return parts[0]!;
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** Simulated travel time in words, for example "about 4 min (simulated)". */
export function formatTravel(seconds: number): string {
  if (seconds <= 0) return 'not available';
  if (seconds < 60) return `under 1 min (simulated)`;
  return `about ${Math.round(seconds / 60)} min (simulated)`;
}

/** Remaining time on a reservation, for example "1 min 45 s". */
export function formatRemaining(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m === 0) return `${r} s`;
  return `${m} min ${String(r).padStart(2, '0')} s`;
}

/* ---------- Urgency and case state ---------- */

export interface PlainUrgency {
  tone: PlainTone;
  label: string;
  explanation: string;
  wire: string;
}

export function plainUrgency(
  urgency: Urgency | undefined,
  phase?: CasePhase,
  hasAlert?: boolean,
): PlainUrgency {
  if (hasAlert && phase !== 'closed') {
    return {
      tone: 'critical',
      label: 'Needs attention now',
      wire: urgency ?? 'unknown',
      explanation:
        'Something went wrong in the simulation, such as a reservation that ran out or no free unit for too long. A person should look at this case first.',
    };
  }
  switch (urgency) {
    case 'prompt_review':
      return {
        tone: 'high',
        label: 'Needs your review soon',
        wire: 'prompt_review',
        explanation:
          'The rulebook found signs of danger, such as fire, trapped people or injuries. The suggested units wait for your review.',
      };
    case 'standard_review':
      return {
        tone: 'standard',
        label: 'Review when ready',
        wire: 'standard_review',
        explanation:
          'The rulebook found no immediate danger. The report still needs a person to check it.',
      };
    case 'unknown':
    default:
      return {
        tone: 'unknown',
        label: 'Not enough detail yet',
        wire: 'unknown',
        explanation:
          'The report does not say enough for the rulebook to suggest any units. More detail is needed.',
      };
  }
}

export function urgencyRankPlain(urgency: Urgency | undefined): number {
  return urgency === 'prompt_review' ? 3 : urgency === 'standard_review' ? 2 : 1;
}

export function plainPhase(phase: CasePhase): { label: string; sentence: string; tone: PlainTone } {
  switch (phase) {
    case 'needs_pin':
      return {
        label: 'Waiting for a location',
        sentence: 'Confirm where the incident is so units can be reserved.',
        tone: 'high',
      };
    case 'waiting':
      return {
        label: 'Waiting for a free unit',
        sentence: 'No unit of the needed type is free right now.',
        tone: 'high',
      };
    case 'partial':
      return {
        label: 'Some units reserved',
        sentence: 'Some units are reserved. Others of the needed type are not free yet.',
        tone: 'high',
      };
    case 'held':
      return {
        label: 'Units reserved for you',
        sentence: 'Review the suggested units and approve them before the time runs out.',
        tone: 'standard',
      };
    case 'assigned':
      return {
        label: 'Approved',
        sentence: 'You approved the suggested units (simulated).',
        tone: 'info',
      };
    case 'review':
      return {
        label: 'Needs your review',
        sentence: 'The rulebook asks for a person to review this report.',
        tone: 'high',
      };
    case 'manual_review':
      return {
        label: 'Needs a manual check',
        sentence: 'Two rules disagree. A person must decide what to do.',
        tone: 'critical',
      };
    case 'paused':
      return {
        label: 'Paused',
        sentence: 'A reservation ran out before you approved it. Try again to reserve units.',
        tone: 'critical',
      };
    case 'closed':
    default:
      return { label: 'Closed', sentence: 'This case is closed.', tone: 'unknown' };
  }
}

/* ---------- Headline ---------- */

function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** A plain sentence title built only from the real tags and hazards. Falls back to "Case C1". */
export function caseHeadline(c: CaseSnapshot): string {
  const tags = new Set(c.facts.tags);
  const extras: string[] = [];
  if (c.facts.hazards.fire === 'reported' && !(tags.has('fire') && !tags.has('crash'))) {
    extras.push('fire');
  }
  if (c.facts.hazards.trapped === 'reported') extras.push('trapped people');
  if (c.facts.hazards.injury === 'reported') extras.push('injuries');

  let base: string | null = null;
  if (tags.has('crash')) base = 'Vehicle crash';
  else if (tags.has('medical')) base = 'Medical emergency';
  else if (tags.has('fire') || c.facts.hazards.fire === 'reported') {
    base = 'Fire report';
    const idx = extras.indexOf('fire');
    if (idx >= 0) extras.splice(idx, 1);
  }

  if (base) return extras.length > 0 ? `${base} with ${joinList(extras)}` : base;
  if (extras.length > 0) return `Report of ${joinList(extras)}`;
  return `Case ${c.caseId}`;
}

/* ---------- Progress and next action ---------- */

export type ProgressState = 'done' | 'current' | 'blocked' | 'upcoming';

export interface ProgressStep {
  id: 'report' | 'location' | 'units' | 'decision';
  number: 1 | 2 | 3 | 4;
  label: string;
  state: ProgressState;
  note: string;
}

function needsDispatch(c: CaseSnapshot): boolean {
  return c.decision?.action === 'suggest_dispatch' && c.decision.resources.length > 0;
}

export function deriveProgress(c: CaseSnapshot, bindings: readonly Binding[]): ProgressStep[] {
  const mine = bindings.filter((b) => b.caseId === c.caseId);
  const held = mine.filter((b) => b.stage === 'held');
  const allAssigned = mine.length > 0 && mine.every((b) => b.stage === 'assigned');
  const pinConfirmed = Boolean(c.pin?.confirmed);
  const dispatch = needsDispatch(c);
  const closed = c.phase === 'closed';

  const report: ProgressStep = {
    id: 'report',
    number: 1,
    label: 'Report received',
    state: c.revision >= 1 ? 'done' : 'current',
    note: c.revision >= 1 ? 'The facts were read from the report.' : 'Waiting for the report.',
  };

  let location: ProgressStep;
  if (pinConfirmed && c.pin) {
    location = {
      id: 'location',
      number: 2,
      label: 'Location confirmed',
      state: 'done',
      note: `Confirmed in zone ${c.pin.zoneId}.`,
    };
  } else if (!closed && (c.phase === 'needs_pin' || dispatch)) {
    location = {
      id: 'location',
      number: 2,
      label: 'Location confirmed',
      state: 'blocked',
      note: 'Waiting for a location. Confirm where the incident is so units can be reserved.',
    };
  } else {
    location = {
      id: 'location',
      number: 2,
      label: 'Location confirmed',
      state: 'upcoming',
      note: closed ? 'No location was confirmed.' : 'Not needed: the rulebook is not asking for units.',
    };
  }

  let units: ProgressStep;
  if (closed) {
    units = { id: 'units', number: 3, label: 'Units suggested', state: 'done', note: 'The case is closed.' };
  } else if (c.phase === 'paused') {
    units = {
      id: 'units',
      number: 3,
      label: 'Units suggested',
      state: 'blocked',
      note: 'A reservation ran out. Try again to reserve units.',
    };
  } else if (c.phase === 'manual_review') {
    units = {
      id: 'units',
      number: 3,
      label: 'Units suggested',
      state: 'blocked',
      note: 'Two rules disagree. A person must check this case.',
    };
  } else if (c.missingCapabilities.length > 0 && pinConfirmed) {
    units = {
      id: 'units',
      number: 3,
      label: 'Units suggested',
      state: held.length > 0 ? 'current' : 'blocked',
      note: `No free ${joinList(c.missingCapabilities.map((m) => capabilityWord(m)))} right now.`,
    };
  } else if (mine.length > 0) {
    units = {
      id: 'units',
      number: 3,
      label: 'Units suggested',
      state: 'done',
      note: `${capabilitySentence(mine.map((b) => b.capability))} suggested.`,
    };
  } else if (c.decision && !dispatch) {
    units = {
      id: 'units',
      number: 3,
      label: 'Units suggested',
      state: 'done',
      note: 'No units suggested. The rulebook asks for a review instead.',
    };
  } else if (pinConfirmed) {
    units = {
      id: 'units',
      number: 3,
      label: 'Units suggested',
      state: 'current',
      note: 'Looking for the closest free units.',
    };
  } else {
    units = {
      id: 'units',
      number: 3,
      label: 'Units suggested',
      state: 'upcoming',
      note: 'Starts after the location is confirmed.',
    };
  }

  let decision: ProgressStep;
  if (closed) {
    decision = { id: 'decision', number: 4, label: 'Your decision', state: 'done', note: 'You closed this case.' };
  } else if (allAssigned) {
    decision = {
      id: 'decision',
      number: 4,
      label: 'Your decision',
      state: 'done',
      note: 'You approved every suggested unit (simulated).',
    };
  } else if (held.length > 0 || c.phase === 'review' || c.phase === 'manual_review') {
    decision = {
      id: 'decision',
      number: 4,
      label: 'Your decision',
      state: 'current',
      note: held.length > 0 ? 'Your turn: approve the suggested units.' : 'Your turn: review this case.',
    };
  } else {
    decision = {
      id: 'decision',
      number: 4,
      label: 'Your decision',
      state: 'upcoming',
      note: 'Starts when units are suggested.',
    };
  }

  return [report, location, units, decision];
}

export type NextAction =
  | { kind: 'closed' }
  | { kind: 'confirm_location' }
  | { kind: 'retry_paused' }
  | { kind: 'manual_check' }
  | { kind: 'review_units'; held: Binding[]; assigned: Binding[]; missing: Capability[] }
  | { kind: 'wait_for_units'; missing: Capability[] }
  | { kind: 'all_approved' }
  | { kind: 'review_note'; action: Action | null };

export function deriveNextAction(c: CaseSnapshot, bindings: readonly Binding[]): NextAction {
  const mine = bindings.filter((b) => b.caseId === c.caseId);
  const held = mine.filter((b) => b.stage === 'held');
  const assigned = mine.filter((b) => b.stage === 'assigned');
  const pinConfirmed = Boolean(c.pin?.confirmed);

  if (c.phase === 'closed') return { kind: 'closed' };
  if (c.phase === 'paused') return { kind: 'retry_paused' };
  if (c.phase === 'manual_review') return { kind: 'manual_check' };
  if (c.phase === 'needs_pin' || (needsDispatch(c) && !pinConfirmed)) {
    return { kind: 'confirm_location' };
  }
  if (held.length > 0) {
    return { kind: 'review_units', held, assigned, missing: c.missingCapabilities };
  }
  if (c.missingCapabilities.length > 0) {
    return { kind: 'wait_for_units', missing: c.missingCapabilities };
  }
  if (mine.length > 0 && assigned.length === mine.length) return { kind: 'all_approved' };
  return { kind: 'review_note', action: c.decision?.action ?? null };
}

export function reviewNoteText(action: Action | null): { title: string; body: string } {
  switch (action) {
    case 'clarify':
      return {
        title: 'Ask for more detail',
        body: 'The report does not say enough for the rulebook to suggest any units. Close the case when you have what you need, or wait for a new update.',
      };
    case 'review_referral':
      return {
        title: 'Review this referral',
        body: 'The report asks to be passed to another service. No units are suggested. Close the case when you have reviewed it.',
      };
    case 'review_non_emergency':
      return {
        title: 'Review this non-emergency report',
        body: 'The report describes no emergency. No units are suggested. Close the case when you have reviewed it.',
      };
    default:
      return {
        title: 'Review this case',
        body: 'There is nothing to approve yet. Close the case when you have reviewed it.',
      };
  }
}

/* ---------- Rules and the "Why this suggestion?" panel ---------- */

/** "crash_with_entrapment_and_fire" becomes "Crash with entrapment and fire". */
export function humanizeRule(name: string): string {
  const spaced = name.replace(/_/g, ' ').trim();
  return spaced.length === 0 ? name : spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export type WhyPart = { text: string } | { rule: string };

export interface WhySentence {
  id: string;
  parts: WhyPart[];
}

/**
 * Two to four plain sentences built from the real decision: the rules that matched, the notes the
 * rules carry, and the resulting suggestion. Rule names become links to the Rulebook editor.
 */
export function buildWhy(c: CaseSnapshot): WhySentence[] {
  const d = c.decision;
  if (!d) {
    return [{ id: 'none', parts: [{ text: 'The rulebook has not read this case yet.' }] }];
  }
  const out: WhySentence[] = [];

  if (d.rules.length === 0) {
    out.push({
      id: 'matched',
      parts: [{ text: 'No specific rule matched, so the rulebook used its fallback.' }],
    });
  } else {
    const shown = d.rules.slice(0, 3);
    const parts: WhyPart[] = [
      { text: d.rules.length === 1 ? 'One rule matched: ' : `${d.rules.length} rules matched. The strongest are ` },
    ];
    shown.forEach((r, i) => {
      if (i > 0) parts.push({ text: i === shown.length - 1 ? ' and ' : ', ' });
      parts.push({ rule: r });
    });
    parts.push({ text: '.' });
    out.push({ id: 'matched', parts });
  }

  for (const [i, note] of d.notes.slice(0, 2).entries()) {
    out.push({ id: `note-${i}`, parts: [{ text: /[.!?]$/.test(note) ? note : `${note}.` }] });
  }

  if (d.action === 'suggest_dispatch' && d.resources.length > 0) {
    out.push({
      id: 'result',
      parts: [
        {
          text: `Together they suggest ${capabilitySentence(d.resources)} and rate this "${plainUrgency(d.urgency).label.toLowerCase()}".`,
        },
      ],
    });
  } else {
    out.push({
      id: 'result',
      parts: [{ text: `Together they suggest no units and rate this "${plainUrgency(d.urgency).label.toLowerCase()}".` }],
    });
  }
  return out.slice(0, 4);
}

/* ---------- Units ---------- */

export function plainUnitStatus(
  unit: UnitSnapshot,
  bindings: readonly Binding[],
): { label: string; tone: PlainTone } {
  const b = bindings.find((x) => x.unitId === unit.id);
  if (unit.status === 'unavailable' || !unit.serviceable) return { label: 'Offline', tone: 'unknown' };
  if (b && b.stage === 'held') return { label: `Reserved for ${b.caseId}`, tone: 'high' };
  if (b && b.stage === 'assigned') return { label: `Approved for ${b.caseId}`, tone: 'info' };
  if (unit.status === 'held') return { label: 'Reserved', tone: 'high' };
  if (unit.status === 'assigned') return { label: 'Approved', tone: 'info' };
  return { label: 'Available', tone: 'standard' };
}

/* ---------- Audit trace sentences ---------- */

function listChange(raw: string): string {
  const [kind, a, b] = raw.split(':');
  switch (kind) {
    case 'HOLD':
      return `reserved ${a}${b ? ` (${capabilityWord(b as Capability)})` : ''}`;
    case 'APPROVE':
      return 'recorded your approval';
    case 'ASSIGNED':
      return `approved ${a}`;
    case 'CLOSED':
      return 'closed the case';
    case 'RELEASED':
      return a ? `released ${a.split(',').join(', ')}` : 'released the reserved units';
    case 'UNIT_LOST':
      return `took ${a} offline`;
    case 'TICK':
      return `moved the simulated clock to ${a} s`;
    case 'POLICY_HASH':
      return 'switched to a new rulebook';
    default:
      return raw.toLowerCase().replace(/_/g, ' ');
  }
}

export function plainReject(code: string): string {
  const [kind, extra] = code.split(':');
  switch (kind) {
    case 'UNCONFIRMED_PIN':
      return 'Waiting for a confirmed location';
    case 'NO_AVAILABLE_UNIT':
      return `No free ${extra ? capabilityWord(extra as Capability) : 'unit'}`;
    case 'STALE_FACTS':
      return 'The facts changed, so the old suggestion was dropped';
    case 'POLICY_CONFLICT':
      return 'Two rules disagree';
    case 'HOLD_EXPIRED':
      return 'A reservation ran out';
    default:
      return code.toLowerCase().replace(/_/g, ' ');
  }
}

export interface PlainTrace {
  sentence: string;
  outcome: { label: string; tone: PlainTone };
}

export function plainTrace(t: Trace): PlainTrace {
  const who = t.caseId ? `Case ${t.caseId}: ` : '';
  const n = t.matchedRules.length;
  if (t.rejectedReasons.length > 0) {
    const reasons = t.rejectedReasons.map(plainReject).join('; ');
    const matched = n > 0 ? `The system matched ${n} ${n === 1 ? 'rule' : 'rules'}. ` : '';
    return {
      sentence: `${who}${matched}${reasons}.`,
      outcome: { label: reasons, tone: 'critical' },
    };
  }
  if (t.actualChanges.length > 0) {
    const changes = t.actualChanges.map(listChange).join(', ');
    return {
      sentence: `${who}The system ${changes}.`,
      outcome: { label: 'Done', tone: 'standard' },
    };
  }
  if (n > 0) {
    return {
      sentence: `${who}The system matched ${n} ${n === 1 ? 'rule' : 'rules'} and changed nothing.`,
      outcome: { label: 'No change', tone: 'unknown' },
    };
  }
  return { sentence: `${who}The system checked the case and changed nothing.`, outcome: { label: 'No change', tone: 'unknown' } };
}

/* ---------- Glossary (also rendered on the Help page) ---------- */

export interface GlossaryEntry {
  id: string;
  plain: string;
  technical: string;
  meaning: string;
}

export const GLOSSARY: readonly GlossaryEntry[] = [
  {
    id: 'rulebook',
    plain: 'Rulebook',
    technical: 'Policy written in IDRL (the rulebook language)',
    meaning: 'The list of rules that tells Imdad how to read a report and what to suggest.',
  },
  {
    id: 'rulebook-version',
    plain: 'Rulebook version',
    technical: 'Policy hash',
    meaning:
      'A fingerprint of the exact rules in use. It changes whenever the rules change.',
  },
  {
    id: 'reserved',
    plain: 'Reserved for you',
    technical: 'Hold (binding in the held stage)',
    meaning:
      'The system has temporarily reserved this unit. It releases the unit after 2 simulated minutes unless you approve it.',
  },
  {
    id: 'waiting-location',
    plain: 'Waiting for a location',
    technical: 'Blocked: UNCONFIRMED_PIN',
    meaning: 'Units cannot be reserved until you confirm where the incident is.',
  },
  {
    id: 'needs-review-soon',
    plain: 'Needs your review soon',
    technical: 'Urgency prompt_review',
    meaning: 'The rulebook found signs of danger. Suggested units wait for your review.',
  },
  {
    id: 'review-when-ready',
    plain: 'Review when ready',
    technical: 'Urgency standard_review',
    meaning: 'No immediate danger was found. A person should still check the report.',
  },
  {
    id: 'not-enough-detail',
    plain: 'Not enough detail yet',
    technical: 'Urgency unknown',
    meaning: 'The report does not say enough for the rulebook to suggest any units.',
  },
  {
    id: 'travel-time',
    plain: 'Estimated travel time (simulated)',
    technical: 'Synthetic ETA in seconds',
    meaning: 'A made-up number from the simulation. It is not a real response time.',
  },
  {
    id: 'closest-units',
    plain: 'Closest available units',
    technical: 'Ranked routing candidates (recursive component search)',
    meaning:
      'The free units ranked by simulated travel time. The search covers every zone linked to the incident.',
  },
  {
    id: 'what-we-know',
    plain: 'What we know about this incident',
    technical: 'Normalized facts and evidence',
    meaning: 'The facts the system read from the report, after cleaning and checking them.',
  },
  {
    id: 'update-number',
    plain: 'Facts update number',
    technical: 'Case revision (rev)',
    meaning: 'How many times the facts of this case have been updated.',
  },
  {
    id: 'change-counter',
    plain: 'Case change counter',
    technical: 'Case generation (gen)',
    meaning:
      'A counter that changes whenever the case changes. It stops you approving a unit from an out-of-date screen.',
  },
  {
    id: 'event-number',
    plain: 'Event number',
    technical: 'Sequence number (seq)',
    meaning: 'The position of the latest event in the run log.',
  },
];
