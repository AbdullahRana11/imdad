import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Protocol } from 'pmtiles';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AmbulanceIcon, CloseIcon, FireTruckIcon, PinIcon, RescueRingIcon } from '../../components/icons/Icons';
import { Button, IconButton, StatusLamp } from '../../components/ui';
import { aggregateZonesFromFleet } from '../../lib/format';
import { formatStraightLine, haversineKm, type LonLat } from '../../lib/geo';
import { capabilityWord, plainUnitStatus } from '../../lib/plain';
import type { Binding, CaseSnapshot, UnitSnapshot } from '../../lib/schemas';
import { useSettings } from '../../lib/settingsStore';
import { buildMapStyle } from './mapStyle';
import { MAP_BOUNDS, MAP_CENTER, ZONE_CENTERS, zoneLabel, zoneLonLat } from './zone-centers';
import './map.css';

let pmtilesRegistered = false;
function ensurePmtilesProtocol() {
  if (pmtilesRegistered) return;
  const protocol = new Protocol();
  maplibregl.addProtocol('pmtiles', protocol.tile);
  pmtilesRegistered = true;
}

type ResolvedTileMode = 'pmtiles' | 'online-fallback' | 'list-fallback';
let cachedTileModePromise: Promise<ResolvedTileMode> | null = null;
function resolveTileMode(): Promise<ResolvedTileMode> {
  if (cachedTileModePromise) return cachedTileModePromise;
  if (!supportsWebGL()) {
    cachedTileModePromise = Promise.resolve('list-fallback');
    return cachedTileModePromise;
  }
  cachedTileModePromise = fetch('/tiles/rawalpindi-islamabad.pmtiles', { method: 'HEAD' })
    .then((r): ResolvedTileMode => {
      if (r.ok) return 'pmtiles';
      return navigator.onLine ? 'online-fallback' : 'list-fallback';
    })
    .catch((): ResolvedTileMode => (navigator.onLine ? 'online-fallback' : 'list-fallback'));
  return cachedTileModePromise;
}

function nearestMappedZone(lngLat: LonLat): string {
  let best = 'RWP';
  let bestDist = Number.POSITIVE_INFINITY;
  for (const [code, z] of Object.entries(ZONE_CENTERS)) {
    if (!z.lonLat) continue;
    const d = haversineKm(lngLat, z.lonLat);
    if (d < bestDist) {
      bestDist = d;
      best = code;
    }
  }
  return best;
}

function supportsWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl'),
    );
  } catch {
    return false;
  }
}

