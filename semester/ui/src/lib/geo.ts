export type LonLat = readonly [lon: number, lat: number];

const EARTH_RADIUS_KM = 6371.0088;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Great-circle (straight-line) distance in kilometres. This is NOT a road distance. */
export function haversineKm(a: LonLat, b: LonLat): number {
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Plain label for a straight-line distance, for example "about 6 km in a straight line". */
export function formatStraightLine(km: number): string {
  if (km < 1) return 'under 1 km in a straight line';
  if (km < 10) return `about ${Math.round(km * 10) / 10} km in a straight line`;
  return `about ${Math.round(km)} km in a straight line`;
}
