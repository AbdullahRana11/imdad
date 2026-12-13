import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, CommandPalette, type PaletteCommand } from '../components/ui';
import { useSettings } from '../lib/settingsStore';
import { useSim } from '../lib/simStore';
import { ClockStrip } from './ClockStrip';
import { CommandBar } from './CommandBar';
import { ResetModal } from './ResetModal';
import { ShortcutsModal } from './ShortcutsModal';
import './shell.css';

const CommandBarLight = lazy(() =>
  import('../scenes/CommandBarLight').then((m) => ({ default: m.CommandBarLight })),
);
const HelpDewBackdrop = lazy(() =>
  import('../scenes/HelpDewBackdrop').then((m) => ({ default: m.HelpDewBackdrop })),
);
const GuidedTour = lazy(() =>
  import('../features/tour/GuidedTour').then((m) => ({ default: m.GuidedTour })),
);

interface ShellProps {
  pageTitle: string;
  showControlBar: boolean;
  showBreadcrumbs: boolean;
  fullBleed?: boolean;
  children: ReactNode;
}

export function Shell({
  pageTitle,
  showControlBar,
  showBreadcrumbs,
  fullBleed = false,
  children,
}: ShellProps) {
  const { settings, strings, updateSettings } = useSettings();
  const {
    world,
    connected,
    lastUpdatedAt,
    playing,
    busyAction,
    activeScenario,
    togglePlay,
    refreshNow,
    loadScenario,
    tickClock,
    resetSimulation,
  } = useSim();

  const navigate = useNavigate();
  const [resetOpen, setResetOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const gPrefixRef = useRef(false);
  const gTimerRef = useRef<number>(0);

  // Listen for tour triggers dispatched by HelpPage or EmptyState
  useEffect(() => {
    const onStartTour = () => {
      navigate('/operations');
      setTourOpen(true);
    };
    window.addEventListener('imdad:start-tour', onStartTour);
    return () => window.removeEventListener('imdad:start-tour', onStartTour);
  }, [navigate]);

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          Boolean(target.closest('.cm-editor')));
      if (inEditable) return;

      if (e.key === '?' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }

      if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        gPrefixRef.current = true;
        window.clearTimeout(gTimerRef.current);
        gTimerRef.current = window.setTimeout(() => {
          gPrefixRef.current = false;
        }, 1000);
        return;
      }

      if (gPrefixRef.current) {
        gPrefixRef.current = false;
        const next = e.key.toLowerCase();
        if (next === 'o') {
          e.preventDefault();
          navigate('/operations');
        } else if (next === 'p') {
          e.preventDefault();
          navigate('/policy');
        } else if (next === 'a') {
          e.preventDefault();
          navigate('/audit');
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const paletteCommands = useMemo<PaletteCommand[]>(
    () => [
      { id: 'nav-ops', section: 'Navigate', label: 'Go to Operations', shortcut: 'G O', run: () => navigate('/operations') },
      { id: 'nav-pol', section: 'Navigate', label: 'Go to Rulebook editor', shortcut: 'G P', run: () => navigate('/policy') },
      { id: 'nav-aud', section: 'Navigate', label: 'Go to Audit trace', shortcut: 'G A', run: () => navigate('/audit') },
      { id: 'nav-set', section: 'Navigate', label: 'Go to Settings', run: () => navigate('/settings') },
      { id: 'nav-hlp', section: 'Navigate', label: 'Go to Help & Glossary', run: () => navigate('/help') },
      { id: 'nav-sty', section: 'Navigate', label: 'Go to Styleguide', run: () => navigate('/styleguide') },
      {
        id: 'mode-toggle',
        section: 'View',
        label: `Switch to ${settings.viewMode === 'plain' ? 'Engineer' : 'Plain'} view`,
        run: () => updateSettings({ viewMode: settings.viewMode === 'plain' ? 'engineer' : 'plain' }),
      },
      {
        id: 'open-tour',
        section: 'Help',
        label: 'Take the 1-minute guided tour',
        run: () => {
          navigate('/operations');
          setTourOpen(true);
        },
      },
      { id: 'sc-compound', section: 'Scenario', label: strings.loadCompound, run: () => void loadScenario('compound') },
      { id: 'sc-threshold', section: 'Scenario', label: strings.loadThreshold, run: () => void loadScenario('threshold') },
      { id: 'sc-contention', section: 'Scenario', label: strings.loadContention, run: () => void loadScenario('contention') },
      { id: 'clk-1', section: 'Clock', label: 'Move simulated time forward +1 s', run: () => void tickClock(1) },
      { id: 'clk-60', section: 'Clock', label: 'Move simulated time forward +1 min', run: () => void tickClock(60) },
      { id: 'clk-120', section: 'Clock', label: 'Move simulated time forward +2 min', run: () => void tickClock(120) },
      { id: 'open-keys', section: 'Help', label: 'Show keyboard shortcuts', shortcut: '?', run: () => setShortcutsOpen(true) },
    ],
    [navigate, loadScenario, tickClock, settings.viewMode, strings, updateSettings],
  );

  const runId = world?.runId ?? '-';
  const simNow = world?.now ?? 0;
  const fullHash = world?.activePolicy.hash ?? '';
  const seq = world?.seq ?? 0;

  return (
    <div className="app-shell">
      <Suspense fallback={null}>
        <HelpDewBackdrop />
      </Suspense>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <CommandBar
        runId={runId}
        simNow={simNow}
        policyHash={fullHash}
        seq={seq}
        connected={connected}
        lastUpdatedAt={lastUpdatedAt}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenTour={() => {
          navigate('/operations');
          setTourOpen(true);
        }}
        ambientSlot={
          <Suspense fallback={null}>
            <CommandBarLight />
          </Suspense>
        }
      />

      {!connected && (
        <div className="stale-strip" role="status" aria-live="polite">
          <span>{strings.reconnecting}. Live updates paused.</span>
          <Button variant="secondary" size="sm" onClick={() => void refreshNow()}>
            Try again
          </Button>
        </div>
      )}

      {showControlBar && (
        <ClockStrip
          simNow={simNow}
          connected={connected}
          playing={playing}
          busyAction={busyAction}
          activeScenario={activeScenario}
          onLoadScenario={loadScenario}
          onTick={tickClock}
          onTogglePlay={togglePlay}
          onOpenReset={() => setResetOpen(true)}
        />
      )}

      <main
        id="main-content"
        className={`app-main ${!fullBleed ? 'app-main-padded' : ''}`.trim()}
        tabIndex={-1}
      >
        {showBreadcrumbs && (
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/operations">{strings.navOperations}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" style={{ color: 'var(--ink)', fontWeight: 600 }}>
              {pageTitle}
            </span>
          </nav>
        )}

        {children}
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>{strings.footerDisclaimer}</span>
          <div className="footer-links">
            <Link to="/help">{strings.navHelp}</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/styleguide">Styleguide</Link>
          </div>
        </div>
      </footer>

      <ResetModal
        open={resetOpen}
        currentRunId={runId}
        onClose={() => setResetOpen(false)}
        busy={busyAction === 'reset'}
        onConfirm={resetSimulation}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        commands={paletteCommands}
      />

      {tourOpen && (
        <Suspense fallback={null}>
          <GuidedTour
            open={tourOpen}
            onClose={() => {
              setTourOpen(false);
              updateSettings({ tourSeen: true });
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
