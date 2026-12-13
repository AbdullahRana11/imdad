import { lazy, Suspense, type ReactNode, useMemo } from 'react';
import { aggregateZonesFromFleet, SYNTHETIC_EDGES } from '../../lib/format';
import { computeZoneHops } from '../../lib/pipeline';
import type { CaseSnapshot, UnitSnapshot } from '../../lib/schemas';

const StageCausticLight = lazy(() =>
  import('../../scenes/StageCausticLight').then((m) => ({ default: m.StageCausticLight })),
);

const STAGE_COORDS: Readonly<Record<string, { x: number; y: number }>> = {
  RWP: { x: 110, y: 165 },
  SAD: { x: 255, y: 92 },
  SAT: { x: 255, y: 238 },
  CHK: { x: 405, y: 165 },
  ISB: { x: 545, y: 238 },
  ISO: { x: 645, y: 92 },
};

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export function SituationStage({
  units,
  selectedCase,
  ambientSlot,
  emptyOverlay,
}: {
  units: readonly UnitSnapshot[];
  selectedCase: CaseSnapshot | null;
  ambientSlot?: ReactNode;
  emptyOverlay?: ReactNode;
}) {
  const zoneSummaries = useMemo(() => aggregateZonesFromFleet(units), [units]);
  const summaryById = useMemo(
    () => new Map(zoneSummaries.map((z) => [z.zoneId, z])),
    [zoneSummaries],
  );

  const pinnedZone = selectedCase?.pin?.zoneId ?? null;
  const pinConfirmed = Boolean(selectedCase?.pin?.confirmed);
  const hasCandidates = Boolean(
    selectedCase && Object.keys(selectedCase.candidates).length > 0,
  );

  const hopDistances = useMemo(() => {
    if (!pinnedZone || !hasCandidates) return null;
    return computeZoneHops(pinnedZone);
  }, [pinnedZone, hasCandidates]);

  const allZoneIds = useMemo(() => {
    const ids = new Set<string>(Object.keys(STAGE_COORDS));
    for (const u of units) ids.add(u.homeZone);
    return Array.from(ids);
  }, [units]);

  const pinToken =
    selectedCase && pinConfirmed && pinnedZone ? `${selectedCase.caseId}:${pinnedZone}` : null;
  const criticalToken =
    selectedCase?.alerts[0]
      ? `${selectedCase.caseId}:${selectedCase.alerts[0].code}:${selectedCase.alerts[0].createdAt}`
      : null;

  return (
    <section
      className="plate-stage"
      aria-label="Situation Stage synthetic zone network"
      style={{
        minHeight: selectedCase ? 410 : 365,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: selectedCase ? '16px 20px 64px' : '16px 20px 14px',
      }}
    >
      <Suspense fallback={null}>
        <StageCausticLight
          focusZone={pinnedZone}
          pinConfirmToken={pinToken}
          criticalToken={criticalToken}
        />
      </Suspense>
      {ambientSlot}

      {/* Top instrument metadata line inside the dark stage */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <span
          className="mono"
          style={{
            fontSize: '0.75rem',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--on-dark-muted)',
          }}
        >
          Situation Stage
        </span>
        <div
          className="mono"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            fontSize: '0.75rem',
            color: 'var(--on-dark-muted)',
          }}
        >
          <span>
            <span style={{ color: '#3DD68C', marginInlineEnd: 5 }}>■</span>AMB
          </span>
          <span>
            <span style={{ color: '#E99A0C', marginInlineEnd: 5 }}>■</span>FIRE
          </span>
          <span>
            <span style={{ color: '#6FE3D2', marginInlineEnd: 5 }}>■</span>RESCUE
          </span>
        </div>
      </div>

      {/* Cartographic / Transit SVG Graph */}
      <div style={{ position: 'relative', zIndex: 2, flex: '1 1 auto', display: 'flex', alignItems: 'center' }}>
        <svg
          viewBox="0 0 740 315"
          role="img"
          aria-labelledby="stage-svg-title"
          style={{ width: '100%', height: 'auto', maxHeight: 300, display: 'block' }}
        >
          <title id="stage-svg-title">
            Synthetic 6-zone dispatch network showing live capability ring gauges, unit markers, and confirmed pin state
          </title>

          <defs>
            <pattern id="stage-offline-hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
            </pattern>
          </defs>

          {/* Subtle instrument reticle hairlines */}
          <line x1="20" y1="165" x2="720" y2="165" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
          <line x1="255" y1="20" x2="255" y2="295" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
          <line x1="405" y1="20" x2="405" y2="295" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />

          {/* Real BFS hop-distance range rings ONLY when routing candidates exist */}
          {hopDistances && pinnedZone && STAGE_COORDS[pinnedZone] && (
            <g aria-hidden="true">
              {[1, 2].map((hop) => {
                const pos = STAGE_COORDS[pinnedZone]!;
                return (
                  <g key={hop}>
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={hop * 155}
                      fill="none"
                      stroke="rgba(111, 227, 210, 0.2)"
                      strokeWidth="1"
                      strokeDasharray="4 6"
                    />
                    <text
                      x={pos.x + hop * 155 - 8}
                      y={pos.y - 6}
                      textAnchor="end"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fill="rgba(111, 227, 210, 0.65)"
                    >
                      {hop} hop{hop > 1 ? 's' : ''}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Connected synthetic edges with midpoint transit ticks */}
          {SYNTHETIC_EDGES.map(([a, b]) => {
            const pa = STAGE_COORDS[a]!;
            const pb = STAGE_COORDS[b]!;
            const mx = (pa.x + pb.x) / 2;
            const my = (pa.y + pb.y) / 2;
            const dx = pb.x - pa.x;
            const dy = pb.y - pa.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = (-dy / len) * 5;
            const ny = (dx / len) * 5;

            const aReachable = hopDistances && hopDistances[a] !== undefined;
            const bReachable = hopDistances && hopDistances[b] !== undefined;
            const lit = Boolean(aReachable && bReachable);

            return (
              <g key={`${a}-${b}`}>
                <line
                  x1={pa.x}
                  y1={pa.y}
                  x2={pb.x}
                  y2={pb.y}
                  stroke={lit ? 'rgba(111, 227, 210, 0.72)' : 'rgba(140, 240, 190, 0.34)'}
                  strokeWidth={lit ? '2' : '1.4'}
                />
                <line
                  x1={mx - nx}
                  y1={my - ny}
                  x2={mx + nx}
                  y2={my + ny}
                  stroke="rgba(198, 242, 106, 0.55)"
                  strokeWidth="1.2"
                />
              </g>
            );
          })}

          {/* Zone Nodes with 3-arc capability ring gauges + docked unit markers */}
          {allZoneIds.map((zid, idx) => {
            const pos = STAGE_COORDS[zid] ?? { x: 640, y: 240 + idx * 12 };
            const summary = summaryById.get(zid);
            const unitsHere = units.filter((u) => u.homeZone === zid);
            const isIsolated = zid === 'ISO';
            const isPinned = pinnedZone === zid;
            const hop = hopDistances?.[zid];

            const ambAvail = summary?.availableByCap.ambulance ?? 0;
            const fireAvail = summary?.availableByCap.fire ?? 0;
            const resAvail = summary?.availableByCap.rescue ?? 0;
            const ambTotal = summary?.totalByCap.ambulance ?? 0;
            const fireTotal = summary?.totalByCap.fire ?? 0;
            const resTotal = summary?.totalByCap.rescue ?? 0;

            return (
              <g key={zid}>
                {/* Confirmed vs unconfirmed pin indicator */}
                {isPinned && pinConfirmed && (
                  <g>
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={44}
                      fill="none"
                      stroke="#C6F26A"
                      strokeWidth="1.75"
                      strokeOpacity="0.85"
                    />
                    <circle cx={pos.x + 26} cy={pos.y - 26} r={5} fill="#C6F26A" />
                  </g>
                )}
                {isPinned && !pinConfirmed && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={44}
                    fill="none"
                    stroke="#E99A0C"
                    strokeWidth="1.75"
                    strokeDasharray="5 4"
                  />
                )}

                {/* Honest isolated zone outer ring */}
                {isIsolated && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={39}
                    fill="none"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1.2"
                    strokeDasharray="3 4"
                  />
                )}

                {/* Zone dark disc */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={30}
                  fill="#071A14"
                  stroke={isPinned ? '#6FE3D2' : 'rgba(255,255,255,0.22)'}
                  strokeWidth={isPinned ? '1.8' : '1'}
                />

                {/* Three capability ring gauge arcs (ambulance, fire, rescue) */}
                <path
                  d={arcPath(pos.x, pos.y, 33, 6, 114)}
                  fill="none"
                  stroke={ambAvail > 0 ? '#3DD68C' : ambTotal > 0 ? 'rgba(61,214,140,0.25)' : 'rgba(255,255,255,0.12)'}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  d={arcPath(pos.x, pos.y, 33, 126, 234)}
                  fill="none"
                  stroke={fireAvail > 0 ? '#E99A0C' : fireTotal > 0 ? 'rgba(233,154,12,0.25)' : 'rgba(255,255,255,0.12)'}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  d={arcPath(pos.x, pos.y, 33, 246, 354)}
                  fill="none"
                  stroke={resAvail > 0 ? '#6FE3D2' : resTotal > 0 ? 'rgba(111,227,210,0.25)' : 'rgba(255,255,255,0.12)'}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />

                {/* Large Martian Mono Zone Code */}
                <text
                  x={pos.x}
                  y={pos.y + 4}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                  fill="#FFFFFF"
                >
                  {zid}
                </text>

                {/* Live availability readout or isolated label */}
                <text
                  x={pos.x}
                  y={pos.y + 18}
                  textAnchor="middle"
                  fontSize="9"
                  fontFamily="var(--font-mono)"
                  fill="rgba(255,255,255,0.72)"
                >
                  {isIsolated
                    ? 'No links'
                    : hop !== undefined
                      ? `${hop} hop`
                      : `${ambAvail + fireAvail + resAvail}/${unitsHere.length} avail`}
                </text>

                {/* Docked unit markers (showing offline hatch or live status color) */}
                {unitsHere.length > 0 && unitsHere.length <= 4 && (
                  <g transform={`translate(${pos.x - ((unitsHere.length - 1) * 14) / 2}, ${pos.y + 46})`}>
                    {unitsHere.map((u, uIdx) => {
                      const fill =
                        u.status === 'unavailable'
                          ? 'url(#stage-offline-hatch)'
                          : u.status === 'assigned'
                            ? '#1C93BD'
                            : u.status === 'held'
                              ? '#E99A0C'
                              : '#19B26B';
                      return (
                        <g key={u.id} transform={`translate(${uIdx * 14}, 0)`}>
                          <rect
                            x={-5}
                            y={-5}
                            width={10}
                            height={10}
                            rx={2}
                            fill={fill}
                            stroke={u.status === 'unavailable' ? 'rgba(255,255,255,0.4)' : '#071A14'}
                            strokeWidth="1"
                          />
                          <title>{`${u.id} (${u.capability}): ${u.status}`}</title>
                        </g>
                      );
                    })}
                  </g>
                )}

                {unitsHere.length > 4 && (
                  <text
                    x={pos.x}
                    y={pos.y + 52}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    fill="rgba(255,255,255,0.78)"
                  >
                    {unitsHere.length} units docked
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Empty case guidance overlay rendered cleanly on top of Stage bottom if no case is selected */}
      {emptyOverlay && <div style={{ position: 'relative', zIndex: 2 }}>{emptyOverlay}</div>}

      {/* Mandatory safety attribution caption */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          paddingTop: 8,
          borderTop: '1px solid rgba(255, 255, 255, 0.12)',
          fontSize: '0.8125rem',
          color: 'var(--on-dark-muted)',
        }}
      >
        <span>Synthetic network schematic (not real geography)</span>
        <span className="mono" style={{ fontSize: '0.75rem', display: 'inline-flex', gap: 14 }}>
          <span>{allZoneIds.length} zones</span>
          <span>{SYNTHETIC_EDGES.length} synthetic links</span>
          <span>ISO isolated</span>
        </span>
      </div>

      {/* Screen-reader accessible text alternative for schematic zones, links & fleet */}
      <div className="sr-only">
        <h3>Synthetic Zone Network Summary</h3>
        <ul>
          {allZoneIds.map((zid) => {
            const zUnits = units.filter((u) => u.homeZone === zid);
            return (
              <li key={zid}>
                Zone {zid}: {zUnits.length} unit(s) (
                {zUnits.map((u) => `${u.id} ${u.capability} ${u.status}`).join(', ') || 'none'}).
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
