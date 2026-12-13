import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, indentOnInput } from '@codemirror/language';
import { linter, lintGutter, type Diagnostic as CmDiagnostic } from '@codemirror/lint';
import { openSearchPanel, searchKeymap } from '@codemirror/search';
import { Compartment, EditorState } from '@codemirror/state';
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import type { Diagnostic } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import {
  idrlDarkHighlight,
  idrlEditorTheme,
  idrlLanguage,
  idrlLightHighlight,
} from './idrlLanguage';

export interface IdrlEditorHandle {
  jumpToLine: (line: number, column?: number) => void;
  jumpToRule: (ruleName: string) => void;
  openFind: () => void;
}

function buildCmDiagnostics(doc: EditorState['doc'], items: readonly Diagnostic[]): CmDiagnostic[] {
  return items.map((d) => {
    const safeLine = Math.min(Math.max(1, d.line || 1), doc.lines);
    const lineInfo = doc.line(safeLine);
    const colOffset = Math.min(Math.max(0, (d.column || 1) - 1), lineInfo.length);
    const from = lineInfo.from + colOffset;
    const tokenLen = Math.max(1, d.token ? Math.min(d.token.length, lineInfo.to - from) : 1);
    const to = Math.min(lineInfo.to, from + tokenLen);
    return {
      from,
      to: Math.max(from, to),
      severity: 'error',
      message: `[${d.stage}] ${d.code}: ${d.message}`,
    };
  });
}

export const IdrlCodeEditor = forwardRef<
  IdrlEditorHandle,
  {
    value: string;
    diagnostics: readonly Diagnostic[];
    softWrap: boolean;
    onChange: (next: string) => void;
    onCursorChange?: (line: number, col: number) => void;
    onActiveRuleChange?: (ruleName: string | null) => void;
  }
>(function IdrlCodeEditor(
  { value, diagnostics, softWrap, onChange, onCursorChange, onActiveRuleChange },
  ref,
) {
  const { resolvedTheme } = useSettings();
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const wrapCompartment = useRef(new Compartment()).current;
  const themeCompartment = useRef(new Compartment()).current;
  const lintCompartment = useRef(new Compartment()).current;
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const onActiveRuleRef = useRef(onActiveRuleChange);
  const diagnosticsRef = useRef(diagnostics);
  const [focused, setFocused] = useState(false);

  onChangeRef.current = onChange;
  onCursorRef.current = onCursorChange;
  onActiveRuleRef.current = onActiveRuleChange;
  diagnosticsRef.current = diagnostics;

  useEffect(() => {
    if (!hostRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        drawSelection(),
        indentOnInput(),
        bracketMatching(),
        idrlLanguage,
        idrlEditorTheme,
        themeCompartment.of(resolvedTheme === 'dark' ? idrlDarkHighlight : idrlLightHighlight),
        wrapCompartment.of(softWrap ? EditorView.lineWrapping : []),
        lintGutter(),
        lintCompartment.of(linter((v) => buildCmDiagnostics(v.state.doc, diagnosticsRef.current))),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
          if (update.selectionSet || update.docChanged) {
            const head = update.state.selection.main.head;
            const line = update.state.doc.lineAt(head);
            onCursorRef.current?.(line.number, head - line.from + 1);

            if (onActiveRuleRef.current) {
              let found: string | null = null;
              for (let ln = line.number; ln >= 1; ln--) {
                const text = update.state.doc.line(ln).text;
                const match = text.match(/^\s*RULE\s+([A-Za-z_][A-Za-z0-9_-]*)/i);
                if (match && match[1]) {
                  found = match[1];
                  break;
                }
              }
              onActiveRuleRef.current(found);
            }
          }
          if (update.focusChanged) {
            setFocused(update.view.hasFocus);
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external document changes (e.g. initial fetch, reset, revert)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  // Reconfigure wrap/theme/diagnostics dynamically
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: [
        wrapCompartment.reconfigure(softWrap ? EditorView.lineWrapping : []),
        themeCompartment.reconfigure(
          resolvedTheme === 'dark' ? idrlDarkHighlight : idrlLightHighlight,
        ),
        lintCompartment.reconfigure(
          linter((v) => buildCmDiagnostics(v.state.doc, diagnostics)),
        ),
      ],
    });
  }, [softWrap, resolvedTheme, diagnostics, wrapCompartment, themeCompartment, lintCompartment]);

  useImperativeHandle(
    ref,
    () => ({
      jumpToLine(line: number, column = 1) {
        const view = viewRef.current;
        if (!view) return;
        const safeLine = Math.min(Math.max(1, line), view.state.doc.lines);
        const lineObj = view.state.doc.line(safeLine);
        const pos = lineObj.from + Math.min(Math.max(0, column - 1), lineObj.length);
        view.dispatch({
          selection: { anchor: pos },
          effects: EditorView.scrollIntoView(pos, { y: 'center' }),
        });
        view.focus();
      },
      jumpToRule(ruleName: string) {
        const view = viewRef.current;
        if (!view) return;
        const target = ruleName.toLowerCase();
        for (let ln = 1; ln <= view.state.doc.lines; ln++) {
          const text = view.state.doc.line(ln).text;
          const m = text.match(/^\s*RULE\s+([A-Za-z_][A-Za-z0-9_-]*)/i);
          if (m?.[1]?.toLowerCase() === target) {
            const lineObj = view.state.doc.line(ln);
            view.dispatch({
              selection: { anchor: lineObj.from, head: lineObj.to },
              effects: EditorView.scrollIntoView(lineObj.from, { y: 'center' }),
            });
            view.focus();
            return;
          }
        }
      },
      openFind() {
        const view = viewRef.current;
        if (!view) return;
        view.focus();
        openSearchPanel(view);
      },
    }),
    [],
  );

  return (
    <div
      className={`cm-host ${focused ? 'is-focused' : ''}`}
      ref={hostRef}
      aria-label="IDRL policy code editor"
    />
  );
});
