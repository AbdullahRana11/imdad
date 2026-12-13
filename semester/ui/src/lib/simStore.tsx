import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  simApi,
  SimApiError,
  type FixtureName,
  type ScenarioName,
} from './api';
import type {
  Diagnostic,
  PolicyRuleMeta,
  ValidatePolicyResponse,
  WorldView,
} from './schemas';
import { useSettings } from './settingsStore';
import { playCriticalAlertChime } from './sound';
import { zoneLonLat } from '../features/map/zone-centers';
import { useToast } from '../components/ui/Toast';

interface SimContextValue {
  world: WorldView | null;
  selectedCaseId: string | null;
  setSelectedCaseId: (id: string | null) => void;
  connected: boolean;
  loadingInitial: boolean;
  lastError: string | null;
  lastUpdatedAt: number | null;
  playing: boolean;
  busyAction: string | null;
  activeScenario: ScenarioName | null;

  // Policy draft state persisted across route navigation
  activePolicySource: string;
  activePolicyHash: string;
  activePolicyRules: PolicyRuleMeta[];
  policyDraft: string;
  policyDirty: boolean;
  policyValid: boolean;
  candidateHash: string | null;
  candidateRules: PolicyRuleMeta[];
  diagnostics: Diagnostic[];
  policyConflictExternal: boolean;

  setPolicyDraft: (next: string) => void;
  togglePlay: () => void;
  stopPlay: () => void;
  refreshNow: () => Promise<void>;
  loadScenario: (name: ScenarioName) => Promise<void>;
  tickClock: (seconds: number) => Promise<void>;
  confirmPin: (
    caseId: string,
    zoneId: string,
    lonLat?: readonly [number, number],
  ) => Promise<void>;
  approveBinding: (caseId: string, bindingId: string, expectedGeneration: number) => Promise<void>;
  retryCase: (caseId: string) => Promise<void>;
  closeCase: (caseId: string) => Promise<void>;
  toggleUnitAvailability: (unitId: string, serviceable: boolean) => Promise<void>;
  resetSimulation: (newRunId: string, fixture: FixtureName) => Promise<void>;
  validateDraft: () => Promise<ValidatePolicyResponse | null>;
  activatePolicyDraft: () => Promise<boolean>;
  revertPolicyDraft: () => void;
  reloadExternalPolicyMetadata: () => Promise<void>;
}

const SimContext = createContext<SimContextValue | null>(null);

let eventSeq = 1;
function nextEventId(prefix: string): string {
  return `${prefix}-${Date.now()}-${eventSeq++}`;
}

