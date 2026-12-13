import type { PolicyRuleMeta } from './schemas';

export interface RuleDiffEntry {
  kind: 'added' | 'removed' | 'priority_changed';
  name: string;
  oldPriority?: number;
  newPriority?: number;
}

export interface PolicyDiffSummary {
  addedCount: number;
  removedCount: number;
  changedCount: number;
  unchangedCount: number;
  entries: RuleDiffEntry[];
}

/**
 * Client-side structural diff-lite comparing rule names and priorities
 * using only PolicyRuleMeta returned by the existing backend validator/policy API.
 */
export function computePolicyDiffLite(
  activeRules: readonly PolicyRuleMeta[],
  candidateRules: readonly PolicyRuleMeta[],
): PolicyDiffSummary {
  const activeMap = new Map(activeRules.map((r) => [r.name, r]));
  const candMap = new Map(candidateRules.map((r) => [r.name, r]));

  const entries: RuleDiffEntry[] = [];
  let addedCount = 0;
  let removedCount = 0;
  let changedCount = 0;
  let unchangedCount = 0;

  for (const cand of candidateRules) {
    const prev = activeMap.get(cand.name);
    if (!prev) {
      addedCount += 1;
      entries.push({ kind: 'added', name: cand.name, newPriority: cand.priority });
    } else if (prev.priority !== cand.priority) {
      changedCount += 1;
      entries.push({
        kind: 'priority_changed',
        name: cand.name,
        oldPriority: prev.priority,
        newPriority: cand.priority,
      });
    } else {
      unchangedCount += 1;
    }
  }

  for (const prev of activeRules) {
    if (!candMap.has(prev.name)) {
      removedCount += 1;
      entries.push({ kind: 'removed', name: prev.name, oldPriority: prev.priority });
    }
  }

  return { addedCount, removedCount, changedCount, unchangedCount, entries };
}
