import { useMemo } from 'react';
import { Button, SegmentedControl } from '../components/ui';
import type { ScenarioName } from '../lib/api';
import { formatSimClock } from '../lib/format';
import { buildTimeRulerTicks } from '../lib/pipeline';
import type { Trace } from '../lib/schemas';
import { useSettings } from '../lib/settingsStore';

export function TimeRulerBar({
  simNow,
  traces,
  connected,
  playing,
  busyAction,
  activeScenario,
  onLoadScenario,
  onTick,
  onTogglePlay,
  onOpenReset,
}: {
  simNow: number;
  traces: readonly Trace[];
  connected: boolean;
  playing: boolean;
  busyAction: string | null;
  activeScenario: ScenarioName | null;
  onLoadScenario: (name: ScenarioName) => Promise<void>;
  onTick: (sec: number) => Promise<void>;
  onTogglePlay: () => void;
  onOpenReset: () => void;
}) {
  const { settings, strings } = useSettings();
  const ruler = useMemo(() => buildTimeRulerTicks(simNow, traces), [simNow, traces]);
  const formattedClock = formatSimClock(simNow, settings.timeFormat);

  return (
    <div className="ruler-bar" role="region" aria-label="Scenario, simulated clock, and session tools">
      <div className="ruler-bar-inner">
        {/* Left: Scenario segmented control */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="eyebrow">{strings.fixturesLabel}</span>
          <SegmentedControl<ScenarioName | 'none'>
            ariaLabel="Scenario fixtures"
            value={activeScenario ?? 'none'}
            disabled={!connected || busyAction !== null}
            options={[
              { value: 'compound', label: strings.loadCompound },
              { value: 'threshold', label: strings.loadThreshold },
              { value: 'contention', label: strings.loadContention },
            ]}
            onChange={(val) => {
              if (val !== 'none') void onLoadScenario(val);
            }}
          />
        </div>

        {/* Center: 40px Clock + Transport + Adaptive Time Ruler */}
        <div className="transport-center">
          <div className="clock-transport-row">
            <span
              className="clock-hero-num"
              title={`Raw simulated clock: ${simNow} seconds`}
              aria-label={`Simulated time ${formattedClock}`}
            >
              {formattedClock}
            </span>

            <div className="seg-control" role="group" aria-label="Logical clock transport">
              {[1, 60, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className="seg-btn mono"
                  disabled={!connected || busyAction !== null}
                  onClick={() => void onTick(sec)}
                >
                  +{sec} s
                </button>
              ))}
              <button
                type="button"
                className="seg-btn"
                disabled={!connected}
                aria-pressed={playing}
                onClick={onTogglePlay}
              >
                {playing ? strings.pause : strings.play}
              </button>
            </div>
          </div>

          <div
            className="time-ruler"
            aria-label={`Simulated time ruler from 0 to ${ruler.spanSeconds} seconds in ${ruler.stepSeconds} second steps`}
          >
            {ruler.ticks.map((sec) => {
              const pct = (sec / ruler.spanSeconds) * 100;
              return (
                <div key={sec}>
                  <span className="ruler-tick" style={{ left: `${pct}%` }} />
                  {pct > 2 && pct < 98 && (
                    <span className="ruler-tick-label" style={{ left: `${pct}%` }}>
                      {sec}s
                    </span>
                  )}
                </div>
              );
            })}
            {ruler.markers.map((m) => (
              <span
                key={m.seq}
                className={`ruler-marker ${m.blocked ? 'is-blocked' : ''}`}
                style={{ left: `${m.pct}%` }}
                title={m.label}
              />
            ))}
            <span className="ruler-cursor" style={{ left: `${ruler.cursorPct}%` }} />
          </div>
        </div>

        {/* Right: Export Journal + Reset */}
        <div
          className="ruler-session-actions"
          style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}
        >
          <a
            className="btn btn-secondary btn-sm"
            href="/sim/v1/journal"
            download="imdad-sim-journal.jsonl"
          >
            {strings.exportJournal}
          </a>
          <Button
            variant="danger"
            size="sm"
            disabled={!connected}
            onClick={onOpenReset}
          >
            {strings.reset}
          </Button>
        </div>
      </div>
    </div>
  );
}
