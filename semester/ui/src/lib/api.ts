import { z } from 'zod';
import {
  ActivatePolicyResponseSchema,
  ErrorEnvelopeSchema,
  PolicyResponseSchema,
  ReceiptSchema,
  ValidatePolicyResponseSchema,
  WorldViewSchema,
  type ActivatePolicyResponse,
  type Diagnostic,
  type ErrorEnvelope,
  type PolicyResponse,
  type Receipt,
  type ValidatePolicyResponse,
  type WorldView,
} from './schemas';

export class SimApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly path: string;
  readonly diagnostics: Diagnostic[];

  constructor(status: number, envelope: ErrorEnvelope) {
    super(envelope.message);
    this.name = 'SimApiError';
    this.status = status;
    this.code = envelope.code;
    this.path = envelope.path;
    this.diagnostics = envelope.diagnostics;
  }
}

// Optional development mock adapter behind VITE_SIM_MOCK=1 flag (never enabled in production builds)
const USE_DEV_MOCK = import.meta.env.DEV && import.meta.env.VITE_SIM_MOCK === '1';

const DEV_MOCK_STATE: WorldView = {
  runId: 'dev-mock',
  seq: 0,
  now: 0,
  activePolicy: {
    hash: '7e5d0e548565b114379d8b43c9f57e5164c7596e42b44c2bcf98a034c5e57d62',
    ruleCount: 1,
    rules: [{ name: 'mock_standby', priority: 10, sourceIndex: 0 }],
  },
  cases: [],
  units: [
    { id: 'RWP-A1', homeZone: 'RWP', capability: 'ambulance', serviceable: true, status: 'available' },
    { id: 'SAD-A2', homeZone: 'SAD', capability: 'ambulance', serviceable: true, status: 'available' },
    { id: 'ISB-A3', homeZone: 'ISB', capability: 'ambulance', serviceable: true, status: 'available' },
    { id: 'SAT-F1', homeZone: 'SAT', capability: 'fire', serviceable: true, status: 'available' },
    { id: 'CHK-R1', homeZone: 'CHK', capability: 'rescue', serviceable: true, status: 'available' },
  ],
  bindings: [],
  pendingOrder: [],
  alerts: [],
  traces: [],
};

async function parseJsonOrThrow<T>(resp: Response, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await resp.json();
  } catch {
    throw new SimApiError(resp.status, {
      code: 'PARSE_ERROR',
      message: `HTTP ${resp.status}: Non-JSON response received from simulation server.`,
      path: '',
      diagnostics: [],
    });
  }

  if (!resp.ok) {
    const parsedErr = ErrorEnvelopeSchema.safeParse(raw);
    if (parsedErr.success) {
      throw new SimApiError(resp.status, parsedErr.data);
    }
    throw new SimApiError(resp.status, {
      code: `HTTP_${resp.status}`,
      message: resp.statusText || 'Simulation request failed',
      path: '',
      diagnostics: [],
    });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    // Typed validation boundary catches unexpected backend shapes cleanly
    throw new SimApiError(500, {
      code: 'CONTRACT_MISMATCH',
      message: `Response validation failed: ${parsed.error.issues[0]?.message ?? 'Invalid schema'}`,
      path: parsed.error.issues[0]?.path.join('.') ?? '',
      diagnostics: [],
    });
  }
  return parsed.data;
}

async function apiGet<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const resp = await fetch(path, { cache: 'no-store' });
  return parseJsonOrThrow(resp, schema);
}

async function apiPost<T>(path: string, body: unknown, schema: z.ZodType<T>): Promise<T> {
  const resp = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Imdad-Simulation': '1',
    },
    body: JSON.stringify(body),
  });
  return parseJsonOrThrow(resp, schema);
}

export type ScenarioName = 'compound' | 'threshold' | 'contention';
export type FixtureName = 'demo' | 'stress';

export const simApi = {
  async fetchState(): Promise<WorldView> {
    if (USE_DEV_MOCK) return DEV_MOCK_STATE;
    return apiGet('/sim/v1/state', WorldViewSchema);
  },

  async fetchPolicy(): Promise<PolicyResponse> {
    if (USE_DEV_MOCK) {
      return {
        source: '// Development mock policy\nRULE mock_standby PRIORITY 10:\n  WHEN AFFECTED >= 1\n  THEN ACTION "clarify", URGENCY "unknown";',
        hash: DEV_MOCK_STATE.activePolicy.hash,
        rules: DEV_MOCK_STATE.activePolicy.rules,
      };
    }
    return apiGet('/sim/v1/policy', PolicyResponseSchema);
  },

  loadScenario(runId: string, eventId: string, name: ScenarioName): Promise<Receipt> {
    return apiPost('/sim/v1/scenario', { runId, eventId, name }, ReceiptSchema);
  },

  sendEvent(payload: {
    runId: string;
    eventId: string;
    type: 'tick' | 'pin' | 'approve' | 'retry' | 'close' | 'availability';
    caseId?: string;
    data: Record<string, unknown>;
  }): Promise<Receipt> {
    return apiPost('/sim/v1/events', payload, ReceiptSchema);
  },

  validatePolicy(source: string): Promise<ValidatePolicyResponse> {
    return apiPost('/sim/v1/policy/validate', { source }, ValidatePolicyResponseSchema);
  },

  activatePolicy(
    runId: string,
    eventId: string,
    source: string,
    expectedHash: string,
  ): Promise<ActivatePolicyResponse> {
    return apiPost(
      '/sim/v1/policy/activate',
      { runId, eventId, source, expectedHash },
      ActivatePolicyResponseSchema,
    );
  },

  resetRun(currentRunId: string, newRunId: string, fixture: FixtureName): Promise<WorldView> {
    return apiPost('/sim/v1/reset', { currentRunId, newRunId, fixture }, WorldViewSchema);
  },
};
