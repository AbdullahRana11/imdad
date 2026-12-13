import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../components/icons/Logo';
import {
  AlertIcon,
  ClockIcon,
  CodeFileIcon,
  CommandIcon,
  DownloadIcon,
  HelpIcon,
  JournalIcon,
  PauseIcon,
  PlayIcon,
  RewindIcon,
  SettingsIcon,
  ShieldIcon,
} from '../components/icons/Icons';
import {
  Button,
  CommandPalette,
  ConnectionIndicator,
  CopyButton,
  Drawer,
  Tooltip,
  type PaletteCommand,
} from '../components/ui';
import { formatShortHash, formatSimClock } from '../lib/format';
import { useSettings } from '../lib/settingsStore';
import { useSim } from '../lib/simStore';
import { ResetModal } from './ResetModal';
import { ShortcutsModal } from './ShortcutsModal';
import { DewAmbience } from '../components/ui/DewAmbience';
import { HeaderAmbience } from '../components/ui/HeaderAmbience';
import './shell.css';

interface ShellProps {
  pageTitle: string;
  showControlBar: boolean;
  showBreadcrumbs: boolean;
  children: ReactNode;
}

export function Shell({ pageTitle, showControlBar, showBreadcrumbs, children }: ShellProps) {
  const { settings, strings } = useSettings();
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
  const location = useLocation();

  const [resetOpen, setResetOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobileStatusOpen, setMobileStatusOpen] = useState(false);
  const gPrefixRef = useRef(false);
  const gTimerRef = useRef<number>(0);

  // Global keyboard shortcuts (Cmd/Ctrl+K, ? and g+o/p/a)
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
      { id: 'nav-pol', section: 'Navigate', label: 'Go to Policy Editor', shortcut: 'G P', run: () => navigate('/policy') },
      { id: 'nav-aud', section: 'Navigate', label: 'Go to Audit Trace', shortcut: 'G A', run: () => navigate('/audit') },
      { id: 'nav-set', section: 'Navigate', label: 'Go to Settings', run: () => navigate('/settings') },
      { id: 'nav-hlp', section: 'Navigate', label: 'Go to Help & Glossary', run: () => navigate('/help') },
      { id: 'nav-sty', section: 'Navigate', label: 'Go to Styleguide', run: () => navigate('/styleguide') },
      { id: 'sc-compound', section: 'Scenario', label: 'Load Compound Scenario', run: () => void loadScenario('compound') },
      { id: 'sc-threshold', section: 'Scenario', label: 'Load Threshold Scenario', run: () => void loadScenario('threshold') },
      { id: 'sc-contention', section: 'Scenario', label: 'Load Contention Scenario', run: () => void loadScenario('contention') },
      { id: 'clk-1', section: 'Clock', label: 'Advance Clock +1 s', run: () => void tickClock(1) },
      { id: 'clk-60', section: 'Clock', label: 'Advance Clock +60 s', run: () => void tickClock(60) },
      { id: 'clk-120', section: 'Clock', label: 'Advance Clock +120 s', run: () => void tickClock(120) },
      { id: 'open-keys', section: 'Help', label: 'Show Keyboard Shortcuts', shortcut: '?', run: () => setShortcutsOpen(true) },
    ],
    [navigate, loadScenario, tickClock],
  );

  const runId = world?.runId ?? '-';
  const simNow = world?.now ?? 0;
  const fullHash = world?.activePolicy.hash ?? '';
  const seq = world?.seq ?? 0;
  const formattedClock = formatSimClock(simNow, settings.timeFormat);

  return (
    <div className="app-shell">
      <DewAmbience />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="topbar">
        <HeaderAmbience />
        <div className="topbar-inner">
          <div className="topbar-left">
            <Link to="/operations" className="brand-link">
              <Logo variant="onDark" size={28} />
              <span className="brand-wordmark">{strings.appName}</span>
            </Link>

            <nav className="nav-links" aria-label="Simulation navigation">
              <NavLink
                to="/operations"
                className={({ isActive }) =>
                  `nav-pill ${isActive || location.pathname === '/' ? 'is-active' : ''}`
                }
              >
                <ShieldIcon size={16} />
                <span>{strings.navOperations}</span>
              </NavLink>
              <NavLink
                to="/policy"
                className={({ isActive }) => `nav-pill ${isActive ? 'is-active' : ''}`}
              >
                <CodeFileIcon size={16} />
                <span>{strings.navPolicy}</span>
              </NavLink>
              <NavLink
                to="/audit"
                className={({ isActive }) => `nav-pill ${isActive ? 'is-active' : ''}`}
              >
                <JournalIcon size={16} />
                <span className="nav-secondary-label">{strings.navAudit}</span>
              </NavLink>
              <NavLink
                to="/settings"
                className={({ isActive }) => `nav-pill ${isActive ? 'is-active' : ''}`}
                aria-label={strings.navSettings}
              >
                <SettingsIcon size={16} />
                <span className="nav-secondary-label">{strings.navSettings}</span>
              </NavLink>
              <NavLink
                to="/help"
                className={({ isActive }) => `nav-pill ${isActive ? 'is-active' : ''}`}
                aria-label={strings.navHelp}
              >
                <HelpIcon size={16} />
                <span className="nav-secondary-label">{strings.navHelp}</span>
              </NavLink>
            </nav>
          </div>

          <div className="topbar-right">
            <span className="sim-only-badge" title="Offline educational IDRL simulation only">
              <AlertIcon size={14} />
              <span>{strings.simOnlyBadge}</span>
            </span>

            <div className="topbar-chips-desktop">
              <span className="hdr-chip mono" title="Active simulation run identifier">
                run: {runId}
              </span>

              <Tooltip text={`Raw simulated time: ${simNow} seconds`}>
                <span className="hdr-chip mono" tabIndex={0}>
                  <ClockIcon size={14} />
                  <span>t: {formattedClock}</span>
                </span>
              </Tooltip>

              <Tooltip text="Active policy SHA-256 hash: identifies the exact compiled IDRL rules currently evaluating cases.">
                <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                  <CopyButton
                    value={fullHash || 'pending'}
                    label="policy hash"
                    displayText={`pol: ${formatShortHash(fullHash, 12)}`}
                  />
                </span>
              </Tooltip>

              <span className="hdr-chip mono" title="Committed coordinator sequence number">
                seq: {seq}
              </span>

              <ConnectionIndicator
                connected={connected}
                lastUpdatedAt={lastUpdatedAt}
                connectedLabel={strings.connected}
                reconnectingLabel={strings.reconnecting}
              />

              <button
                type="button"
                className="hdr-chip"
                aria-label="Open Command Palette (Ctrl+K)"
                title="Command Palette (Ctrl+K)"
                onClick={() => setPaletteOpen(true)}
                style={{ cursor: 'pointer' }}
              >
                <CommandIcon size={14} />
                <span className="mono">K</span>
              </button>
            </div>

            <button
              type="button"
              className="hdr-chip topbar-mobile-status-btn"
              onClick={() => setMobileStatusOpen(true)}
              style={{ cursor: 'pointer' }}
            >
              <ClockIcon size={14} />
              <span className="mono">{formattedClock}</span>
            </button>
          </div>
        </div>
      </header>

      {!connected && (
        <div className="stale-strip" role="status" aria-live="polite">
          <AlertIcon size={16} />
          <span>{strings.reconnecting}. Live updates paused; displayed snapshot may be stale.</span>
          <Button variant="secondary" size="sm" onClick={() => void refreshNow()}>
            Retry Connection
          </Button>
        </div>
      )}

      {showControlBar && (
        <div className="controlbar" role="region" aria-label="Simulation controls">
          <div className="controlbar-inner">
            <div className="ctrl-zone" role="group" aria-label="Scenario fixtures">
              <span className="ctrl-label">{strings.fixturesLabel}</span>
              <div className="seg-control">
                {(
                  [
                    ['compound', strings.loadCompound],
                    ['threshold', strings.loadThreshold],
                    ['contention', strings.loadContention],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className="seg-btn"
                    disabled={!connected || busyAction !== null}
                    aria-pressed={activeScenario === key}
                    onClick={() => void loadScenario(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ctrl-zone" role="group" aria-label={strings.clockLabel}>
              <span className="ctrl-label">{strings.clockLabel}</span>
              <span
                className="clock-readout"
                title={`Raw simulated clock: ${simNow} seconds`}
                aria-label={`Simulated time ${formattedClock}`}
              >
                {formattedClock}
              </span>
              {[1, 60, 120].map((sec) => (
                <Button
                  key={sec}
                  variant="secondary"
                  size="sm"
                  disabled={!connected || busyAction !== null}
                  loading={busyAction === `tick:${sec}`}
                  onClick={() => void tickClock(sec)}
                >
                  +{sec} s
                </Button>
              ))}
              <Button
                variant={playing ? 'primary' : 'secondary'}
                size="sm"
                disabled={!connected}
                aria-pressed={playing}
                icon={playing ? <PauseIcon size={15} /> : <PlayIcon size={15} />}
                onClick={togglePlay}
              >
                {playing ? strings.pause : strings.play}
              </Button>
            </div>

            <div className="ctrl-zone" role="group" aria-label="Session actions">
              <a
                className="btn btn-secondary btn-sm"
                href="/sim/v1/journal"
                download="imdad-sim-journal.jsonl"
              >
                <DownloadIcon size={15} />
                <span>{strings.exportJournal}</span>
              </a>
              <Button
                variant="danger"
                size="sm"
                disabled={!connected}
                icon={<RewindIcon size={15} />}
                onClick={() => setResetOpen(true)}
              >
                {strings.reset}
              </Button>
            </div>
          </div>
        </div>
      )}

      <main id="main-content" className="app-main" tabIndex={-1}>
        {showBreadcrumbs && (
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/operations">{strings.navOperations}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" style={{ color: 'var(--ink)', fontWeight: 700 }}>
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
            <Link to="/styleguide">Styleguide</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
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

      <Drawer
        open={mobileStatusOpen}
        title="Simulation Status"
        onClose={() => setMobileStatusOpen(false)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Run ID</span>
            <strong className="mono">{runId}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Simulated Clock</span>
            <strong className="mono">
              {formattedClock} ({simNow} s)
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Sequence</span>
            <strong className="mono">{seq}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Policy Hash</span>
            <CopyButton
              value={fullHash || 'pending'}
              label="policy hash"
              displayText={formatShortHash(fullHash, 12)}
            />
          </div>
          <ConnectionIndicator
            connected={connected}
            lastUpdatedAt={lastUpdatedAt}
            connectedLabel={strings.connected}
            reconnectingLabel={strings.reconnecting}
          />
          <Button
            variant="secondary"
            icon={<CommandIcon size={15} />}
            onClick={() => {
              setMobileStatusOpen(false);
              setPaletteOpen(true);
            }}
          >
            Open Command Palette
          </Button>
        </div>
      </Drawer>
    </div>
  );
}
