import type { LonLat } from '../../lib/geo';

/**
 * Visualization centroids for the synthetic 6-zone Rawalpindi–Islamabad educational fixture.
 *
 * The simulator backend stores only zone identifiers (plus the demo RWP pin [73.06, 33.61]).
 * Coordinates below are verified approximate map centroids for Rawalpindi (RWP), Saddar (SAD),
 * Satellite Town (SAT), Chaklala (CHK), and Islamabad (ISB) within the offline PMTiles extract.
 * ISO is an isolated synthetic test zone with no real coordinates by design.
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
    areaConfirmed: true,
    note: 'Uses the demo pin [73.06, 33.61] in central Rawalpindi.',
  },
  SAD: {
    code: 'SAD',
    lonLat: [73.045, 33.595],
    areaGuess: 'Saddar',
    areaConfirmed: true,
    note: 'Verified visualization centroid for Saddar, Rawalpindi.',
  },
  SAT: {
    code: 'SAT',
    lonLat: [73.065, 33.637],
    areaGuess: 'Satellite Town',
    areaConfirmed: true,
    note: 'Verified visualization centroid for Satellite Town, Rawalpindi.',
  },
  CHK: {
    code: 'CHK',
    lonLat: [73.099, 33.617],
    areaGuess: 'Chaklala',
    areaConfirmed: true,
    note: 'Verified visualization centroid for Chaklala, Rawalpindi.',
  },
  ISB: {
    code: 'ISB',
    lonLat: [73.048, 33.684],
    areaGuess: 'Islamabad',
    areaConfirmed: true,
    note: 'Verified visualization centroid for central Islamabad.',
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
