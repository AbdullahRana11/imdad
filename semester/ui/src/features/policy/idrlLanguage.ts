import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

const RULE_KEYWORDS = new Set(['RULE', 'PRIORITY', 'WHEN', 'THEN']);
const EFFECT_KEYWORDS = new Set(['DISPATCH', 'ACTION', 'URGENCY', 'NOTE']);
const CONDITION_KEYWORDS = new Set(['TAG', 'HAZARD', 'EVIDENCE', 'FLAG', 'AFFECTED', 'IS', 'HAS', 'IN']);
const LOGIC_KEYWORDS = new Set(['AND', 'OR', 'NOT']);

export const idrlLanguage = StreamLanguage.define({
  token(stream) {
    if (stream.eatSpace()) return null;

    if (stream.match('//') || stream.match('#')) {
      stream.skipToEnd();
      return 'comment';
    }

    if (stream.match(/"(?:[^"\\]|\\.)*"/)) {
      return 'string';
    }

    if (stream.match(/\d+/)) {
      return 'number';
    }

    if (stream.match(/^(?:>=|<=|!=|=|:|,|\(|\))/)) {
      return 'operator';
    }

    if (stream.match(/[A-Za-z_][A-Za-z0-9_-]*/)) {
      const word = stream.current().toUpperCase();
      if (RULE_KEYWORDS.has(word)) return 'keyword';
      if (EFFECT_KEYWORDS.has(word)) return 'definitionKeyword';
      if (CONDITION_KEYWORDS.has(word)) return 'propertyName';
      if (LOGIC_KEYWORDS.has(word)) return 'logicOperator';
      return 'variableName';
    }

    stream.next();
    return null;
  },
});

export const idrlLightHighlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.keyword, color: '#07392A', fontWeight: '700' },
    { tag: tags.definitionKeyword, color: '#0C6B4A', fontWeight: '700' },
    { tag: tags.propertyName, color: '#0B4163', fontWeight: '700' },
    { tag: tags.logicOperator, color: '#643700', fontWeight: '700' },
    { tag: tags.string, color: '#26413A' },
    { tag: tags.number, color: '#781510', fontWeight: '600' },
    { tag: tags.comment, color: '#53695F', fontStyle: 'italic' },
    { tag: tags.operator, color: '#53695F' },
    { tag: tags.variableName, color: '#08241B', fontWeight: '600' },
  ]),
);

export const idrlDarkHighlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.keyword, color: '#86E8BE', fontWeight: '700' },
    { tag: tags.definitionKeyword, color: '#43D197', fontWeight: '700' },
    { tag: tags.propertyName, color: '#7FF0DC', fontWeight: '700' },
    { tag: tags.logicOperator, color: '#FFE6BD', fontWeight: '700' },
    { tag: tags.string, color: '#D2ECE1' },
    { tag: tags.number, color: '#FFDAD6', fontWeight: '600' },
    { tag: tags.comment, color: '#98C0AF', fontStyle: 'italic' },
    { tag: tags.operator, color: '#98C0AF' },
    { tag: tags.variableName, color: '#F2FDF8', fontWeight: '600' },
  ]),
);

export const idrlEditorTheme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '14.5px',
    fontFamily: 'var(--font-mono)',
    backgroundColor: 'var(--surface)',
    color: 'var(--ink)',
  },
  '.cm-scroller': {
    overflow: 'auto',
    fontFamily: 'var(--font-mono)',
    lineHeight: '1.6',
  },
  '.cm-gutters': {
    backgroundColor: 'var(--surface-subtle)',
    color: 'var(--ink-muted)',
    borderRight: '1px solid var(--hairline)',
    fontFamily: 'var(--font-mono)',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--green-100)',
    color: 'var(--urgency-standard-ink)',
  },
  '.cm-activeLine': {
    backgroundColor: 'rgba(15, 138, 95, 0.06)',
  },
  '.cm-cursor': {
    borderLeftColor: 'var(--brand)',
    borderLeftWidth: '2px',
  },
  '.cm-selectionBackground, ::selection': {
    backgroundColor: 'rgba(20, 184, 176, 0.22) !important',
  },
  '.cm-diagnostic-error': {
    borderBottom: '2px wavy var(--urgency-critical)',
  },
  '.cm-lintRange-error': {
    backgroundImage: 'none',
    textDecoration: 'underline wavy var(--urgency-critical)',
    textUnderlineOffset: '3px',
  },
});
