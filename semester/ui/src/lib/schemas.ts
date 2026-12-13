import { z } from 'zod';

export const CapabilitySchema = z.enum(['ambulance', 'fire', 'rescue']);
export type Capability = z.infer<typeof CapabilitySchema>;

export const UrgencySchema = z.enum(['prompt_review', 'standard_review', 'unknown']);
export type Urgency = z.infer<typeof UrgencySchema>;

export const ActionSchema = z.enum([
  'suggest_dispatch',
  'clarify',
  'review_referral',
  'review_non_emergency',
]);
export type Action = z.infer<typeof ActionSchema>;

export const CasePhaseSchema = z.enum([
  'closed',
  'manual_review',
  'paused',
  'review',
  'needs_pin',
  'waiting',
  'partial',
  'held',
  'assigned',
]);
export type CasePhase = z.infer<typeof CasePhaseSchema>;

export const UnitStatusSchema = z.enum(['available', 'held', 'assigned', 'unavailable']);
export type UnitStatus = z.infer<typeof UnitStatusSchema>;

export const BindingStageSchema = z.enum(['held', 'assigned']);
export type BindingStage = z.infer<typeof BindingStageSchema>;

export const HazardStatusSchema = z.enum(['reported', 'denied', 'unknown']);
export type HazardStatus = z.infer<typeof HazardStatusSchema>;

export const FactsSchema = z.object({
  tags: z.array(z.string()),
  hazards: z.object({
    injury: HazardStatusSchema,
    fire: HazardStatusSchema,
    trapped: HazardStatusSchema,
  }),
  affected: z.number().int().nullable(),
  placeText: z.string().nullable(),
  evidenceFields: z.array(z.string()),
  flags: z.array(z.string()),
});
export type Facts = z.infer<typeof FactsSchema>;

export const PinSchema = z.object({
  zoneId: z.string(),
  lon: z.number(),
  lat: z.number(),
  confirmed: z.boolean(),
});
export type Pin = z.infer<typeof PinSchema>;

export const DecisionSchema = z.object({
  action: ActionSchema,
  urgency: UrgencySchema,
  resources: z.array(CapabilitySchema),
  rules: z.array(z.string()),
  notes: z.array(z.string()),
  policyHash: z.string(),
  factsRevision: z.number().int(),
});
export type Decision = z.infer<typeof DecisionSchema>;

export const AlertSchema = z.object({
  code: z.string(),
  caseId: z.string(),
  message: z.string(),
  createdAt: z.number().int(),
  missingCapabilities: z.array(CapabilitySchema),
});
export type Alert = z.infer<typeof AlertSchema>;

export const CandidateSchema = z.object({
  unitId: z.string(),
  homeZone: z.string(),
  capability: CapabilitySchema,
  etaSeconds: z.number().int(),
  eligible: z.boolean(),
  exclusionReason: z.string().nullable(),
});
export type Candidate = z.infer<typeof CandidateSchema>;

export const CaseSnapshotSchema = z.object({
  caseId: z.string(),
  revision: z.number().int(),
  facts: FactsSchema,
  pin: PinSchema.nullable(),
  decision: DecisionSchema.nullable(),
  phase: CasePhaseSchema,
  missingCapabilities: z.array(CapabilitySchema),
  alerts: z.array(AlertSchema),
  candidates: z.record(z.string(), z.array(CandidateSchema)),
  openedSeq: z.number().int(),
  generation: z.number().int(),
});
export type CaseSnapshot = z.infer<typeof CaseSnapshotSchema>;

export const UnitSnapshotSchema = z.object({
  id: z.string(),
  homeZone: z.string(),
  capability: CapabilitySchema,
  serviceable: z.boolean(),
  status: UnitStatusSchema,
});
export type UnitSnapshot = z.infer<typeof UnitSnapshotSchema>;

