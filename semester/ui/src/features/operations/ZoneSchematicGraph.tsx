import { SYNTHETIC_EDGES, SYNTHETIC_ZONES } from '../../lib/format';
import type { CaseSnapshot, UnitSnapshot } from '../../lib/schemas';

export function ZoneSchematicGraph({
  units,
  selectedCase,
  compact = false,
}: {
  units: readonly UnitSnapshot[];
  selectedCase?: CaseSnapshot | null;
  compact?: boolean;
}) {
  return (
    <div
      style={{
        borderRadius: 'var(--radius-card)',
        border: '1px solid var(--hairline)',
        background: 'var(--surface-subtle)',
        padding: compact ? 14 : 12,
      }}
    >
      <div
        style={{
          fontSize: '0.78rem',
          fontWeight: 700,
          color: 'var(--ink-muted)',
          marginBottom: 6,
          letterSpacing: '0.02em',
        }}
      >
        SYNTHETIC 6-ZONE NETWORK SCHEMATIC (NOT REAL GEOGRAPHY)
      </div>
      <svg
        viewBox="0 0 490 156"
        role="img"
        aria-label="Synthetic zone schematic for Rawalpindi and Islamabad simulation"
        style={{ width: '100%', height: 'auto', maxHeight: compact ? 220 : 185, display: 'block' }}
      >
        {SYNTHETIC_EDGES.map(([a, b]) => {
          const za = SYNTHETIC_ZONES[a]!;
          const zb = SYNTHETIC_ZONES[b]!;
          return (
            <line
              key={`${a}-${b}`}
              x1={za.x}
              y1={za.y}
              x2={zb.x}
              y2={zb.y}
              stroke="var(--hairline-strong)"
              strokeWidth="2"
            />
          );
        })}

        {Object.entries(SYNTHETIC_ZONES).map(([zid, pos]) => {
          const isCaseZone = selectedCase?.pin?.zoneId === zid;
          const isConfirmed = Boolean(isCaseZone && selectedCase?.pin?.confirmed);
          const unitsHere = units.filter((u) => u.homeZone === zid);
          const availHere = unitsHere.filter((u) => u.status === 'available').length;

          const fill = isCaseZone
            ? isConfirmed
              ? 'var(--urgency-standard-tint)'
              : 'var(--urgency-high-tint)'
            : 'var(--surface)';
          const stroke = isCaseZone
            ? isConfirmed
              ? 'var(--urgency-standard)'
              : 'var(--urgency-high)'
            : 'var(--green-700)';

          return (
            <g key={zid}>
              <rect
                x={pos.x - 27}
                y={pos.y - 15}
                width={54}
                height={30}
                rx={8}
                fill={fill}
                stroke={stroke}
                strokeWidth={isCaseZone ? 2.25 : 1.5}
              />
              <text
                x={pos.x}
                y={pos.y + 4}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="700"
                fontFamily="var(--font-mono)"
                fill="var(--ink)"
              >
                {zid}
              </text>
              {unitsHere.length > 0 && (
                <text
                  x={pos.x}
                  y={pos.y + 27}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-sans)"
                  fill="var(--ink-muted)"
                >
                  {unitsHere.length > 3
                    ? `${availHere}/${unitsHere.length} avail`
                    : unitsHere.map((u) => u.id).join(' ')}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
