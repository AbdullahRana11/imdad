import { useEffect, useMemo, useState } from 'react';
import { Card, ErrorState, Skeleton, Tabs } from '../../components/ui';
import { sortCasesForQueue } from '../../lib/format';
import { useSim } from '../../lib/simStore';
import { AuditTimeline } from './AuditTimeline';
import { CaseDetail } from './CaseDetail';
import { CaseQueue } from './CaseQueue';
import { FleetBoard } from './FleetBoard';
import { ZoneStrip } from './ZoneStrip';
import './operations.css';

type MobilePane = 'cases' | 'detail' | 'fleet';

export default function OperationsPage() {
  const { world, loadingInitial, lastError, connected, refreshNow } = useSim();
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<MobilePane>('detail');

  const orderedCases = useMemo(() => {
    if (!world) return [];
    return sortCasesForQueue(world.cases, world.pendingOrder);
  }, [world]);

  useEffect(() => {
    if (!world) return;
    if (world.cases.length === 0) {
      setSelectedCaseId(null);
      return;
    }
    if (!selectedCaseId || !world.cases.some((c) => c.caseId === selectedCaseId)) {
      const first = orderedCases[0];
      setSelectedCaseId(first ? first.caseId : null);
    }
  }, [world, orderedCases, selectedCaseId]);

  if (loadingInitial && !world) {
    return (
      <div className="ops-wrapper">
        <Skeleton height={54} />
        <div className="ops-grid">
          <Card variant="panel" className="ops-col-left" style={{ padding: 16 }}>
            <Skeleton height={28} width="65%" />
            <Skeleton height={80} />
            <Skeleton height={80} />
          </Card>
          <Card variant="panel" className="ops-col-center" style={{ padding: 24 }}>
            <Skeleton height={44} width="45%" />
            <Skeleton height={180} />
          </Card>
          <Card variant="panel" className="ops-col-right" style={{ padding: 16 }}>
            <Skeleton height={200} />
          </Card>
        </div>
      </div>
    );
  }

  if (!world) {
    return (
      <ErrorState
        title="Unable to connect to simulation server"
        message="Confirm the Java IDRL simulation server is running on loopback port 8314."
        details={lastError ?? undefined}
        onRetry={() => void refreshNow()}
      />
    );
  }

  const selectedCase = world.cases.find((c) => c.caseId === selectedCaseId) ?? null;

  return (
    <div className="ops-wrapper">
      <ZoneStrip units={world.units} />

      <div className="ops-mobile-tabs">
        <Tabs<MobilePane>
          ariaLabel="Operations mobile section switcher"
          value={mobilePane}
          options={[
            { value: 'cases', label: `Cases (${world.cases.length})` },
            { value: 'detail', label: selectedCase ? `Case ${selectedCase.caseId}` : 'Case Detail' },
            { value: 'fleet', label: `Fleet (${world.units.length})` },
          ]}
          onChange={setMobilePane}
        />
      </div>

      <div className="ops-grid">
        <div className={mobilePane === 'cases' ? 'ops-col-left' : 'ops-col-left ops-mobile-hidden'} style={{ display: 'contents' }}>
          <CaseQueue
            cases={world.cases}
            alerts={world.alerts}
            pendingOrder={world.pendingOrder}
            selectedCaseId={selectedCaseId}
            onSelectCase={(cid) => {
              setSelectedCaseId(cid);
              setMobilePane('detail');
            }}
          />
        </div>

        <div className={mobilePane === 'detail' ? 'ops-col-center' : 'ops-col-center ops-mobile-hidden'} style={{ display: 'contents' }}>
          <CaseDetail
            selectedCase={selectedCase}
            units={world.units}
            bindings={world.bindings}
            simNow={world.now}
            connected={connected}
          />
        </div>

        <aside
          aria-label="Simulated fleet and live audit trace"
          className={`ops-col-right ${mobilePane !== 'fleet' ? 'ops-mobile-hidden' : ''}`}
        >
          <FleetBoard units={world.units} bindings={world.bindings} connected={connected} />
          <AuditTimeline traces={world.traces} />
        </aside>
      </div>
    </div>
  );
}