export const BindingSchema = z.object({
  id: z.string(),
  caseId: z.string(),
  unitId: z.string(),
  capability: CapabilitySchema,
  stage: BindingStageSchema,
  createdAt: z.number().int(),
  expiresAt: z.number().int().nullable(),
  policyHash: z.string(),
  factsRevision: z.number().int(),
  etaSeconds: z.number().int(),
});
export type Binding = z.infer<typeof BindingSchema>;

export const PolicyRuleMetaSchema = z.object({
  name: z.string(),
  priority: z.number().int(),
  sourceIndex: z.number().int(),
});
export type PolicyRuleMeta = z.infer<typeof PolicyRuleMetaSchema>;

export const PolicySummarySchema = z.object({
  hash: z.string(),
  ruleCount: z.number().int(),
  rules: z.array(PolicyRuleMetaSchema),
});
export type PolicySummary = z.infer<typeof PolicySummarySchema>;

export const TraceSchema = z.object({
  seq: z.number().int(),
  eventId: z.string(),
  caseId: z.string().nullable(),
  cycleId: z.number().int(),
  factsRevision: z.number().int().nullable(),
  policyHash: z.string(),
  matchedRules: z.array(z.string()),
  proposedEffects: z.array(z.string()),
  actualChanges: z.array(z.string()),
  rejectedReasons: z.array(z.string()),
  oldUnitId: z.string().nullable(),
  newUnitId: z.string().nullable(),
  logicalTime: z.number().int(),
});
export type Trace = z.infer<typeof TraceSchema>;

export const WorldViewSchema = z.object({
  runId: z.string(),
  seq: z.number().int(),
  now: z.number().int(),
  activePolicy: PolicySummarySchema,
  cases: z.array(CaseSnapshotSchema),
  units: z.array(UnitSnapshotSchema),
  bindings: z.array(BindingSchema),
  pendingOrder: z.array(z.string()),
  alerts: z.array(AlertSchema),
  traces: z.array(TraceSchema),
});
export type WorldView = z.infer<typeof WorldViewSchema>;

export const PolicyResponseSchema = z.object({
  source: z.string(),
  hash: z.string(),
  rules: z.array(PolicyRuleMetaSchema),
});
export type PolicyResponse = z.infer<typeof PolicyResponseSchema>;

export const DiagnosticSchema = z.object({
  stage: z.string(),
  code: z.string(),
  line: z.number().int(),
  column: z.number().int(),
  token: z.string(),
  message: z.string(),
});
export type Diagnostic = z.infer<typeof DiagnosticSchema>;

export const ValidatePolicyResponseSchema = z.object({
  valid: z.boolean(),
  diagnostics: z.array(DiagnosticSchema),
  candidateHash: z.string().nullable(),
  rules: z.array(PolicyRuleMetaSchema),
});
export type ValidatePolicyResponse = z.infer<typeof ValidatePolicyResponseSchema>;

export const ReceiptSchema = z.object({
  runId: z.string(),
  eventId: z.string(),
  seq: z.number().int(),
  eventType: z.string(),
  changedCaseIds: z.array(z.string()),
  policyHash: z.string(),
  logicalTime: z.number().int(),
  idempotentReplay: z.boolean(),
});
export type Receipt = z.infer<typeof ReceiptSchema>;

export const ActivatePolicyResponseSchema = z.object({
  runId: z.string(),
  eventId: z.string(),
  seq: z.number().int(),
  newHash: z.string(),
  policyHash: z.string(),
  changedCaseIds: z.array(z.string()),
  logicalTime: z.number().int(),
  idempotentReplay: z.boolean(),
});
export type ActivatePolicyResponse = z.infer<typeof ActivatePolicyResponseSchema>;

export const ErrorEnvelopeSchema = z.object({
  code: z.string(),
  message: z.string(),
  path: z.string().optional().default(''),
  diagnostics: z.array(DiagnosticSchema).optional().default([]),
});
export type ErrorEnvelope = z.infer<typeof ErrorEnvelopeSchema>;