export function RealMap({
  units,
  bindings,
  selectedCase,
  canConfirmLocation,
  busyPin,
  onConfirmLocation,
  onOpenUnits,
}: {
  units: readonly UnitSnapshot[];
  bindings: readonly Binding[];
  selectedCase: CaseSnapshot | null;
  canConfirmLocation: boolean;
  busyPin: boolean;
  onConfirmLocation: (zoneId: string, lonLat?: LonLat) => Promise<void>;
  onOpenUnits: () => void;
}) {
  const { resolvedTheme, reducedMotion } = useSettings();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  const [tileMode, setTileMode] = useState<'checking' | 'pmtiles' | 'online-fallback' | 'list-fallback'>('checking');
  const [mapReady, setMapReady] = useState(false);
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [legendOpen, setLegendOpen] = useState(false);

  const canConfirmRef = useRef(canConfirmLocation);
  const onConfirmRef = useRef(onConfirmLocation);
  canConfirmRef.current = canConfirmLocation;
  onConfirmRef.current = onConfirmLocation;

  const zoneSummaries = useMemo(() => aggregateZonesFromFleet(units), [units]);
  const summaryById = useMemo(() => new Map(zoneSummaries.map((z) => [z.zoneId, z])), [zoneSummaries]);
  const availableCount = useMemo(
    () => units.filter((u) => u.status === 'available' && u.serviceable).length,
    [units],
  );

  // Resolve cached tile source once per session so navigation never aborts probes
  useEffect(() => {
    let cancelled = false;
    void resolveTileMode().then((mode) => {
      if (!cancelled) setTileMode(mode);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Escape closes any open zone or legend popover on the map
  useEffect(() => {
    if (!selectedZone && !legendOpen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedZone(null);
        setLegendOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedZone, legendOpen]);

  // Build / re-theme MapLibre GL instance
  useEffect(() => {
    if (tileMode !== 'pmtiles' && tileMode !== 'online-fallback') return;
    const host = containerRef.current;
    if (!host) return;

    ensurePmtilesProtocol();
    const map = new maplibregl.Map({
      container: host,
      style: buildMapStyle(resolvedTheme, tileMode),
      center: [MAP_CENTER[0], MAP_CENTER[1]],
      zoom: 11.4,
      minZoom: 9.5,
      maxZoom: 14.5,
      maxBounds: [
        [MAP_BOUNDS[0] - 0.1, MAP_BOUNDS[1] - 0.08],
        [MAP_BOUNDS[2] + 0.1, MAP_BOUNDS[3] + 0.08],
      ],
      attributionControl: false,
    });

    map.on('load', () => {
      if (!map.getSource('straight-links')) {
        map.addSource('straight-links', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addLayer({
          id: 'straight-links-line',
          type: 'line',
          source: 'straight-links',
          paint: {
            'line-color': resolvedTheme === 'dark' ? '#46C98A' : '#166A50',
            'line-width': 2.2,
            'line-dasharray': [2, 2],
          },
        });
      }
      map.resize();
      setMapReady(true);
    });

    map.on('error', () => {
      if (!mapRef.current) return;
      if (tileMode === 'pmtiles') {
        // Keep markers visible unless vector source completely failed before loading
      }
    });

    map.on('click', (e: maplibregl.MapMouseEvent) => {
      const target = e.originalEvent.target as HTMLElement | null;
      if (target?.closest('.maplibregl-marker')) return;
      if (canConfirmRef.current) {
        const picked: LonLat = [e.lngLat.lng, e.lngLat.lat];
        const z = nearestMappedZone(picked);
        setSelectedZone(z);
      } else {
        setSelectedZone(null);
      }
    });

    mapRef.current = map;
    return () => {
      setMapReady(false);
      for (const m of markersRef.current) m.remove();
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [resolvedTheme, tileMode]);

  // Straight-line GeoJSON links from incident pin to bound / eligible suggested units' zones
  const straightLinks = useMemo(() => {
    const pin = selectedCase?.pin;
    if (!selectedCase || !pin) return [];

    const caseBindings = bindings.filter((b) => b.caseId === selectedCase.caseId);
    const zoneIdsToLink = new Set<string>();

    for (const b of caseBindings) {
      const u = units.find((item) => item.id === b.unitId);
      if (u) zoneIdsToLink.add(u.homeZone);
    }
    if (zoneIdsToLink.size === 0 && pin.confirmed) {
      for (const list of Object.values(selectedCase.candidates)) {
        const top = list.find((c) => c.eligible);
        if (top) zoneIdsToLink.add(top.homeZone);
      }
    }

    const from: LonLat = [pin.lon, pin.lat];
    const out: Array<{ zoneId: string; to: LonLat; mid: LonLat; label: string; showTag: boolean }> = [];
    for (const zid of zoneIdsToLink) {
      const to = zoneLonLat(zid);
      if (!to) continue;
      const km = haversineKm(from, to);
      out.push({
        zoneId: zid,
        to,
        mid: [from[0] + (to[0] - from[0]) * 0.56, from[1] + (to[1] - from[1]) * 0.56],
        label: formatStraightLine(km),
        showTag: km >= 0.35,
      });
    }
    return out;
  }, [selectedCase, bindings, units]);

  // Sync straight-line GeoJSON source & all HTML markers cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const src = map.getSource('straight-links') as maplibregl.GeoJSONSource | undefined;
    const pin = selectedCase?.pin;
    if (src) {
      src.setData({
        type: 'FeatureCollection',
        features:
          pin && straightLinks.length > 0
            ? straightLinks.map((l) => ({
                type: 'Feature',
                properties: { zoneId: l.zoneId },
                geometry: {
                  type: 'LineString',
                  coordinates: [
                    [pin.lon, pin.lat],
                    [l.to[0], l.to[1]],
                  ],
                },
              }))
            : [],
      });
    }

    for (const m of markersRef.current) m.remove();
    markersRef.current = [];

    // 1. Zone markers
    for (const z of Object.values(ZONE_CENTERS)) {
      if (!z.lonLat) continue;
      const sum = summaryById.get(z.code);
      const amb = sum?.availableByCap.ambulance ?? 0;
      const fire = sum?.availableByCap.fire ?? 0;
      const res = sum?.availableByCap.rescue ?? 0;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `map-zone-btn ${selectedZone === z.code ? 'is-selected' : ''}`.trim();
      btn.setAttribute(
        'aria-label',
        `Zone ${zoneLabel(z.code)}: ${amb} ambulance, ${fire} fire, ${res} rescue available`,
      );
      btn.innerHTML = `
        <span class="map-zone-code">${zoneLabel(z.code)}</span>
        <span class="map-zone-counts">
          <span class="map-zone-count" title="Ambulances free">A ${amb}</span>
          <span class="map-zone-count" title="Fire units free">F ${fire}</span>
          <span class="map-zone-count" title="Rescue units free">R ${res}</span>
        </span>
      `;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        setSelectedZone((prev) => (prev === z.code ? null : z.code));
      });

      const marker = new maplibregl.Marker({ element: btn, anchor: 'center' })
        .setLngLat([z.lonLat[0], z.lonLat[1]])
        .addTo(map);
      marker.getElement().style.zIndex = '4';
      markersRef.current.push(marker);
    }

    // 2. Incident pin marker (plotted at exact data [lon, lat])
    if (pin) {
      const el = document.createElement('div');
      el.className = `map-pin-marker ${pin.confirmed ? 'map-pin-confirmed' : 'map-pin-target'}`.trim();
      el.setAttribute(
        'aria-label',
        pin.confirmed ? `Confirmed incident location in ${pin.zoneId}` : 'Unconfirmed location target',
      );
      if (pin.confirmed) {
        el.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z"/></svg>`;
      }
      const pinMarker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([pin.lon, pin.lat])
        .addTo(map);
      pinMarker.getElement().style.zIndex = '5';
      markersRef.current.push(pinMarker);
    }

    // 3. Cross-zone straight-line midpoint labels (omitted when pin sits in same zone)
    for (const l of straightLinks) {
      if (!l.showTag) continue;
      const tag = document.createElement('div');
      tag.className = 'map-distance-tag';
      tag.textContent = l.label;
      const lblMarker = new maplibregl.Marker({ element: tag, anchor: 'bottom', offset: [0, -8] })
        .setLngLat([l.mid[0], l.mid[1]])
        .addTo(map);
      lblMarker.getElement().style.zIndex = '2';
      markersRef.current.push(lblMarker);
    }
  }, [mapReady, summaryById, selectedZone, selectedCase?.pin, straightLinks]);

  // Smooth 600ms camera transition when the selected case's pin appears or moves
  const flyKey = selectedCase?.pin
    ? `${selectedCase.caseId}:${selectedCase.pin.lon}:${selectedCase.pin.lat}:${selectedCase.pin.confirmed}`
    : selectedCase?.caseId ?? 'none';

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const pin = selectedCase?.pin;
    if (pin) {
      map.flyTo({
        center: [pin.lon, pin.lat],
        zoom: 12.1,
        duration: reducedMotion ? 0 : 600,
      });
    }
  }, [flyKey, mapReady, reducedMotion, selectedCase?.pin]);

  // Flag data pin / zone mismatch honestly without silently moving the pin
  const pinMismatchKm = useMemo(() => {
    const pin = selectedCase?.pin;
    if (!pin) return null;
    const approx = zoneLonLat(pin.zoneId);
    if (!approx) return null;
    const dist = haversineKm([pin.lon, pin.lat], approx);
    return dist > 4 ? Math.round(dist * 10) / 10 : null;
  }, [selectedCase?.pin]);

  const isoUnits = useMemo(() => units.filter((u) => u.homeZone === 'ISO'), [units]);
  const activeZoneUnits = useMemo(
    () => (selectedZone ? units.filter((u) => u.homeZone === selectedZone) : []),
    [selectedZone, units],
  );

  const handleFitAll = () => {
    mapRef.current?.fitBounds(
      [
        [73.01, 33.575],
        [73.12, 33.71],
      ],
      { padding: 60, duration: reducedMotion ? 0 : 500 },
    );
  };

  const handleResetView = () => {
    mapRef.current?.flyTo({
      center: [MAP_CENTER[0], MAP_CENTER[1]],
      zoom: 11.4,
      duration: reducedMotion ? 0 : 500,
    });
  };

  return (
    <section className="map-pane" aria-label="Rawalpindi and Islamabad simulation map">
      <div ref={containerRef} className="map-canvas-host" />

      {tileMode === 'list-fallback' && (
        <div className="map-fallback-box" role="region" aria-label="Zone fallback list">
          <div>
            <h2 style={{ fontSize: '1.25rem' }}>Map tiles not found. Showing zones as a list.</h2>
            <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
              Real map. Units, times and cases are simulated.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', borderTop: '1px solid var(--hairline)' }}>
            {Object.values(ZONE_CENTERS).map((z) => {
              const s = summaryById.get(z.code);
              const av = s
                ? s.availableByCap.ambulance + s.availableByCap.fire + s.availableByCap.rescue
                : 0;
              return (
                <div
                  key={z.code}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 4px',
                    borderBottom: '1px solid var(--hairline)',
                  }}
                >
                  <div>
                    <strong className="mono">{zoneLabel(z.code)}</strong>{' '}
                    <span style={{ color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
                      {z.lonLat ? `(${av} available)` : 'Synthetic zone, no map location'}
                    </span>
                  </div>
                  {canConfirmLocation && (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={busyPin}
                      onClick={() => void onConfirmLocation(z.code)}
                    >
                      Confirm here
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Minimal top-left overlays: Units drawer button + Legend */}
      <div className="map-top-left">
        <Button variant="secondary" size="sm" onClick={onOpenUnits}>
          Units ({units.length} units, {availableCount} available)
        </Button>
        <Button
          variant="secondary"
          size="sm"
          aria-expanded={legendOpen}
          onClick={() => {
            setLegendOpen((o) => !o);
            setSelectedZone(null);
          }}
        >
          Legend
        </Button>
      </div>

      {/* Top-right 44px keyboard-operable map controls */}
      {tileMode !== 'list-fallback' && (
        <div className="map-top-right" role="group" aria-label="Map zoom and framing controls">
          <button
            type="button"
            className="map-ctrl-btn"
            aria-label="Zoom in"
            title="Zoom in"
            onClick={() => mapRef.current?.zoomIn({ duration: reducedMotion ? 0 : 250 })}
          >
            +
          </button>
          <button
            type="button"
            className="map-ctrl-btn"
            aria-label="Zoom out"
            title="Zoom out"
            onClick={() => mapRef.current?.zoomOut({ duration: reducedMotion ? 0 : 250 })}
          >
            -
          </button>
          <button
            type="button"
            className="map-ctrl-btn"
            aria-label="Fit all zones"
            title="Fit all zones"
            onClick={handleFitAll}
          >
            Fit
          </button>
          <button
            type="button"
            className="map-ctrl-btn"
            aria-label="Reset map view"
            title="Reset view"
            onClick={handleResetView}
          >
            Reset
          </button>
        </div>
      )}

      {/* Selected Zone Popover */}
      {selectedZone && (
        <div className="map-popover-card" role="dialog" aria-label={`Zone ${selectedZone} details`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <strong className="mono" style={{ fontSize: '1.05rem', color: 'var(--ink)' }}>
              Zone {zoneLabel(selectedZone)}
            </strong>
            <IconButton label="Close zone details" onClick={() => setSelectedZone(null)}>
              <CloseIcon size={15} />
            </IconButton>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
            {ZONE_CENTERS[selectedZone]?.note}
          </p>
          {activeZoneUnits.length === 0 ? (
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>No simulated units stationed in this zone.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid var(--hairline)', paddingTop: 8 }}>
              {activeZoneUnits.map((u) => {
                const st = plainUnitStatus(u, bindings);
                return (
                  <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span>
                      <strong className="mono">{u.id}</strong>{' '}
                      <span style={{ color: 'var(--ink-muted)', fontSize: '0.875rem' }}>
                        {capabilityWord(u.capability)}
                      </span>
                    </span>
                    <StatusLamp tone={st.tone} label={st.label} />
                  </div>
                );
              })}
            </div>
          )}
          {canConfirmLocation && (
            <Button
              variant="primary"
              size="sm"
              loading={busyPin}
              onClick={() => {
                const zid = selectedZone;
                setSelectedZone(null);
                void onConfirmLocation(zid);
              }}
            >
              Confirm incident in {selectedZone}
            </Button>
          )}
        </div>
      )}

      {/* Legend Popover */}
      {legendOpen && (
        <div className="map-popover-card" role="dialog" aria-label="Map legend">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <strong>Map legend</strong>
            <IconButton label="Close legend" onClick={() => setLegendOpen(false)}>
              <CloseIcon size={15} />
            </IconButton>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AmbulanceIcon size={16} /> <span><strong>A</strong> = Ambulance units free</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FireTruckIcon size={16} /> <span><strong>F</strong> = Fire units free</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <RescueRingIcon size={16} /> <span><strong>R</strong> = Rescue units free</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <PinIcon size={16} style={{ color: 'var(--urgency-critical)' }} />{' '}
              <span>Confirmed incident location</span>
            </div>
            <div style={{ borderTop: '1px solid var(--hairline)', paddingTop: 6, color: 'var(--ink-muted)' }}>
              Dashed lines show straight-line distances between the incident and a unit zone, never road routes.
            </div>
          </div>
        </div>
      )}

      {/* Bottom caption, attribution, and honest synthetic ISO tray */}
      <div className="map-bottom-bar">
        <div className="map-caption-pill">
          <strong>Real map. Units, times and cases are simulated.</strong>{' '}
          <span style={{ color: 'var(--ink-muted)' }}>© OpenStreetMap contributors</span>
          {pinMismatchKm !== null && selectedCase?.pin && (
            <div style={{ color: 'var(--urgency-high-ink)', marginTop: 3 }}>
              Note: Case pin coordinates sit about {pinMismatchKm} km from the approximate {selectedCase.pin.zoneId} marker; both are kept as reported.
            </div>
          )}
        </div>

        <div className="map-iso-tray" aria-label="Synthetic isolated zone">
          <strong>ISO — Synthetic zone, no map location</strong>
          <span style={{ color: 'var(--ink-muted)' }}>
            {isoUnits.length === 0 ? '0 simulated units' : `${isoUnits.length} simulated unit(s)`}
          </span>
        </div>
      </div>

      {/* Screen-reader accessible text alternative for map zones, units, and distances */}
      <div className="sr-only">
        <h3>Map zones and simulated units</h3>
        <ul>
          {Object.values(ZONE_CENTERS).map((z) => {
            const zUnits = units.filter((u) => u.homeZone === z.code);
            return (
              <li key={z.code}>
                {z.code} ({z.lonLat ? 'mapped approximate zone center' : 'synthetic zone, no map location'}):{' '}
                {zUnits.map((u) => `${u.id} ${capabilityWord(u.capability)} ${plainUnitStatus(u, bindings).label}`).join(', ') || 'no units'}.
              </li>
            );
          })}
          {straightLinks.map((l) => (
            <li key={l.zoneId}>
              Distance to {l.zoneId}: {l.label}.
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
