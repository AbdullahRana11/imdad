import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, CopyButton, InlineHelp, Modal, StatusLamp } from '../../components/ui';
import { formatShortHash } from '../../lib/format';
import { humanizeRule } from '../../lib/plain';
import { computePolicyDiffLite } from '../../lib/policyDiff';
import type { Diagnostic } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import { useSim } from '../../lib/simStore';
import { IdrlCodeEditor, type IdrlEditorHandle } from './IdrlCodeEditor';
import './policy.css';

function plainDiagnosticText(d: Diagnostic): string {
  const code = d.code.toUpperCase();
  if (code.includes('DUPLICATE')) return `Two rules use the same name on line ${d.line}. Each rule needs its own name.`;
  if (code.includes('SYNTAX') || code.includes('PARSE')) return `There is a formatting problem on line ${d.line}. Click here to jump to it.`;
  if (code.includes('NOTE_TOO_LONG')) return `The note on line ${d.line} is too long.`;
  return `There is a rule problem on line ${d.line}. Click here to jump to that line.`;
}

export default function PolicyPage() {
  const { settings, strings } = useSettings();
  const isEngineer = settings.viewMode === 'engineer';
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

  // Warn before closing tab when unsaved edits exist
  useEffect(() => {
    if (!policyDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [policyDirty]);

  // Deep link /policy?rule=RULE_NAME from Case story links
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
    if (diagnostics.length > 0) return <StatusLamp tone="critical" label="Has problems" />;
    if (!policyDirty && policyValid) return <StatusLamp tone="standard" label="Unchanged" />;
    if (policyValid) return <StatusLamp tone="standard" label="Ready" />;
    return <StatusLamp tone="high" label="Edited" />;
  })();

  const canActivate =
    Boolean(world) &&
    connected &&
    policyValid &&
    diagnostics.length === 0 &&
    busyAction === null;

  return (
    <div className="policy-shell">
      {/* Left ~60%: Dark Rulebook Editor */}
      <section className="policy-editor-col" aria-label="Rulebook source editor">
        <div className="policy-header-bar">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.75rem' }}>{strings.policySourceTitle}</h1>
              {stateLamp}
              {policyDirty && (
                <span style={{ fontSize: '0.875rem', color: 'var(--urgency-high-ink)', fontWeight: 600 }}>
                  Unsaved changes
                </span>
              )}
            </div>
            <p style={{ color: 'var(--ink-muted)', marginTop: 4, fontSize: '0.9375rem' }}>
              These rules tell Imdad how to read a report and what to suggest. Higher numbers are checked first.{' '}
              {isEngineer && <span className="mono">(IDRL 1.1)</span>}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <InlineHelp
              term="Rulebook version"
              explanation="A short fingerprint of the exact rules in use. It changes whenever any rule is changed."
              example={`Current version: ${formatShortHash(activePolicyHash, 8)}`}
            />
            <CopyButton
              value={activePolicyHash || '-'}
              label="rulebook version"
              displayText={formatShortHash(activePolicyHash, 8)}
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
              <strong>Another change updated the active rulebook.</strong> Reload its summary while keeping your edits.
            </span>
            <Button variant="secondary" size="sm" onClick={() => void reloadExternalPolicyMetadata()}>
              Reload active version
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
              Line {cursorPos.line}, Col {cursorPos.col}
            </span>
            <span>{activeRuleName ? humanizeRule(activeRuleName) : 'Rulebook language (IDRL)'}</span>
            <span>version {formatShortHash(candidateHash || activePolicyHash, 8)}</span>
          </div>
        </div>
      </section>

      {/* Right ~40%: Rules in Order + Plain Diagnostics */}
      <aside className="policy-outline-col rail-surface" aria-label="Rules in order and checks">
        <div className="outline-sticky-head">
          <div>
            <span className="eyebrow">Checked top to bottom</span>
            <h2 style={{ fontSize: '1.25rem' }}>Rules in order</h2>
          </div>
          <span className="mono" style={{ fontSize: '0.875rem', fontWeight: 600 }}>
            {outlineRules.length} rules
          </span>
        </div>

        <div className="outline-scroll">
          {/* Plain + technical validation status */}
          {diagnostics.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-live="polite">
              <StatusLamp
                tone="critical"
                label={`${diagnostics.length} problem(s) found — click to jump`}
              />
              {diagnostics.map((d, idx) => (
                <button
                  key={`${d.line}:${d.column}:${idx}`}
                  type="button"
                  className="diag-item-btn"
                  onClick={() => editorRef.current?.jumpToLine(d.line, d.column)}
                >
                  <strong>{plainDiagnosticText(d)}</strong>
                  <span className="mono" style={{ fontSize: '0.8125rem' }}>
                    [{d.stage} {d.line}:{d.column}] {d.code}
                    {d.token ? ` near "${d.token}"` : ''}: {d.message}
                  </span>
                </button>
              ))}
            </div>
          ) : policyValid ? (
            <div
              role="status"
              style={{
                padding: '10px 12px',
                borderInlineStart: '3px solid var(--fresh-500)',
                background: 'var(--paper)',
                borderTop: '1px solid var(--hairline)',
                borderRight: '1px solid var(--hairline)',
                borderBottom: '1px solid var(--hairline)',
                fontSize: '0.9375rem',
              }}
            >
              No problems found. Ready to use (version{' '}
              <span className="mono">{formatShortHash(candidateHash || activePolicyHash, 8)}</span>).
            </div>
          ) : (
            <div
              role="status"
              style={{
                padding: '10px 12px',
                borderInlineStart: '3px solid var(--urgency-high)',
                background: 'var(--urgency-high-tint)',
                color: 'var(--urgency-high-ink)',
                fontSize: '0.9375rem',
              }}
            >
              You edited the rulebook. Click <strong>Check rules</strong> before using it.
            </div>
          )}

          {/* What changed */}
          <section aria-label="What changed">
            <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: 6 }}>
              What changed
            </div>
            {diff.entries.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
                No rules added, removed or re-ordered compared to the active rulebook.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: '0.875rem', color: 'var(--ink)' }}>
                  {diff.addedCount} added, {diff.removedCount} removed, {diff.changedCount} priority changed
                </div>
                {diff.entries.map((entry) => (
                  <div
                    key={`${entry.kind}:${entry.name}`}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-control)',
                      background: 'var(--paper)',
                      border: '1px solid var(--hairline)',
                      fontSize: '0.875rem',
                    }}
                  >
                    {entry.kind === 'added' && `Added "${humanizeRule(entry.name)}" (priority ${entry.newPriority})`}
                    {entry.kind === 'removed' && `Removed "${humanizeRule(entry.name)}" (was priority ${entry.oldPriority})`}
                    {entry.kind === 'priority_changed' &&
                      `Moved "${humanizeRule(entry.name)}" from priority ${entry.oldPriority} to ${entry.newPriority}`}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Ordered Rule List */}
          <section aria-label="Rules in order">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
              <span style={{ fontWeight: 600, fontSize: '0.9375rem' }}>All rules</span>
              {selectedCase && (
                <span style={{ fontSize: '0.8125rem', color: 'var(--brand)', fontWeight: 600 }}>
                  Marking rules used on {selectedCase.caseId}
                </span>
              )}
            </div>

            {outlineRules.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>No rules parsed yet.</p>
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
                        <div className="mono" style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                          {r.priority}
                        </div>
                        <div className="ladder-bar-track" aria-hidden="true">
                          <div className="ladder-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                          {humanizeRule(r.name)}
                        </div>
                        <div className="ladder-sub mono">
                          {r.name}
                          {isEngineer ? ` · #${r.sourceIndex}` : ''}
                          {isTriggered && selectedCase ? ` · Used on ${selectedCase.caseId}` : ''}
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
                        Show in editor
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </aside>

      {/* Activate Rulebook Modal */}
      <Modal
        open={confirmActivateOpen}
        title="Use this rulebook?"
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
              Use this rulebook
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-body)' }}>
          This changes how the running simulation behaves. All open cases will be checked again under the updated rules.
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
          <div>Current version: {formatShortHash(activePolicyHash, 12)}</div>
          <div>New version: {formatShortHash(candidateHash || activePolicyHash, 12)}</div>
          <div>
            Total rules: {outlineRules.length} ({diff.addedCount} added, {diff.removedCount} removed,{' '}
            {diff.changedCount} changed)
          </div>
        </div>
      </Modal>

      {/* Undo Changes Confirmation Modal */}
      <Modal
        open={confirmRevertOpen}
        title="Undo your changes?"
        onClose={() => setConfirmRevertOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmRevertOpen(false)}>
              Keep editing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                revertPolicyDraft();
                setConfirmRevertOpen(false);
              }}
            >
              Undo changes
            </Button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-body)' }}>
          Throw away your edits and go back to the active rulebook (version {formatShortHash(activePolicyHash, 8)})?
        </p>
      </Modal>
    </div>
  );
}
