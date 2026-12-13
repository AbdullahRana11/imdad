import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AlifDewLogo } from '../components/icons/AlifDewLogo';
import { ChevronIcon, ClockIcon } from '../components/icons/Icons';
import {
  Button,
  ConnectionReadout,
  CopyButton,
  Drawer,
  Popover,
  Tooltip,
} from '../components/ui';
import { formatShortHash, formatSimClock } from '../lib/format';
import { useSettings } from '../lib/settingsStore';

export function CommandBar({
  runId,
  simNow,
  policyHash,
  seq,
  connected,
  lastUpdatedAt,
  onOpenPalette,
  onOpenTour,
  ambientSlot,
}: {
  runId: string;
  simNow: number;
  policyHash: string;
  seq: number;
  connected: boolean;
  lastUpdatedAt: number | null;
  onOpenPalette: () => void;
  onOpenTour: () => void;
  ambientSlot?: ReactNode;
}) {
  const { settings, strings, updateSettings } = useSettings();
  const location = useLocation();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const formattedClock = formatSimClock(simNow, settings.timeFormat);
  const isEngineer = settings.viewMode === 'engineer';

  return (
    <header className="cmd-bar">
      {ambientSlot}
      <div className="cmd-bar-inner">
        <div className="cmd-bar-left">
          <Link to="/operations" className="brand-link" aria-label="Imdad Operations Home">
            <AlifDewLogo variant="onDark" size={26} />
          </Link>

          <nav className="cmd-nav" aria-label="Primary sections">
            <NavLink
              to="/operations"
              className={({ isActive }) =>
                `cmd-tab ${isActive || location.pathname === '/' || location.pathname === '/fleet' ? 'is-active' : ''}`
              }
            >
              {strings.navOperations}
            </NavLink>
            <NavLink
              to="/policy"
              className={({ isActive }) => `cmd-tab ${isActive ? 'is-active' : ''}`}
            >
              {strings.navPolicy}
            </NavLink>
            <NavLink
              to="/audit"
              className={({ isActive }) => `cmd-tab ${isActive ? 'is-active' : ''}`}
            >
              {strings.navAudit}
            </NavLink>

            <Popover
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  className="cmd-more-btn"
                  aria-expanded={open}
                  aria-haspopup="menu"
                  onClick={toggle}
                >
                  <span>{strings.navHelp}</span>
                  <ChevronIcon size={13} direction={open ? 'up' : 'down'} />
                </button>
              )}
            >
              {(close) => (
                <div role="menu">
                  <button
                    type="button"
                    className="popover-link"
                    role="menuitem"
                    style={{ width: '100%', border: 0, background: 'transparent', cursor: 'pointer', fontFamily: 'inherit' }}
                    onClick={() => {
                      close();
                      onOpenTour();
                    }}
                  >
                    <span>{strings.tourTrigger}</span>
                  </button>
                  <Link to="/help" className="popover-link" role="menuitem" onClick={close}>
                    <span>{strings.navHelp}</span>
                  </Link>
                  <Link to="/settings" className="popover-link" role="menuitem" onClick={close}>
                    <span>{strings.navSettings}</span>
                  </Link>
                  <Link to="/styleguide" className="popover-link" role="menuitem" onClick={close}>
                    <span>Styleguide</span>
                  </Link>
                </div>
              )}
            </Popover>
          </nav>
        </div>

        <div className="cmd-bar-right">
          {/* Plain / Engineer mode switch */}
          <div className="mode-switch" role="group" aria-label="Detail view mode">
            <button
              type="button"
              className="mode-switch-btn"
              aria-pressed={!isEngineer}
              onClick={() => updateSettings({ viewMode: 'plain' })}
            >
              {strings.viewPlain}
            </button>
            <button
              type="button"
              className="mode-switch-btn"
              aria-pressed={isEngineer}
              onClick={() => updateSettings({ viewMode: 'engineer' })}
            >
              {strings.viewEngineer}
            </button>
          </div>

          {/* Compact telemetry readout */}
          <div className="readout-cluster" aria-label="Simulation summary readout">
            <span>
              <span className="readout-key">Run</span>
              <strong className="mono">{runId}</strong>
            </span>
            <span className="readout-sep" aria-hidden="true" />
            <Tooltip text={`Simulated time: ${simNow} seconds`}>
              <span tabIndex={0}>
                <span className="readout-key">Time</span>
                <strong className="mono">{formattedClock}</strong>
              </span>
            </Tooltip>
            <span className="readout-sep" aria-hidden="true" />
            <Tooltip text="A fingerprint of the exact rules in use. It changes whenever the rules change.">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span className="readout-key">{isEngineer ? 'Policy' : 'Version'}</span>
                <CopyButton
                  value={policyHash || '-'}
                  label="rulebook version"
                  displayText={formatShortHash(policyHash, 8)}
                />
              </span>
            </Tooltip>
            {isEngineer && (
              <>
                <span className="readout-sep" aria-hidden="true" />
                <span>
                  <span className="readout-key">Seq</span>
                  <strong className="mono">{seq}</strong>
                </span>
              </>
            )}
            <span className="readout-sep" aria-hidden="true" />
            <ConnectionReadout
              connected={connected}
              lastUpdatedAt={lastUpdatedAt}
              connectedLabel={strings.connected}
              reconnectingLabel={strings.reconnecting}
            />
          </div>

          {/* Persistent marigold "Simulation only" mark visible at every breakpoint */}
          <span className="sim-mark" title="Offline educational simulation">
            {strings.simOnlyBadge}
          </span>

          <button
            type="button"
            className="cmd-palette-btn"
            aria-label="Open command search (Ctrl+K)"
            onClick={onOpenPalette}
          >
            Ctrl+K
          </button>

          <button
            type="button"
            className="cmd-more-btn cmd-mobile-status"
            aria-label="Open simulation readout"
            onClick={() => setMobileDrawerOpen(true)}
          >
            <ClockIcon size={14} />
            <span className="mono">{formattedClock}</span>
          </button>
        </div>
      </div>

      <Drawer
        open={mobileDrawerOpen}
        title="Simulation details"
        onClose={() => setMobileDrawerOpen(false)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">Run name</span>
            <strong className="mono">{runId}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">Simulated time</span>
            <strong className="mono">
              {formattedClock} ({simNow} s)
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">Rulebook version</span>
            <CopyButton
              value={policyHash || '-'}
              label="rulebook version"
              displayText={formatShortHash(policyHash, 10)}
              onDark={false}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">Event number</span>
            <strong className="mono">{seq}</strong>
          </div>
          <ConnectionReadout
            connected={connected}
            lastUpdatedAt={lastUpdatedAt}
            connectedLabel={strings.connected}
            reconnectingLabel={strings.reconnecting}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 6, borderTop: '1px solid var(--hairline)' }}>
            <Button
              variant="secondary"
              onClick={() => {
                setMobileDrawerOpen(false);
                onOpenTour();
              }}
            >
              {strings.tourTrigger}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setMobileDrawerOpen(false);
                onOpenPalette();
              }}
            >
              Search commands
            </Button>
          </div>
        </div>
      </Drawer>
    </header>
  );
}
