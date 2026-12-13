import type { StyleSpecification } from 'maplibre-gl';

/**
 * Custom desaturated "Margalla Morning" cartographic styles over our local
 * Protomaps v4 vector extract (`/tiles/rawalpindi-islamabad.pmtiles`), plus a
 * fallback online raster style when the local file is absent.
 */
export function buildMapStyle(
  theme: 'light' | 'dark',
  tileMode: 'pmtiles' | 'online-fallback',
): StyleSpecification {
  if (tileMode === 'online-fallback') {
    return {
      version: 8,
      sources: {
        osm: {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors',
        },
      },
      layers: [
        {
          id: 'osm-raster',
          type: 'raster',
          source: 'osm',
          paint:
            theme === 'dark'
              ? { 'raster-brightness-max': 0.55, 'raster-saturation': -0.5, 'raster-contrast': 0.15 }
              : { 'raster-saturation': -0.45, 'raster-contrast': -0.05 },
        },
      ],
    };
  }

  const dark = theme === 'dark';
  const land = dark ? '#0B241B' : '#EEF2EC';
  const park = dark ? '#123629' : '#D9E8D3';
  const scrub = dark ? '#102F24' : '#E2ECD9';
  const water = dark ? '#0D2B33' : '#CFE0E6';
  const buildingFill = dark ? '#103126' : '#E5EAE3';
  const buildingLine = dark ? '#184032' : '#D6DFD4';
  const roadCasing = dark ? '#081B14' : '#CDD8CE';
  const roadMajor = dark ? '#245242' : '#FFFFFF';
  const roadMinor = dark ? '#173A2E' : '#F6F9F5';
  const roadPath = dark ? '#133127' : '#E3E9E2';
  const boundaryLine = dark ? '#2B5B4A' : '#B7C7B8';
  const labelInk = dark ? '#DCECE3' : '#1E382E';
  const labelSub = dark ? '#9CB9AC' : '#4C635A';
  const labelHalo = dark ? '#071E16' : '#F8FAF7';
  const roadLabelInk = dark ? '#BDD6CA' : '#3E574E';

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:8314';

  return {
    version: 8,
    glyphs: `${origin}/map/fonts/{fontstack}/{range}.pbf`,
    sources: {
      protomaps: {
        type: 'vector',
        url: 'pmtiles:///tiles/rawalpindi-islamabad.pmtiles',
        attribution: '© OpenStreetMap contributors',
      },
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': land },
      },
      {
        id: 'earth',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'earth',
        paint: { 'fill-color': land },
      },
      {
        id: 'landcover-green',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'landcover',
        filter: ['in', ['get', 'kind'], ['literal', ['forest', 'wood', 'scrub', 'grass', 'farmland']]],
        paint: {
          'fill-color': [
            'match',
            ['get', 'kind'],
            ['forest', 'wood'],
            park,
            scrub,
          ],
          'fill-opacity': 0.85,
        },
      },
      {
        id: 'landuse-parks',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'landuse',
        filter: ['in', ['get', 'kind'], ['literal', ['park', 'nature_reserve', 'national_park', 'forest', 'recreation_ground', 'golf_course']]],
        paint: { 'fill-color': park },
      },
      {
        id: 'water-fill',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'water',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: { 'fill-color': water },
      },
      {
        id: 'water-line',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'water',
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: {
          'line-color': water,
          'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1, 14, 4],
        },
      },
      {
        id: 'buildings-fill',
        type: 'fill',
        source: 'protomaps',
        'source-layer': 'buildings',
        minzoom: 13,
        paint: {
          'fill-color': buildingFill,
          'fill-outline-color': buildingLine,
          'fill-opacity': 0.72,
        },
      },
      {
        id: 'roads-minor',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'roads',
        minzoom: 11,
        filter: ['in', ['get', 'kind'], ['literal', ['minor_road', 'service', 'track', 'path', 'other']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['match', ['get', 'kind'], 'path', roadPath, roadMinor],
          'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 14, 2.2],
        },
      },
      {
        id: 'roads-major-casing',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'roads',
        filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road', 'medium_road']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': roadCasing,
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            9,
            1.8,
            12,
            ['match', ['get', 'kind'], 'highway', 5.5, 'major_road', 4, 2.5],
            14,
            ['match', ['get', 'kind'], 'highway', 8.5, 'major_road', 6.5, 4.2],
          ],
        },
      },
      {
        id: 'roads-major',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'roads',
        filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road', 'medium_road']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': roadMajor,
          'line-width': [
            'interpolate',
            ['linear'],
            ['zoom'],
            9,
            1.1,
            12,
            ['match', ['get', 'kind'], 'highway', 3.8, 'major_road', 2.6, 1.5],
            14,
            ['match', ['get', 'kind'], 'highway', 6.2, 'major_road', 4.6, 2.8],
          ],
        },
      },
      {
        id: 'boundaries-line',
        type: 'line',
        source: 'protomaps',
        'source-layer': 'boundaries',
        paint: {
          'line-color': boundaryLine,
          'line-width': 1,
          'line-dasharray': [3, 3],
        },
      },
      {
        id: 'road-labels',
        type: 'symbol',
        source: 'protomaps',
        'source-layer': 'roads',
        minzoom: 12.2,
        filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]],
        layout: {
          'symbol-placement': 'line',
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
          'text-max-angle': 30,
        },
        paint: {
          'text-color': roadLabelInk,
          'text-halo-color': labelHalo,
          'text-halo-width': 1.4,
        },
      },
      {
        id: 'place-labels-suburbs',
        type: 'symbol',
        source: 'protomaps',
        'source-layer': 'places',
        minzoom: 11,
        filter: ['in', ['get', 'kind'], ['literal', ['neighbourhood', 'suburb', 'quarter']]],
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 12,
          'text-padding': 4,
        },
        paint: {
          'text-color': labelSub,
          'text-halo-color': labelHalo,
          'text-halo-width': 1.5,
        },
      },
      {
        id: 'place-labels-cities',
        type: 'symbol',
        source: 'protomaps',
        'source-layer': 'places',
        filter: ['in', ['get', 'kind'], ['literal', ['city', 'town']]],
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Noto Sans Medium'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 9, 13, 13, 16],
          'text-padding': 6,
        },
        paint: {
          'text-color': labelInk,
          'text-halo-color': labelHalo,
          'text-halo-width': 2,
        },
      },
    ],
  };
}
