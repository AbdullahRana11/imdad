import { lazy, Suspense, useState } from 'react';
import { Button, ErrorState, Skeleton } from '../../components/ui';
import type { LonLat } from '../../lib/geo';
import { useSim } from '../../lib/simStore';
import { CaseStory } from './CaseStory';
import { UnitsDrawer } from './UnitsDrawer';
import './operations.css';

const RealMap = lazy(() =>
  import('../map/RealMap').then((m) => ({ default: m.RealMap })),
);

function MapSkeleton() {
  return (
    <section className="map-pane" aria-label="Loading map">
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Skeleton width={220} height={36} />
        <Skeleton width="100%" height={420} />
      </div>
    </section>
  );
}

export default function OperationsPage() {
  const {
    world,
    selectedCaseId,
    setSelectedCaseId,
    loadingInitial,
    lastError,
    connected,
    busyAction,
    refreshNow,
    loadScenario,
    confirmPin,
    approveBinding,
    retryCase,
    closeCase,
  } = useSim();

  const [unitsOpen, setUnitsOpen] = useState(false);
  const [mobileMapOpen, setMobileMapOpen] = useState(true);

  if (loadingInitial && !world) {
    return (
      <div className="ops-layout">
        <MapSkeleton />
        <div className="ops-story-col" style={{ padding: 20, gap: 14 }}>
          <Skeleton height={48} width="70%" />
          <Skeleton height={80} />
          <Skeleton height={220} />
        </div>
      </div>
    );
  }

  if (!world) {
    return (
      <div style={{ padding: 24 }}>
        <ErrorState
          title="Unable to reach the simulation server"
          message="Make sure the Java simulation server is running on port 8314."
          details={lastError ?? undefined}
          onRetry={() => void refreshNow()}
        />
      </div>
    );
  }

  const selectedCase = world.cases.find((c) => c.caseId === selectedCaseId) ?? null;
  const canConfirmLocation = Boolean(
    selectedCase &&
      selectedCase.phase !== 'closed' &&
      (selectedCase.phase === 'needs_pin' ||
        (selectedCase.decision?.action === 'suggest_dispatch' &&
          selectedCase.decision.resources.length > 0 &&
          !selectedCase.pin?.confirmed)),
  );

  const handleConfirmLocation = async (zoneId: string, lonLat?: LonLat) => {
    if (!selectedCase) return;
    await confirmPin(selectedCase.caseId, zoneId, lonLat);
  };

  return (
    <>
      <div className="ops-mobile-map-bar">
        <span style={{ fontWeight: 600, fontSize: '0.9375rem' }}>Rawalpindi &amp; Islamabad map</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="secondary" size="sm" onClick={() => setMobileMapOpen((o) => !o)}>
            {mobileMapOpen ? 'Hide map' : 'Show map'}
          </Button>
          {!mobileMapOpen && (
            <Button variant="secondary" size="sm" onClick={() => setUnitsOpen(true)}>
              Units ({world.units.length})
            </Button>
          )}
        </div>
      </div>

      <div className={`ops-layout ${mobileMapOpen ? '' : 'ops-map-collapsed'}`.trim()}>
        {/* Left (~58%): Real Rawalpindi & Islamabad Map (lazy-loaded) */}
        <Suspense fallback={<MapSkeleton />}>
          <RealMap
            units={world.units}
            bindings={world.bindings}
            selectedCase={selectedCase}
            canConfirmLocation={canConfirmLocation}
            busyPin={Boolean(selectedCase && busyAction === `pin:${selectedCase.caseId}`)}
            onConfirmLocation={handleConfirmLocation}
            onOpenUnits={() => setUnitsOpen(true)}
          />
        </Suspense>

        {/* Right (~42%): Single Vertical Case Story */}
        <CaseStory
          cases={world.cases}
          selectedCase={selectedCase}
          onSelectCase={setSelectedCaseId}
          units={world.units}
          bindings={world.bindings}
          traces={world.traces}
          simNow={world.now}
          connected={connected}
          busyAction={busyAction}
          onLoadScenario={loadScenario}
          onConfirmPin={(cid, zid) => confirmPin(cid, zid)}
          onApproveBinding={approveBinding}
          onRetryCase={retryCase}
          onCloseCase={closeCase}
          onOpenUnits={() => setUnitsOpen(true)}
          onStartTour={() => window.dispatchEvent(new CustomEvent('imdad:start-tour'))}
        />
      </div>

      <UnitsDrawer
        open={unitsOpen}
        onClose={() => setUnitsOpen(false)}
        units={world.units}
        bindings={world.bindings}
        connected={connected}
      />
    </>
  );
}