export function formatErrorText(err: unknown): string {
  if (err instanceof SimApiError) {
    return `${err.code}: ${err.message}`;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Unexpected simulation error';
}

export function SimProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const { pushToast } = useToast();

  const [world, setWorld] = useState<WorldView | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [activeScenario, setActiveScenario] = useState<ScenarioName | null>(null);

  const [activePolicySource, setActivePolicySource] = useState('');
  const [activePolicyHash, setActivePolicyHash] = useState('');
  const [activePolicyRules, setActivePolicyRules] = useState<PolicyRuleMeta[]>([]);
  const [policyDraft, setPolicyDraftState] = useState('');
  const [policyValid, setPolicyValid] = useState(true);
  const [candidateHash, setCandidateHash] = useState<string | null>(null);
  const [candidateRules, setCandidateRules] = useState<PolicyRuleMeta[]>([]);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [policyConflictExternal, setPolicyConflictExternal] = useState(false);
  const [lastValidatedSource, setLastValidatedSource] = useState('');

  const inFlightRef = useRef(false);
  const pollTokenRef = useRef(0);
  const errorStreakRef = useRef(0);
  const prevAlertKeysRef = useRef<Set<string>>(new Set());
  const prevWorldRef = useRef<WorldView | null>(null);
  const policyDirtyRef = useRef(false);
  const activeHashRef = useRef('');

  const policyDirty = policyDraft !== activePolicySource;
  policyDirtyRef.current = policyDirty;
  activeHashRef.current = activePolicyHash;

  const loadPolicy = useCallback(async (overwriteDraft: boolean) => {
    const pol = await simApi.fetchPolicy();
    setActivePolicySource(pol.source);
    setActivePolicyHash(pol.hash);
    setActivePolicyRules(pol.rules);
    if (overwriteDraft) {
      setPolicyDraftState(pol.source);
      setPolicyValid(true);
      setCandidateHash(pol.hash);
      setCandidateRules(pol.rules);
      setDiagnostics([]);
      setLastValidatedSource(pol.source);
      setPolicyConflictExternal(false);
    }
  }, []);

  const refreshNow = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    const token = ++pollTokenRef.current;

    try {
      const next = await simApi.fetchState();
      if (token !== pollTokenRef.current) return;

      const prev = prevWorldRef.current;
      prevWorldRef.current = next;

      setWorld(next);
      setConnected(true);
      setLastError(null);
      setLastUpdatedAt(Date.now());
      setLoadingInitial(false);
      errorStreakRef.current = 0;

      // Optional critical alert chime only when opted in via Settings
      const nextKeys = new Set(next.alerts.map((a) => `${a.caseId}:${a.code}:${a.createdAt}`));
      if (prev && settings.criticalAudio) {
        const hasNewAlert = next.alerts.some(
          (a) => !prevAlertKeysRef.current.has(`${a.caseId}:${a.code}:${a.createdAt}`),
        );
        if (hasNewAlert) {
          playCriticalAlertChime();
        }
      }
      prevAlertKeysRef.current = nextKeys;

      if (prev && prev.runId !== next.runId) {
        setActiveScenario(null);
        setSelectedCaseId(null);
        await loadPolicy(true);
      } else if (
        !activeHashRef.current ||
        (prev && prev.activePolicy.hash !== next.activePolicy.hash && !policyDirtyRef.current)
      ) {
        await loadPolicy(true);
      }

      if (next.cases.length === 0) {
        setSelectedCaseId(null);
      } else {
        setSelectedCaseId((cur) => {
          if (cur && next.cases.some((c) => c.caseId === cur)) return cur;
          return next.pendingOrder[0] ?? next.cases[0]?.caseId ?? null;
        });
      }
    } catch (err) {
      errorStreakRef.current += 1;
      setConnected(false);
      setLoadingInitial(false);
      setLastError(formatErrorText(err));
      setPlaying(false);
    } finally {
      inFlightRef.current = false;
    }
  }, [loadPolicy, settings.criticalAudio]);

  // Single-in-flight 500ms polling with capped backoff on failures
  useEffect(() => {
    void refreshNow();
    let timerId = 0;
    let cancelled = false;

    const schedule = () => {
      const delay =
        errorStreakRef.current === 0
          ? 500
          : Math.min(8000, 500 * 2 ** Math.min(4, errorStreakRef.current));
      timerId = window.setTimeout(() => {
        if (cancelled) return;
        void refreshNow().finally(() => {
          if (!cancelled) schedule();
        });
      }, delay);
    };
    schedule();

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [refreshNow]);

  // Play/Pause logical clock driver
  const playRunId = world?.runId;
  useEffect(() => {
    if (!playing || !playRunId) return;
    let tickInFlight = false;
    const id = window.setInterval(() => {
      if (tickInFlight) return;
      tickInFlight = true;
      void simApi
        .sendEvent({
          runId: playRunId,
          eventId: nextEventId('play'),
          type: 'tick',
          data: { seconds: 1 },
        })
        .then(() => refreshNow())
        .catch(() => setPlaying(false))
        .finally(() => {
          tickInFlight = false;
        });
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing, playRunId, refreshNow]);

  const stopPlay = useCallback(() => setPlaying(false), []);
  const togglePlay = useCallback(() => setPlaying((p) => !p), []);

  const setPolicyDraft = useCallback(
    (next: string) => {
      setPolicyDraftState(next);
      if (next !== lastValidatedSource) {
        setPolicyValid(false);
      }
    },
    [lastValidatedSource],
  );

  const runMutation = useCallback(
    async <T,>(actionKey: string, fn: () => Promise<T>, okToast?: string): Promise<T | null> => {
      setBusyAction(actionKey);
      try {
        const res = await fn();
        await refreshNow();
        if (okToast) pushToast(okToast, 'ok');
        return res;
      } catch (err) {
        pushToast(formatErrorText(err), 'error');
        return null;
      } finally {
        setBusyAction(null);
      }
    },
    [pushToast, refreshNow],
  );

  const loadScenario = useCallback(
    async (name: ScenarioName) => {
      if (!world) return;
      stopPlay();
      const res = await runMutation(`scenario:${name}`, () =>
        simApi.loadScenario(world.runId, nextEventId(`sc-${name}`), name),
      );
      if (res) {
        setActiveScenario(name);
        pushToast(`Loaded '${name}' scenario.`, 'ok');
      }
    },
    [world, stopPlay, runMutation, pushToast],
  );

  const tickClock = useCallback(
    async (seconds: number) => {
      if (!world) return;
      await runMutation(`tick:${seconds}`, () =>
        simApi.sendEvent({
          runId: world.runId,
          eventId: nextEventId('tick'),
          type: 'tick',
          data: { seconds },
        }),
      );
    },
    [world, runMutation],
  );

  const confirmPin = useCallback(
    async (caseId: string, zoneId: string, lonLat?: readonly [number, number]) => {
      if (!world) return;
      const [rawLon, rawLat] = lonLat ?? zoneLonLat(zoneId) ?? [73.06, 33.61];
      const lon = Math.min(73.3, Math.max(72.8, Number(rawLon.toFixed(4))));
      const lat = Math.min(33.9, Math.max(33.4, Number(rawLat.toFixed(4))));
      await runMutation(
        `pin:${caseId}`,
        () =>
          simApi.sendEvent({
            runId: world.runId,
            eventId: nextEventId('pin'),
            type: 'pin',
            caseId,
            data: { zoneId, lon, lat, confirmed: true },
          }),
        `Confirmed location in zone ${zoneId} for ${caseId}.`,
      );
    },
    [world, runMutation],
  );

  const approveBinding = useCallback(
    async (caseId: string, bindingId: string, expectedGeneration: number) => {
      if (!world) return;
      await runMutation(
        `approve:${bindingId}`,
        () =>
          simApi.sendEvent({
            runId: world.runId,
            eventId: nextEventId('approve'),
            type: 'approve',
            caseId,
            data: { bindingId, expectedGeneration },
          }),
        `Approved unit for ${caseId}.`,
      );
    },
    [world, runMutation],
  );

  const retryCase = useCallback(
    async (caseId: string) => {
      if (!world) return;
      await runMutation(
        `retry:${caseId}`,
        () =>
          simApi.sendEvent({
            runId: world.runId,
            eventId: nextEventId('retry'),
            type: 'retry',
            caseId,
            data: {},
          }),
        `Retried case ${caseId}.`,
      );
    },
    [world, runMutation],
  );

  const closeCase = useCallback(
    async (caseId: string) => {
      if (!world) return;
      await runMutation(
        `close:${caseId}`,
        () =>
          simApi.sendEvent({
            runId: world.runId,
            eventId: nextEventId('close'),
            type: 'close',
            caseId,
            data: { reason: 'completed' },
          }),
        `Closed case ${caseId}.`,
      );
    },
    [world, runMutation],
  );

  const toggleUnitAvailability = useCallback(
    async (unitId: string, serviceable: boolean) => {
      if (!world) return;
      await runMutation(
        `avail:${unitId}`,
        () =>
          simApi.sendEvent({
            runId: world.runId,
            eventId: nextEventId('avail'),
            type: 'availability',
            data: { unitId, serviceable },
          }),
        `${unitId} set ${serviceable ? 'available' : 'offline'}.`,
      );
    },
    [world, runMutation],
  );

  const resetSimulation = useCallback(
    async (newRunId: string, fixture: FixtureName) => {
      if (!world) return;
      stopPlay();
      const res = await runMutation(`reset`, () => simApi.resetRun(world.runId, newRunId, fixture));
      if (res) {
        setActiveScenario(null);
        await loadPolicy(true);
        pushToast(`Reset complete: run ${newRunId} (${fixture}).`, 'ok');
      }
    },
    [world, stopPlay, runMutation, loadPolicy, pushToast],
  );

  const validateDraft = useCallback(async (): Promise<ValidatePolicyResponse | null> => {
    setBusyAction('validate');
    try {
      const res = await simApi.validatePolicy(policyDraft);
      if (res.valid) {
        setPolicyValid(true);
        setCandidateHash(res.candidateHash);
        setCandidateRules(res.rules);
        setDiagnostics([]);
        setLastValidatedSource(policyDraft);
        pushToast(`Validated candidate policy (${(res.candidateHash ?? '').slice(0, 12)}).`, 'ok');
      } else {
        setPolicyValid(false);
        setCandidateHash(null);
        setDiagnostics(res.diagnostics);
        pushToast(`Policy has ${res.diagnostics.length} diagnostic error(s).`, 'error');
      }
      return res;
    } catch (err) {
      setPolicyValid(false);
      pushToast(formatErrorText(err), 'error');
      return null;
    } finally {
      setBusyAction(null);
    }
  }, [policyDraft, pushToast]);

  const activatePolicyDraft = useCallback(async (): Promise<boolean> => {
    if (!world) return false;
    setBusyAction('activate');
    try {
      const res = await simApi.activatePolicy(
        world.runId,
        nextEventId('pol'),
        policyDraft,
        activePolicyHash,
      );
      setPolicyConflictExternal(false);
      await loadPolicy(true);
      await refreshNow();
      pushToast(
        `Policy activated (${res.newHash.slice(0, 12)}), reevaluated ${res.changedCaseIds.length} case(s).`,
        'ok',
      );
      return true;
    } catch (err) {
      if (err instanceof SimApiError && err.code === 'STALE_POLICY_HASH') {
        setPolicyConflictExternal(true);
        pushToast('Active policy changed before activation. Review conflict banner.', 'error');
      } else {
        pushToast(formatErrorText(err), 'error');
      }
      return false;
    } finally {
      setBusyAction(null);
    }
  }, [world, policyDraft, activePolicyHash, loadPolicy, refreshNow, pushToast]);

  const reloadExternalPolicyMetadata = useCallback(async () => {
    await loadPolicy(false);
    setPolicyConflictExternal(false);
    pushToast('Reloaded active policy metadata without losing your draft.', 'info');
  }, [loadPolicy, pushToast]);

  const revertPolicyDraft = useCallback(() => {
    setPolicyDraftState(activePolicySource);
    setPolicyValid(true);
    setCandidateHash(activePolicyHash);
    setCandidateRules(activePolicyRules);
    setDiagnostics([]);
    setLastValidatedSource(activePolicySource);
    setPolicyConflictExternal(false);
    pushToast('Reverted draft to active policy.', 'info');
  }, [activePolicySource, activePolicyHash, activePolicyRules, pushToast]);

  const value = useMemo<SimContextValue>(
    () => ({
      world,
      selectedCaseId,
      setSelectedCaseId,
      connected,
      loadingInitial,
      lastError,
      lastUpdatedAt,
      playing,
      busyAction,
      activeScenario,
      activePolicySource,
      activePolicyHash,
      activePolicyRules,
      policyDraft,
      policyDirty,
      policyValid,
      candidateHash,
      candidateRules,
      diagnostics,
      policyConflictExternal,
      setPolicyDraft,
      togglePlay,
      stopPlay,
      refreshNow,
      loadScenario,
      tickClock,
      confirmPin,
      approveBinding,
      retryCase,
      closeCase,
      toggleUnitAvailability,
      resetSimulation,
      validateDraft,
      activatePolicyDraft,
      revertPolicyDraft,
      reloadExternalPolicyMetadata,
    }),
    [
      world,
      selectedCaseId,
      connected,
      loadingInitial,
      lastError,
      lastUpdatedAt,
      playing,
      busyAction,
      activeScenario,
      activePolicySource,
      activePolicyHash,
      activePolicyRules,
      policyDraft,
      policyDirty,
      policyValid,
      candidateHash,
      candidateRules,
      diagnostics,
      policyConflictExternal,
      setPolicyDraft,
      togglePlay,
      stopPlay,
      refreshNow,
      loadScenario,
      tickClock,
      confirmPin,
      approveBinding,
      retryCase,
      closeCase,
      toggleUnitAvailability,
      resetSimulation,
      validateDraft,
      activatePolicyDraft,
      revertPolicyDraft,
      reloadExternalPolicyMetadata,
    ],
  );

  return <SimContext.Provider value={value}>{children}</SimContext.Provider>;
}

export function useSim(): SimContextValue {
  const ctx = useContext(SimContext);
  if (!ctx) {
    throw new Error('useSim must be used inside SimProvider');
  }
  return ctx;
}
