import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { RangeSetBuilder } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  ViewPlugin,
  WidgetType,
  type DecorationSet,
  type ViewUpdate,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';

const KEY_WORDS = new Set(['RULE', 'WHEN', 'THEN', 'AND', 'OR', 'NOT', 'PRIORITY']);
const ACTION_WORDS = new Set(['DISPATCH', 'ACTION', 'URGENCY', 'NOTE']);
const FACT_WORDS = new Set([
  'TAG',
  'HAZARD',
  'EVIDENCE',
  'FLAG',
  'AFFECTED',
  'PLACE_PRESENT',
  'IS',
  'HAS',
  'IN',
]);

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
      if (KEY_WORDS.has(word)) return 'keyword';
      if (ACTION_WORDS.has(word)) return 'definitionKeyword';
      if (FACT_WORDS.has(word)) return 'propertyName';
      return 'variableName';
    }

    stream.next();
    return null;
  },
});

/* Deliberate elevated "Pine Night" syntax highlight palette (AA+ verified on #071A14) */
export const idrlPineNightHighlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.keyword, color: '#8CF0BE', fontWeight: '700' },
    { tag: tags.definitionKeyword, color: '#6FE3D2', fontWeight: '700' },
    { tag: tags.propertyName, color: '#C6F26A', fontWeight: '600' },
    { tag: tags.string, color: '#E5DEC9' },
    { tag: tags.number, color: '#F0DFAE', fontWeight: '600' },
    { tag: tags.comment, color: '#8BA399', fontStyle: 'italic' },
    { tag: tags.operator, color: '#98B5A8' },
    { tag: tags.variableName, color: '#FFFFFF', fontWeight: '600' },
  ]),
);

export const idrlPineNightTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      fontSize: '14px',
      fontFamily: 'var(--font-code)',
      backgroundColor: '#071A14',
      color: '#FFFFFF',
    },
    '.cm-scroller': {
      overflow: 'auto',
      fontFamily: 'var(--font-code)',
      lineHeight: '1.65',
    },
    '.cm-gutters': {
      backgroundColor: '#05140F',
      color: '#8BA399',
      borderRight: '1px solid rgba(140, 240, 190, 0.14)',
      fontFamily: 'var(--font-code)',
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#0B2A21',
      color: '#C6F26A',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(25, 178, 107, 0.1)',
    },
    '.cm-cursor': {
      borderLeftColor: '#6FE3D2',
      borderLeftWidth: '2px',
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(111, 227, 210, 0.24) !important',
    },
    '.cm-diagnostic-error': {
      borderBottom: '2px wavy #FF6B57',
    },
    '.cm-lintRange-error': {
      backgroundImage: 'none',
      textDecoration: 'underline wavy #FF6B57',
      textUnderlineOffset: '3px',
    },
    '.cm-priority-widget': {
      display: 'inline-block',
      marginLeft: '10px',
      padding: '1px 6px',
      borderRadius: '2px',
      border: '1px solid rgba(240, 223, 174, 0.4)',
      backgroundColor: 'rgba(199, 154, 43, 0.16)',
      color: '#F0DFAE',
      fontFamily: 'var(--font-mono)',
      fontSize: '11px',
      fontWeight: '600',
      verticalAlign: 'middle',
      userSelect: 'none',
    },
  },
  { dark: true },
);

class PriorityBadgeWidget extends WidgetType {
  readonly priority: string;
  constructor(priority: string) {
    super();
    this.priority = priority;
  }
  toDOM(): HTMLElement {
    const span = document.createElement('span');
    span.className = 'cm-priority-widget';
    span.textContent = `P${this.priority}`;
    span.title = `Rule precedence priority ${this.priority}`;
    return span;
  }
}

function buildPriorityDecorations(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const doc = view.state.doc;
  for (let ln = 1; ln <= doc.lines; ln++) {
    const line = doc.line(ln);
    const match = line.text.match(/^\s*RULE\s+[A-Za-z_][A-Za-z0-9_-]*\s+PRIORITY\s+(\d+)/i);
    if (match && match[1]) {
      builder.add(line.to, line.to, Decoration.widget({ widget: new PriorityBadgeWidget(match[1]), side: 1 }));
    }
  }
  return builder.finish();
}

export const idrlPriorityWidgets = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = buildPriorityDecorations(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = buildPriorityDecorations(update.view);
      }
    }
  },
  { decorations: (v) => v.decorations },
);
