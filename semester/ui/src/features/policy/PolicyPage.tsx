import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, CopyButton, Modal, StatusLamp } from '../../components/ui';
import { formatShortHash } from '../../lib/format';
import { computePolicyDiffLite } from '../../lib/policyDiff';
import { useSettings } from '../../lib/settingsStore';
import { useSim } from '../../lib/simStore';
import { IdrlCodeEditor, type IdrlEditorHandle } from './IdrlCodeEditor';
import './policy.css';

export default function PolicyPage() {
  const { strings } = useSettings();
  const {
    world,
    selectedCaseId,
    connected,
    busyAction,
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
    validateDraft,
    activatePolicyDraft,
    revertPolicyDraft,
    reloadExternalPolicyMetadata,
  } = useSim();

  const [searchParams] = useSearchParams();
  const initialRuleParam = searchParams.get('rule');

  const editorRef = useRef<IdrlEditorHandle>(null);
  const [softWrap, setSoftWrap] = useState(true);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const [activeRuleName, setActiveRuleName] = useState<string | null>(initialRuleParam);
  const [confirmActivateOpen, setConfirmActivateOpen] = useState(false);
  const [confirmRevertOpen, setConfirmRevertOpen] = useState(false);

  // Warn on tab close when unsaved edits exist
  useEffect(() => {
    if (!policyDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [policyDirty]);

  // Support deep link /policy?rule=RULE_NAME from Operations Decision Slip
  useEffect(() => {
    if (initialRuleParam && policyDraft) {
      const id = window.setTimeout(() => {
        editorRef.current?.jumpToRule(initialRuleParam);
        setActiveRuleName(initialRuleParam);
      }, 80);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [initialRuleParam, policyDraft]);

  const outlineRules = candidateRules.length > 0 ? candidateRules : activePolicyRules;
  const maxPriority = useMemo(
    () => Math.max(100, ...outlineRules.map((r) => r.priority)),
    [outlineRules],
  );

  const diff = useMemo(
    () => computePolicyDiffLite(activePolicyRules, outlineRules),
    [activePolicyRules, outlineRules],
  );

  const selectedCase = useMemo(
    () => world?.cases.find((c) => c.caseId === selectedCaseId) ?? null,
    [world?.cases, selectedCaseId],
  );
  const triggeredBySelected = useMemo(
    () => new Set((selectedCase?.decision?.rules ?? []).map((r) => r.toLowerCase())),
    [selectedCase],
  );

  const stateLamp = (() => {
    if (diagnostics.length > 0) return <StatusLamp tone="critical" label="INVALID" />;
    if (!policyDirty && policyValid) return <StatusLamp tone="standard" label="CLEAN" />;
    if (policyValid) return <StatusLamp tone="standard" label="VALID" />;
    return <StatusLamp tone="high" label="MODIFIED" />;
  })();

  const canActivate =
    Boolean(world) &&
    connected &&
    policyValid &&
    diagnostics.length === 0 &&
    busyAction === null;

  return (
    <div className="policy-shell">
      {/* Left 60%: Pine Night CodeMirror 6 Elevated Plate */}
      <section className="policy-editor-col" aria-label="IDRL policy editor workspace">
        <div className="policy-header-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div>
              <span className="eyebrow">IDRL 1.1 Runtime</span>
              <h1 style={{ fontSize: '1.5rem' }}>{strings.policySourceTitle}</h1>
            </div>
            {stateLamp}
            {policyDirty && (
              <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--urgency-high-ink)', fontWeight: 600 }}>
                Unsaved edits
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="eyebrow">Active hash</span>
            <CopyButton
              value={activePolicyHash || '-'}
              label="active policy hash"
              displayText={formatShortHash(activePolicyHash, 12)}
              onDark={false}
            />
          </div>
        </div>

        {policyConflictExternal && (
          <div
            role="alert"
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-control)',
              borderInlineStart: '3px solid var(--urgency-high)',
              background: 'var(--urgency-high-tint)',
              color: 'var(--urgency-high-ink)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              fontSize: '0.875rem',
            }}
          >
            <span>
              <strong>Active policy changed externally.</strong> Reload active metadata without losing your draft.
            </span>
            <Button variant="secondary" size="sm" onClick={() => void reloadExternalPolicyMetadata()}>
              Reload Active Metadata (Keep Draft)
            </Button>
          </div>
        )}

        <div className="policy-action-row">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Button
              variant="secondary"
              size="sm"
              disabled={!connected || busyAction !== null}
              loading={busyAction === 'validate'}
              onClick={() => void validateDraft()}
            >
              {strings.validate}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!canActivate}
              loading={busyAction === 'activate'}
              onClick={() => setConfirmActivateOpen(true)}
            >
              {strings.activatePolicy}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={!connected || (!policyDirty && diagnostics.length === 0)}
              onClick={() => {
                if (policyDirty) setConfirmRevertOpen(true);
                else revertPolicyDraft();
              }}
            >
              {strings.revertToActive}
            </Button>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <Button variant="ghost" size="sm" onClick={() => editorRef.current?.openFind()}>
              Find
            </Button>
            <Button variant="ghost" size="sm" aria-pressed={softWrap} onClick={() => setSoftWrap((w) => !w)}>
              Wrap: {softWrap ? 'On' : 'Off'}
            </Button>
          </div>
        </div>

        <div className="pine-editor-plate">
          <IdrlCodeEditor
            ref={editorRef}
            value={policyDraft}
            diagnostics={diagnostics}
            softWrap={softWrap}
            onChange={setPolicyDraft}
            onCursorChange={(line, col) => setCursorPos({ line, col })}
            onActiveRuleChange={setActiveRuleName}
          />
          <div className="pine-statusbar">
            <span>
              Ln {cursorPos.line}, Col {cursorPos.col}
            </span>
            <span>{activeRuleName ? `RULE ${activeRuleName}` : 'IDRL 1.1'}</span>
            <span>hash {formatShortHash(candidateHash || activePolicyHash, 12)}</span>
          </div>
        </div>
      </section>

      {/* Right 40%: Hairline Rail with Diagnostics, DiffLite & Precedence Ladder */}
      <aside className="policy-outline-col rail-surface" aria-label="Diagnostics and precedence ladder">
        <div className="outline-sticky-head">
          <div>
            <span className="eyebrow">Diagnostics &amp; AST Outline</span>
            <h2 style={{ fontSize: '1.25rem' }}>Ordered rule precedence</h2>
          </div>
          <span className="mono" style={{ fontSize: '0.875rem', fontWeight: 700 }}>
            {outlineRules.length} rules
          </span>
        </div>

        <div className="outline-scroll">
          {/* Diagnostics status line */}
          {diagnostics.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-live="polite">
              <StatusLamp
                tone="critical"
                label={`${diagnostics.length} diagnostic error(s): click to jump`}
              />
              {diagnostics.map((d, idx) => (
                <button
                  key={`${d.line}:${d.column}:${idx}`}
                  type="button"
                  className="diag-item-btn"
                  onClick={() => editorRef.current?.jumpToLine(d.line, d.column)}
                >
                  <strong className="mono">
                    [{d.stage} {d.line}:{d.column}] {d.code}
                  </strong>
                  {d.token ? ` near "${d.token}"` : ''}: {d.message}
                </button>
              ))}
            </div>
          ) : policyValid ? (
            <div
              role="status"
              style={{
                padding: '10px 12px',
                borderInlineStart: '3px solid var(--signal-500)',
                background: 'var(--paper)',
                borderTop: '1px solid var(--hairline)',
                borderRight: '1px solid var(--hairline)',
                borderBottom: '1px solid var(--hairline)',
                fontSize: '0.875rem',
              }}
            >
              Valid IDRL policy (candidate hash{' '}
              <span className="mono">{formatShortHash(candidateHash || activePolicyHash, 12)}</span>)
            </div>
          ) : (
            <div
              role="status"
              style={{
                padding: '10px 12px',
                borderInlineStart: '3px solid var(--urgency-high)',
                background: 'var(--urgency-high-tint)',
                color: 'var(--urgency-high-ink)',
                fontSize: '0.875rem',
              }}
            >
              Draft edited. Run Validate to verify syntax and compile the AST.
            </div>
          )}

          {/* Diff-Lite */}
          <section aria-label="Rule diff summary">
            <div className="eyebrow" style={{ marginBottom: 6 }}>
              Diff-Lite vs Active
            </div>
            {diff.entries.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
                No rule additions, removals, or priority changes relative to active policy.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div className="mono" style={{ fontSize: '0.8125rem', color: 'var(--ink)' }}>
                  +{diff.addedCount} added, -{diff.removedCount} removed, {diff.changedCount} priority changed
                </div>
                {diff.entries.map((entry) => (
                  <div
                    key={`${entry.kind}:${entry.name}`}
                    className="mono"
                    style={{
                      padding: '6px 9px',
                      borderRadius: 'var(--radius-control)',
                      background: 'var(--paper)',
                      border: '1px solid var(--hairline)',
                      fontSize: '0.8125rem',
                    }}
                  >
                    {entry.kind === 'added' && `+ RULE ${entry.name} (PRIORITY ${entry.newPriority})`}
                    {entry.kind === 'removed' && `- RULE ${entry.name} (was PRIORITY ${entry.oldPriority})`}
                    {entry.kind === 'priority_changed' &&
                      `~ ${entry.name}: PRIORITY ${entry.oldPriority} -> ${entry.newPriority}`}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Precedence Ladder */}
          <section aria-label="Precedence ladder">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
              <span className="eyebrow">Precedence Ladder</span>
              {selectedCase && (
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  Case {selectedCase.caseId} triggers highlighted
                </span>
              )}
            </div>

            {outlineRules.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>No compiled rules.</p>
            ) : (
              <div style={{ borderTop: '1px solid var(--hairline-strong)' }}>
                {outlineRules.map((r) => {
                  const pct = Math.max(6, Math.round((r.priority / maxPriority) * 100));
                  const isActiveRow = activeRuleName?.toLowerCase() === r.name.toLowerCase();
                  const isTriggered = triggeredBySelected.has(r.name.toLowerCase());

                  return (
                    <div
                      key={`${r.name}-${r.sourceIndex}`}
                      className={`ladder-row ${isActiveRow ? 'is-active' : ''}`}
                    >
                      <div>
                        <div className="mono" style={{ fontSize: '0.875rem', fontWeight: 700 }}>
                          P{r.priority}
                        </div>
                        <div className="ladder-bar-track" aria-hidden="true">
                          <div className="ladder-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div
                          className="mono"
                          style={{
                            fontSize: '0.875rem',
                            fontWeight: 600,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {r.name}
                        </div>
                        <div className="ladder-sub mono">
                          Src #{r.sourceIndex}
                          {isTriggered && selectedCase ? `  [TRIGGERED: ${selectedCase.caseId}]` : ''}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="text-action-btn"
                        onClick={() => {
                          setActiveRuleName(r.name);
                          editorRef.current?.jumpToRule(r.name);
                        }}
                      >
                        Jump to source
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </aside>

      {/* Activate Policy Confirmation Modal */}
      <Modal
        open={confirmActivateOpen}
        title="Activate Candidate Policy"
        onClose={() => setConfirmActivateOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmActivateOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={busyAction === 'activate'}
              onClick={() => {
                void activatePolicyDraft().then((ok) => {
                  if (ok) setConfirmActivateOpen(false);
                });
              }}
            >
              Confirm Activation
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-body)' }}>
          Activating this policy updates the running simulation immediately and reevaluates all open cases.
        </p>
        <div
          className="mono"
          style={{
            padding: 12,
            borderRadius: 'var(--radius-control)',
            background: 'var(--rail)',
            border: '1px solid var(--hairline)',
            fontSize: '0.875rem',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div>Old hash: {formatShortHash(activePolicyHash, 16)}</div>
          <div>New hash: {formatShortHash(candidateHash || activePolicyHash, 16)}</div>
          <div>
            Rules: {outlineRules.length} ({diff.addedCount} added, {diff.removedCount} removed,{' '}
            {diff.changedCount} priority changed)
          </div>
        </div>
      </Modal>

      {/* Revert Draft Confirmation Modal */}
      <Modal
        open={confirmRevertOpen}
        title="Revert Unsaved Policy Edits"
        onClose={() => setConfirmRevertOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmRevertOpen(false)}>
              Keep Editing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                revertPolicyDraft();
                setConfirmRevertOpen(false);
              }}
            >
              Confirm Revert
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-body)' }}>
          Discard your local edits and restore the currently active policy ({formatShortHash(activePolicyHash, 12)})?
        </p>
      </Modal>
    </div>
  );
}
