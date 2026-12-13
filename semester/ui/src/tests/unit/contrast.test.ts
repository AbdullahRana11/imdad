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
  { name: 'ink on page', fg: '#0A1F18', bg: '#F5F7F4', min: 7.0 },
  { name: 'ink on rail', fg: '#0A1F18', bg: '#EEF2EE', min: 7.0 },
  { name: 'ink-body on paper', fg: '#27403A', bg: '#FFFFFF', min: 7.0 },
  { name: 'ink-muted on page', fg: '#566B62', bg: '#F5F7F4', min: 4.5 },
  { name: 'ink-muted on rail', fg: '#566B62', bg: '#EEF2EE', min: 4.5 },
  { name: 'brand on paper', fg: '#117C49', bg: '#FFFFFF', min: 4.5 },
  { name: 'primary btn white on #117C49', fg: '#FFFFFF', bg: '#117C49', min: 4.5 },
  { name: 'commandbar white on pine-900', fg: '#FFFFFF', bg: '#0B2A21', min: 7.0 },
  { name: 'stage on pine-950', fg: '#FFFFFF', bg: '#071A14', min: 7.0 },
  { name: 'inverted queue row white on pine-900', fg: '#FFFFFF', bg: '#0B2A21', min: 7.0 },
  { name: 'urgency critical AAA', fg: '#7A150B', bg: '#FCE9E5', min: 7.0 },
  { name: 'urgency high AAA', fg: '#623B00', bg: '#FFF1D6', min: 7.0 },
  { name: 'urgency standard AAA', fg: '#064C2C', bg: '#DDF7EA', min: 7.0 },
  { name: 'urgency unknown AAA', fg: '#232C28', bg: '#EAEFEB', min: 7.0 },
  { name: 'urgency info AAA', fg: '#0A465C', bg: '#E3F3F9', min: 7.0 },
  { name: 'unit status AVAILABLE AAA on rail', fg: '#064C2C', bg: '#EEF2EE', min: 7.0 },
  { name: 'unit status OFFLINE AAA on rail', fg: '#232C28', bg: '#EEF2EE', min: 7.0 },
  { name: 'unit status BLOCKED AAA on paper', fg: '#7A150B', bg: '#FFFFFF', min: 7.0 },
];

const DARK_PAIRS: Array<{ name: string; fg: string; bg: string; min: number }> = [
  { name: 'dark ink on pine-950', fg: '#FFFFFF', bg: '#071A14', min: 7.0 },
  { name: 'dark ink-body on rail', fg: '#D6E7DF', bg: '#0B2A21', min: 7.0 },
  { name: 'dark ink-muted on paper', fg: '#98B5A8', bg: '#0F3429', min: 4.5 },
  { name: 'dark brand on paper', fg: '#3DD68C', bg: '#0F3429', min: 4.5 },
  { name: 'dark primary btn #071A14 on #19B26B', fg: '#071A14', bg: '#19B26B', min: 4.5 },
  { name: 'dark urgency critical AAA', fg: '#FFDAD4', bg: '#45150E', min: 7.0 },
  { name: 'dark urgency high AAA', fg: '#FFE8BF', bg: '#402904', min: 7.0 },
  { name: 'dark urgency standard AAA', fg: '#D4FAEA', bg: '#093B25', min: 7.0 },
  { name: 'dark urgency unknown AAA', fg: '#E6F0EC', bg: '#10352A', min: 7.0 },
  { name: 'dark urgency info AAA', fg: '#D4F1FC', bg: '#0B3342', min: 7.0 },
  { name: 'Pine Night keywords on #071A14', fg: '#8CF0BE', bg: '#071A14', min: 7.0 },
  { name: 'Pine Night actions on #071A14', fg: '#6FE3D2', bg: '#071A14', min: 7.0 },
  { name: 'Pine Night facts on #071A14', fg: '#C6F26A', bg: '#071A14', min: 7.0 },
  { name: 'Pine Night numbers on #071A14', fg: '#F0DFAE', bg: '#071A14', min: 7.0 },
];

describe('Field Instrument WCAG 2.2 AA / AAA contrast pairs', () => {
  it('verifies all Light theme pairs (AA general, AAA urgency/status)', () => {
    for (const pair of LIGHT_PAIRS) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      expect(ratio, `${pair.name}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(pair.min);
    }
  });

  it('verifies all Night Shift Dark & Pine Night pairs', () => {
    for (const pair of DARK_PAIRS) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      expect(ratio, `${pair.name}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(pair.min);
    }
  });
});
