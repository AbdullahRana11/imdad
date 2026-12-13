import { AmbulanceIcon, FireTruckIcon, RescueRingIcon } from '../../components/icons/Icons';
import { aggregateZonesFromFleet } from '../../lib/format';
import type { UnitSnapshot } from '../../lib/schemas';

export function ZoneStrip({ units }: { units: readonly UnitSnapshot[] }) {
  const zones = aggregateZonesFromFleet(units);
  if (zones.length === 0) return null;

  return (
    <section aria-label="Available units by synthetic zone" className="zone-strip">
      {zones.map((z) => (
        <div key={z.zoneId} className="zone-tile">
          <div>
            <div className="zone-tile-id">{z.zoneId}</div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)' }}>
              {z.totalUnits} total{z.offlineCount > 0 ? ` (${z.offlineCount} offline)` : ''}
            </div>
          </div>
          <div className="zone-cap-counts">
            <span className="zone-cap-pill" title={`${z.availableByCap.ambulance} available ambulance units`}>
              <AmbulanceIcon size={15} style={{ color: 'var(--brand)' }} />
              <span>{z.availableByCap.ambulance}</span>
            </span>
            <span className="zone-cap-pill" title={`${z.availableByCap.fire} available fire units`}>
              <FireTruckIcon size={15} style={{ color: 'var(--urgency-high)' }} />
              <span>{z.availableByCap.fire}</span>
            </span>
            <span className="zone-cap-pill" title={`${z.availableByCap.rescue} available rescue units`}>
              <RescueRingIcon size={15} style={{ color: 'var(--urgency-info)' }} />
              <span>{z.availableByCap.rescue}</span>
            </span>
          </div>
        </div>
      ))}
    </section>
  );
}
