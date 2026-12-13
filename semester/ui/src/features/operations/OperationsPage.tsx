import { useState } from 'react';
import { ErrorState, Skeleton, Tabs } from '../../components/ui';
import { useSim } from '../../lib/simStore';
import { AuditLedger } from './AuditLedger';
import { CaseDetail } from './CaseDetail';
import { CaseQueue } from './CaseQueue';
import { FleetBoard } from './FleetBoard';
import './operations.css';

type MobilePane = 'cases' | 'detail' | 'fleet';

export default function OperationsPage() {
  const {
    world,
    selectedCaseId,
    setSelectedCaseId,
    loadingInitial,
    lastError,
    connected,
    refreshNow,
    loadScenario,
  } = useSim();
  const [mobilePane, setMobilePane] = useState<MobilePane>('detail');

  if (loadingInitial && !world) {
    return (
      <div className="ops-layout">
        <div className="ops-rail-left rail-surface" style={{ padding: 16, gap: 10 }}>
          <Skeleton height={28} width="65%" />
          <Skeleton height={72} />
          <Skeleton height={72} />
        </div>
        <div className="ops-center">
          <Skeleton height={54} width="45%" />
          <Skeleton height={360} />
        </div>
        <div className="ops-rail-right rail-surface" style={{ padding: 16, gap: 10 }}>
          <Skeleton height={220} />
        </div>
      </div>
    );
  }

  if (!world) {
    return (
      <div style={{ padding: 24 }}>
        <ErrorState
          title="Unable to connect to simulation server"
          message="Confirm the Java IDRL simulation server is running on loopback port 8314."
          details={lastError ?? undefined}
          onRetry={() => void refreshNow()}
        />
      </div>
    );
  }

  const selectedCase = world.cases.find((c) => c.caseId === selectedCaseId) ?? null;

  return (
    <>
      <div className="ops-mobile-tabs">
        <Tabs<MobilePane>
          ariaLabel="Operations section switcher"
          value={mobilePane}
          options={[
            { value: 'cases', label: 'Queue', count: world.cases.length },
            { value: 'detail', label: selectedCase ? `Case ${selectedCase.caseId}` : 'Case' },
            { value: 'fleet', label: 'Fleet & Ledger', count: world.units.length },
          ]}
          onChange={setMobilePane}
        />
      </div>

      <div className="ops-layout">
        <div className={mobilePane !== 'cases' ? 'ops-mobile-hidden' : undefined} style={{ display: 'contents' }}>
          <CaseQueue
            cases={world.cases}
            alerts={world.alerts}
            traces={world.traces}
            pendingOrder={world.pendingOrder}
            selectedCaseId={selectedCaseId}
            connected={connected}
            onSelectCase={(cid) => {
              setSelectedCaseId(cid);
              setMobilePane('detail');
            }}
            onLoadScenario={loadScenario}
          />
        </div>

        <div className={mobilePane !== 'detail' ? 'ops-mobile-hidden' : undefined} style={{ display: 'contents' }}>
          <CaseDetail
            selectedCase={selectedCase}
            units={world.units}
            bindings={world.bindings}
            traces={world.traces}
            simNow={world.now}
            connected={connected}
            onLoadScenario={loadScenario}
          />
        </div>

        <aside
          aria-label="Simulated fleet and audit trace"
          className={`ops-rail-right rail-surface ${mobilePane !== 'fleet' ? 'ops-mobile-hidden' : ''}`.trim()}
        >
          <FleetBoard units={world.units} bindings={world.bindings} connected={connected} />
          <AuditLedger traces={world.traces} />
        </aside>
      </div>
    </>
  );
}
