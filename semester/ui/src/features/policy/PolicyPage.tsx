import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertIcon,
  CheckIcon,
  RewindIcon,
  SearchIcon,
  ShieldIcon,
} from '../../components/icons/Icons';
import { Button, Card, CopyButton, Modal, StatusChip } from '../../components/ui';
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

  // Support deep link /policy?rule=RULE_NAME from Operations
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

  const stateBadge = (() => {
    if (diagnostics.length > 0) {
      return <StatusChip tone="critical" label="INVALID" />;
    }
    if (!policyDirty && policyValid) {
      return <StatusChip tone="standard" label="CLEAN" />;
    }
    if (policyValid) {
      return <StatusChip tone="standard" label="VALID" />;
    }
    return <StatusChip tone="high" label="MODIFIED" />;
  })();

  const canActivate =
    Boolean(world) &&
    connected &&
    policyValid &&
    diagnostics.length === 0 &&
    busyAction === null;

  return (
    <div className="policy-shell">
      {/* Left 60%: CodeMirror 6 Policy Editor */}
      <Card variant="panel" className="policy-editor-pane" style={{ padding: 0 }}>
        <div className="policy-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: 'var(--text-xl)' }}>{strings.policySourceTitle}</h1>
            {stateBadge}
            {policyDirty && (
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--urgency-high-ink)' }}>
                Unsaved changes
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>Active hash</span>
            <span style={{ color: 'var(--topbar-ink)', background: 'var(--green-800)', borderRadius: 'var(--radius-control)' }}>
              <CopyButton
                value={activePolicyHash || '-'}
                label="active policy hash"
                displayText={formatShortHash(activePolicyHash, 12)}
              />
            </span>
          </div>
        </div>

        {policyConflictExternal && (
          <div
            role="alert"
            style={{
              padding: '10px 18px',
              borderBottom: '1px solid var(--urgency-high)',
              background: 'var(--urgency-high-tint)',
              color: 'var(--urgency-high-ink)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              fontSize: 'var(--text-sm)',
            }}
          >
            <span>
              <strong>Active policy changed externally.</strong> Reload active metadata without losing your draft, then validate again.
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void reloadExternalPolicyMetadata()}
            >
              Reload Active Metadata (Keep Draft)
            </Button>
          </div>
        )}

        <div className="policy-toolbar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Button
              variant="secondary"
              size="sm"
              disabled={!connected || busyAction !== null}
              loading={busyAction === 'validate'}
              icon={<CheckIcon size={15} />}
              onClick={() => void validateDraft()}
            >
              {strings.validate}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!canActivate}
              loading={busyAction === 'activate'}
              icon={<ShieldIcon size={15} />}
              onClick={() => setConfirmActivateOpen(true)}
            >
              {strings.activatePolicy}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={!connected || (!policyDirty && diagnostics.length === 0)}
              icon={<RewindIcon size={15} />}
              onClick={() => {
                if (policyDirty) setConfirmRevertOpen(true);
                else revertPolicyDraft();
              }}
            >
              {strings.revertToActive}
            </Button>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <Button
              variant="ghost"
              size="sm"
              icon={<SearchIcon size={14} />}
              onClick={() => editorRef.current?.openFind()}
            >
              Find
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={softWrap}
              onClick={() => setSoftWrap((w) => !w)}
            >
              Wrap: {softWrap ? 'On' : 'Off'}
            </Button>
          </div>
        </div>

        <div className="cm-wrapper">
          <IdrlCodeEditor
            ref={editorRef}
            value={policyDraft}
            diagnostics={diagnostics}
            softWrap={softWrap}
            onChange={setPolicyDraft}
            onCursorChange={(line, col) => setCursorPos({ line, col })}
            onActiveRuleChange={setActiveRuleName}
          />
        </div>

        <div className="policy-statusbar mono">
          <span>
            Ln {cursorPos.line}, Col {cursorPos.col}
          </span>
          <span>
            {activeRuleName ? `Rule: ${activeRuleName}` : 'IDRL 1.1'}
          </span>
        </div>
      </Card>

      {/* Right 40%: Diagnostics, Diff-Lite & Ordered Rule Precedence */}
      <Card variant="panel" className="policy-outline-pane" style={{ padding: 0 }}>
        <div className="policy-head">
          <h2 style={{ fontSize: 'var(--text-xl)' }}>Diagnostics &amp; AST Outline</h2>
          <span className="mono" style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
            {outlineRules.length} rules
          </span>
        </div>

        <div className="outline-scroll">
          {/* Validation Status Banner */}
          {diagnostics.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-live="polite">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: 'var(--urgency-critical-ink)',
                  fontWeight: 700,
                }}
              >
                <AlertIcon size={18} />
                <span>{diagnostics.length} validation diagnostic(s): click to jump</span>
              </div>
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
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--urgency-standard)',
                background: 'var(--urgency-standard-tint)',
                color: 'var(--urgency-standard-ink)',
                fontSize: 'var(--text-sm)',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <CheckIcon size={16} />
              <span>
                Valid IDRL policy (candidate hash:{' '}
                <code className="mono">{formatShortHash(candidateHash || activePolicyHash, 12)}</code>)
              </span>
            </div>
          ) : (
            <div
              role="status"
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--urgency-high)',
                background: 'var(--urgency-high-tint)',
                color: 'var(--urgency-high-ink)',
                fontSize: 'var(--text-sm)',
                fontWeight: 600,
              }}
            >
              Draft edited. Click Validate to check syntax and compile AST before activating.
            </div>
          )}

          {/* Diff-Lite */}
          <section aria-label="Rule diff summary">
            <h3 style={{ fontSize: 'var(--text-md)', marginBottom: 8 }}>Diff-Lite vs Active</h3>
            {diff.entries.length === 0 ? (
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
                No rule additions, removals, or priority changes detected relative to active outline.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-body)' }}>
                  +{diff.addedCount} added, -{diff.removedCount} removed, {diff.changedCount} priority changed
                </div>
                {diff.entries.map((entry) => (
                  <div
                    key={`${entry.kind}:${entry.name}`}
                    className="mono"
                    style={{
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-control)',
                      border: '1px solid var(--hairline)',
                      background: 'var(--surface-subtle)',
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

          {/* Ordered Rule Precedence Table */}
          <section aria-label="Ordered rule precedence">
            <h3 style={{ fontSize: 'var(--text-md)', marginBottom: 8 }}>Ordered Rule Precedence</h3>
            {outlineRules.length === 0 ? (
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>No compiled rules.</p>
            ) : (
              <div className="table-wrap">
                <table className="cmd-table">
                  <thead>
                    <tr>
                      <th>Priority</th>
                      <th>Rule Name</th>
                      <th>Src #</th>
                      <th style={{ textAlign: 'end' }}>Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outlineRules.map((r) => {
                      const pct = Math.max(6, Math.round((r.priority / maxPriority) * 100));
                      const isActiveRow =
                        activeRuleName?.toLowerCase() === r.name.toLowerCase();
                      return (
                        <tr
                          key={`${r.name}-${r.sourceIndex}`}
                          className={isActiveRow ? 'rule-row-active' : undefined}
                        >
                          <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                            <strong>{r.priority}</strong>
                            <span className="priority-bar-track" aria-hidden="true">
                              <span className="priority-bar-fill" style={{ width: `${pct}%`, display: 'block' }} />
                            </span>
                          </td>
                          <td className="mono" style={{ fontWeight: 600 }}>
                            {r.name}
                          </td>
                          <td className="mono">{r.sourceIndex}</td>
                          <td style={{ textAlign: 'end' }}>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setActiveRuleName(r.name);
                                editorRef.current?.jumpToRule(r.name);
                              }}
                            >
                              Jump
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </Card>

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
            background: 'var(--surface-subtle)',
            border: '1px solid var(--hairline)',
            fontSize: 'var(--text-sm)',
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
