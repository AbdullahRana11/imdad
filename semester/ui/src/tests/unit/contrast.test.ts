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
  { name: 'ink on page', fg: '#08241B', bg: '#F4F7F6', min: 7.0 },
  { name: 'ink on surface', fg: '#08241B', bg: '#FFFFFF', min: 7.0 },
  { name: 'ink-body on surface', fg: '#26413A', bg: '#FFFFFF', min: 7.0 },
  { name: 'ink-body on subtle', fg: '#26413A', bg: '#EDF2F0', min: 7.0 },
  { name: 'ink-muted on surface', fg: '#53695F', bg: '#FFFFFF', min: 4.5 },
  { name: 'ink-muted on page', fg: '#53695F', bg: '#F4F7F6', min: 4.5 },
  { name: 'brand link on surface', fg: '#0C6B4A', bg: '#FFFFFF', min: 4.5 },
  { name: 'primary btn white on green-700', fg: '#FFFFFF', bg: '#0C6B4A', min: 4.5 },
  { name: 'topbar white on green-900', fg: '#FFFFFF', bg: '#07392A', min: 7.0 },
  { name: 'topbar muted on green-900', fg: '#CBE5DA', bg: '#07392A', min: 7.0 },
  { name: 'urgency critical AAA', fg: '#781510', bg: '#FDECEA', min: 7.0 },
  { name: 'urgency high AAA', fg: '#643700', bg: '#FFF3DD', min: 7.0 },
  { name: 'urgency standard AAA', fg: '#064D34', bg: '#E0FAEE', min: 7.0 },
  { name: 'urgency unknown AAA', fg: '#24362E', bg: '#EDF2F0', min: 7.0 },
  { name: 'urgency info AAA', fg: '#0B4163', bg: '#E4F2FA', min: 7.0 },
];

const DARK_PAIRS: Array<{ name: string; fg: string; bg: string; min: number }> = [
  { name: 'dark ink on green-950', fg: '#F2FDF8', bg: '#04261B', min: 7.0 },
  { name: 'dark ink-body on surface', fg: '#D2ECE1', bg: '#073224', min: 7.0 },
  { name: 'dark ink-muted on surface', fg: '#98C0AF', bg: '#073224', min: 4.5 },
  { name: 'dark brand on surface', fg: '#43D197', bg: '#073224', min: 4.5 },
  { name: 'dark primary btn ink on green-500', fg: '#04261B', bg: '#17AE78', min: 4.5 },
  { name: 'dark urgency critical AAA', fg: '#FFDAD6', bg: '#421310', min: 7.0 },
  { name: 'dark urgency high AAA', fg: '#FFE6BD', bg: '#3E2705', min: 7.0 },
  { name: 'dark urgency standard AAA', fg: '#CFFAE5', bg: '#093D2A', min: 7.0 },
  { name: 'dark urgency unknown AAA', fg: '#E0ECE7', bg: '#0E3A2B', min: 7.0 },
  { name: 'dark urgency info AAA', fg: '#D4EEFC', bg: '#0B334D', min: 7.0 },
];

describe('WCAG 2.2 AA / AAA color token contrast', () => {
  it('passes all Calm Command Light theme contrast requirements', () => {
    for (const pair of LIGHT_PAIRS) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      expect(ratio, `${pair.name} (${pair.fg} on ${pair.bg}) = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(
        pair.min,
      );
    }
  });

  it('passes all Night Shift Dark theme contrast requirements', () => {
    for (const pair of DARK_PAIRS) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      expect(ratio, `${pair.name} (${pair.fg} on ${pair.bg}) = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(
        pair.min,
      );
    }
  });
});
