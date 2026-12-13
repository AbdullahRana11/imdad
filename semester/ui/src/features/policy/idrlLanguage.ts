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

/* Deliberate dark Rulebook editor palette (AA+ verified on #07231A) */
export const idrlPineNightHighlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.keyword, color: '#BFEBD3', fontWeight: '700' },
    { tag: tags.definitionKeyword, color: '#7FF0DC', fontWeight: '700' },
    { tag: tags.propertyName, color: '#C9F35A', fontWeight: '600' },
    { tag: tags.string, color: '#F0EAD6' },
    { tag: tags.number, color: '#FFD66B', fontWeight: '600' },
    { tag: tags.comment, color: '#9BB8AB', fontStyle: 'italic' },
    { tag: tags.operator, color: '#BFEBD3' },
    { tag: tags.variableName, color: '#FFFFFF', fontWeight: '600' },
  ]),
);

export const idrlPineNightTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      fontSize: '14px',
      fontFamily: 'var(--font-code)',
      backgroundColor: '#07231A',
      color: '#FFFFFF',
    },
    '.cm-scroller': {
      overflow: 'auto',
      fontFamily: 'var(--font-code)',
      lineHeight: '1.65',
    },
    '.cm-gutters': {
      backgroundColor: '#051A13',
      color: '#9BB8AB',
      borderRight: '1px solid rgba(191, 235, 211, 0.16)',
      fontFamily: 'var(--font-code)',
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#0C3A2B',
      color: '#FFD66B',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(70, 201, 138, 0.1)',
    },
    '.cm-cursor': {
      borderLeftColor: '#7FF0DC',
      borderLeftWidth: '2px',
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(127, 240, 220, 0.24) !important',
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
      borderRadius: '3px',
      border: '1px solid rgba(255, 214, 107, 0.45)',
      backgroundColor: 'rgba(242, 169, 0, 0.18)',
      color: '#FFD66B',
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
    span.textContent = `Priority ${this.priority}`;
    span.title = `Higher numbers are checked first (${this.priority})`;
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
