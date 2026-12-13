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
  ambientSlot,
}: {
  runId: string;
  simNow: number;
  policyHash: string;
  seq: number;
  connected: boolean;
  lastUpdatedAt: number | null;
  onOpenPalette: () => void;
  ambientSlot?: ReactNode;
}) {
  const { settings, strings } = useSettings();
  const location = useLocation();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const formattedClock = formatSimClock(simNow, settings.timeFormat);

  return (
    <header className="cmd-bar">
      {ambientSlot}
      <div className="cmd-bar-inner">
        <div className="cmd-bar-left">
          <Link to="/operations" className="brand-link" aria-label="Imdad Operations Home">
            <AlifDewLogo variant="onDark" size={26} />
          </Link>

          <nav className="cmd-nav" aria-label="Primary simulation sections">
            <NavLink
              to="/operations"
              className={({ isActive }) =>
                `cmd-tab ${isActive || location.pathname === '/' ? 'is-active' : ''}`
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
                  <span>{strings.navSystem}</span>
                  <ChevronIcon size={13} direction={open ? 'up' : 'down'} />
                </button>
              )}
            >
              {(close) => (
                <div role="menu">
                  <Link to="/settings" className="popover-link" role="menuitem" onClick={close}>
                    <span>{strings.navSettings}</span>
                  </Link>
                  <Link to="/help" className="popover-link" role="menuitem" onClick={close}>
                    <span>{strings.navHelp}</span>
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
          {/* Persistent Brass SIMULATION ONLY prototype stamp, visible at every breakpoint */}
          <span className="brass-stamp" title="Offline educational simulation instrument">
            {strings.simOnlyBadge}
          </span>

          {/* Unified single-cluster mono readout */}
          <div className="readout-cluster" aria-label="Simulation telemetry readout">
            <span>
              <span className="readout-key">RUN</span>
              <strong>{runId}</strong>
            </span>
            <span className="readout-sep" aria-hidden="true" />
            <Tooltip text={`Raw simulated time: ${simNow} seconds`}>
              <span tabIndex={0}>
                <span className="readout-key">T</span>
                <strong>{formattedClock}</strong>
              </span>
            </Tooltip>
            <span className="readout-sep" aria-hidden="true" />
            <Tooltip text="Active policy SHA-256 hash identifying compiled IDRL rules.">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span className="readout-key">POL</span>
                <CopyButton
                  value={policyHash || '-'}
                  label="policy hash"
                  displayText={formatShortHash(policyHash, 12)}
                />
              </span>
            </Tooltip>
            <span className="readout-sep" aria-hidden="true" />
            <span>
              <span className="readout-key">SEQ</span>
              <strong>{seq}</strong>
            </span>
            <span className="readout-sep" aria-hidden="true" />
            <ConnectionReadout
              connected={connected}
              lastUpdatedAt={lastUpdatedAt}
              connectedLabel={strings.connected}
              reconnectingLabel={strings.reconnecting}
            />
          </div>

          <button
            type="button"
            className="cmd-palette-btn"
            aria-label="Open Command Palette (Ctrl+K)"
            onClick={onOpenPalette}
          >
            Ctrl+K
          </button>

          <button
            type="button"
            className="cmd-more-btn cmd-mobile-status"
            onClick={() => setMobileDrawerOpen(true)}
          >
            <ClockIcon size={14} />
            <span className="mono">{formattedClock}</span>
          </button>
        </div>
      </div>

      <Drawer
        open={mobileDrawerOpen}
        title="Simulation Telemetry"
        onClose={() => setMobileDrawerOpen(false)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="eyebrow">Run ID</span>
            <strong className="mono">{runId}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="eyebrow">Clock</span>
            <strong className="mono">
              {formattedClock} ({simNow} s)
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="eyebrow">Sequence</span>
            <strong className="mono">{seq}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">Policy Hash</span>
            <CopyButton
              value={policyHash || '-'}
              label="policy hash"
              displayText={formatShortHash(policyHash, 12)}
              onDark={false}
            />
          </div>
          <ConnectionReadout
            connected={connected}
            lastUpdatedAt={lastUpdatedAt}
            connectedLabel={strings.connected}
            reconnectingLabel={strings.reconnecting}
          />
          <Button
            variant="secondary"
            onClick={() => {
              setMobileDrawerOpen(false);
              onOpenPalette();
            }}
          >
            Open Command Palette
          </Button>
        </div>
      </Drawer>
    </header>
  );
}
