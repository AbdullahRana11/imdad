import { describe, expect, it } from 'vitest';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function channelLum(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channelLum(r) + 0.7152 * channelLum(g) + 0.0722 * channelLum(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

const LIGHT_PAIRS: Array<{ name: string; fg: string; bg: string; min: number }> = [
  { name: 'ink on page', fg: '#0A231A', bg: '#FBFCFA', min: 7.0 },
  { name: 'ink on rail', fg: '#0A231A', bg: '#F1F5F0', min: 7.0 },
  { name: 'ink-body on paper', fg: '#28403A', bg: '#FFFFFF', min: 7.0 },
  { name: 'ink-muted on page', fg: '#566B62', bg: '#FBFCFA', min: 4.5 },
  { name: 'ink-muted on rail', fg: '#566B62', bg: '#F1F5F0', min: 4.5 },
  { name: 'brand link on page', fg: '#166A50', bg: '#FBFCFA', min: 4.5 },
  { name: 'primary btn white on #117A4D', fg: '#FFFFFF', bg: '#117A4D', min: 4.5 },
  { name: 'top bar white on green-900', fg: '#FFFFFF', bg: '#0C3A2B', min: 7.0 },
  { name: 'sim mark marigold-ink on marigold-100', fg: '#5A3D00', bg: '#FFF4D1', min: 7.0 },
  { name: 'sim mark marigold-300 on green-900', fg: '#FFD66B', bg: '#0C3A2B', min: 7.0 },
  { name: 'urgency critical AAA', fg: '#7A150B', bg: '#FCE8E3', min: 7.0 },
  { name: 'urgency soon AAA', fg: '#5E3800', bg: '#FFF0D4', min: 7.0 },
  { name: 'urgency routine AAA', fg: '#064C2C', bg: '#E3F6EC', min: 7.0 },
  { name: 'urgency unknown AAA', fg: '#232C28', bg: '#ECF0EC', min: 7.0 },
  { name: 'urgency info AAA', fg: '#0A465C', bg: '#E2F2F8', min: 7.0 },
  { name: 'unit status Available AAA on rail', fg: '#064C2C', bg: '#F1F5F0', min: 7.0 },
  { name: 'unit status Offline AAA on rail', fg: '#232C28', bg: '#F1F5F0', min: 7.0 },
  { name: 'unit status Reserved AAA on paper', fg: '#5E3800', bg: '#FFFFFF', min: 7.0 },
];

const DARK_PAIRS: Array<{ name: string; fg: string; bg: string; min: number }> = [
  { name: 'dark ink on green-950', fg: '#FFFFFF', bg: '#07231A', min: 7.0 },
  { name: 'dark ink-body on rail', fg: '#D6E7DF', bg: '#0A2D22', min: 7.0 },
  { name: 'dark ink-muted on paper', fg: '#9BB8AB', bg: '#0F3A2D', min: 4.5 },
  { name: 'dark brand on paper', fg: '#46C98A', bg: '#0F3A2D', min: 4.5 },
  { name: 'dark primary btn #07231A on #17A468', fg: '#07231A', bg: '#17A468', min: 4.5 },
  { name: 'dark urgency critical AAA', fg: '#FFDAD4', bg: '#45150E', min: 7.0 },
  { name: 'dark urgency soon AAA', fg: '#FFE8BF', bg: '#402904', min: 7.0 },
  { name: 'dark urgency routine AAA', fg: '#D4FAEA', bg: '#093B25', min: 7.0 },
  { name: 'dark urgency unknown AAA', fg: '#E6F0EC', bg: '#10352A', min: 7.0 },
  { name: 'dark urgency info AAA', fg: '#D4F1FC', bg: '#0B3342', min: 7.0 },
  { name: 'editor keywords on #07231A', fg: '#BFEBD3', bg: '#07231A', min: 7.0 },
  { name: 'editor actions on #07231A', fg: '#7FF0DC', bg: '#07231A', min: 7.0 },
  { name: 'editor facts on #07231A', fg: '#C9F35A', bg: '#07231A', min: 7.0 },
  { name: 'editor numbers on #07231A', fg: '#FFD66B', bg: '#07231A', min: 7.0 },
];

describe('Margalla Morning WCAG 2.2 AA / AAA contrast pairs', () => {
  it('verifies all Light theme pairs (AA general, AAA urgency/status)', () => {
    for (const pair of LIGHT_PAIRS) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      expect(ratio, `${pair.name}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(pair.min);
    }
  });

  it('verifies all Night theme and Rulebook editor pairs', () => {
    for (const pair of DARK_PAIRS) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      expect(ratio, `${pair.name}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(pair.min);
    }
  });
});
