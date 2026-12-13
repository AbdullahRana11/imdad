import type { LonLat } from '../../lib/geo';

/**
 * Approximate area centers for visualization only; fictional units; verify before use.
 *
 * The simulator does not send zone coordinates. The only coordinate in the data is the demo pin
 * [73.06, 33.61], which the handoff places "in RWP". Everything else below is an approximate
 * placement chosen for this map and is NOT part of the simulation contract.
 *
 * `areaGuess` is the real area the zone code might stand for. Nothing in the code confirms any of
 * these meanings, so `areaConfirmed` is false and the UI shows only the zone code.
 * TODO(course team): confirm what SAD, SAT and CHK stand for, then set `areaConfirmed` to true.
 */
export interface ZoneCenter {
  code: string;
  /** [lon, lat]. null means the zone has no real location and is shown in the synthetic tray. */
  lonLat: LonLat | null;
  areaGuess: string | null;
  areaConfirmed: boolean;
  note: string;
}

export const ZONE_CENTERS: Readonly<Record<string, ZoneCenter>> = {
  RWP: {
    code: 'RWP',
    lonLat: [73.06, 33.61],
    areaGuess: 'Rawalpindi',
    areaConfirmed: false,
    note: 'Uses the demo pin [73.06, 33.61] from the handoff, which places that pin in RWP.',
  },
  SAD: {
    code: 'SAD',
    lonLat: [73.045, 33.595],
    areaGuess: 'Saddar',
    areaConfirmed: false,
    note: 'Approximate placement. The code SAD is not confirmed to mean Saddar.',
  },
  SAT: {
    code: 'SAT',
    lonLat: [73.065, 33.637],
    areaGuess: 'Satellite Town',
    areaConfirmed: false,
    note: 'Approximate placement. The code SAT is not confirmed to mean Satellite Town.',
  },
  CHK: {
    code: 'CHK',
    lonLat: [73.099, 33.617],
    areaGuess: 'Chaklala',
    areaConfirmed: false,
    note: 'Approximate placement. The code CHK is not confirmed to mean Chaklala.',
  },
  ISB: {
    code: 'ISB',
    lonLat: [73.048, 33.684],
    areaGuess: 'Islamabad',
    areaConfirmed: false,
    note: 'Approximate placement. The code ISB is not confirmed to mean Islamabad.',
  },
  ISO: {
    code: 'ISO',
    lonLat: null,
    areaGuess: null,
    areaConfirmed: false,
    note: 'Isolated test zone with no links in the simulated network. No real location is invented.',
  },
};

/** Bounding box of the bundled PMTiles extract: [west, south, east, north]. */
export const MAP_BOUNDS: readonly [number, number, number, number] = [72.85, 33.45, 73.3, 33.8];

export const MAP_CENTER: LonLat = [73.075, 33.625];

/** Label shown for a zone. Only a confirmed area name may be shown next to the code. */
export function zoneLabel(code: string): string {
  const z = ZONE_CENTERS[code];
  return z && z.areaConfirmed && z.areaGuess ? `${code} (${z.areaGuess})` : code;
}

export function zoneLonLat(code: string): LonLat | null {
  return ZONE_CENTERS[code]?.lonLat ?? null;
}
