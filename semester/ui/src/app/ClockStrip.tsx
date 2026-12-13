import { Button, Select, Tooltip, type SelectOption } from '../components/ui';
import type { ScenarioName } from '../lib/api';
import { formatSimClock } from '../lib/format';
import { useSettings } from '../lib/settingsStore';

export function ClockStrip({
  simNow,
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
  const formattedClock = formatSimClock(simNow, settings.timeFormat);

  const scenarioValue: ScenarioName | 'none' = activeScenario ?? 'none';
  const scenarioOptions: ReadonlyArray<SelectOption<ScenarioName | 'none'>> = [
    { value: 'none', label: strings.chooseScenario },
    { value: 'compound', label: strings.loadCompound },
    { value: 'threshold', label: strings.loadThreshold },
    { value: 'contention', label: strings.loadContention },
  ];

  return (
    <div className="clock-strip" role="region" aria-label="Scenario starter, simulated clock, and reset">
      <div className="clock-strip-inner">
        {/* Left: Start a scenario labeled dropdown */}
        <div className="clock-strip-scenario">
          <span className="clock-strip-label">{strings.fixturesLabel}</span>
          <Select<ScenarioName | 'none'>
            ariaLabel={strings.fixturesLabel}
            value={scenarioValue}
            disabled={!connected || busyAction !== null}
            options={scenarioOptions}
            onChange={(val) => {
              if (val !== 'none') void onLoadScenario(val);
            }}
          />
        </div>

        {/* Center: Simulated time numeral + plain step controls */}
        <div className="clock-strip-transport">
          <Tooltip text={`Simulated time: ${simNow} seconds`}>
            <span
              className="clock-hero-num"
              tabIndex={0}
              aria-label={`Simulated time ${formattedClock}`}
            >
              {formattedClock}
            </span>
          </Tooltip>

          <div className="seg-control" role="group" aria-label="Move simulated time">
            <Tooltip text="Move simulated time forward 1 second">
              <button
                type="button"
                className="seg-btn mono"
                disabled={!connected || busyAction !== null}
                onClick={() => void onTick(1)}
              >
                +1 s
              </button>
            </Tooltip>
            <Tooltip text="Move simulated time forward 60 seconds">
              <button
                type="button"
                className="seg-btn"
                disabled={!connected || busyAction !== null}
                onClick={() => void onTick(60)}
              >
                +1 min
              </button>
            </Tooltip>
            <Tooltip text="Move simulated time forward 120 seconds">
              <button
                type="button"
                className="seg-btn"
                disabled={!connected || busyAction !== null}
                onClick={() => void onTick(120)}
              >
                +2 min
              </button>
            </Tooltip>
            <Tooltip text={playing ? 'Pause simulated clock' : 'Advance simulated time automatically'}>
              <button
                type="button"
                className="seg-btn"
                disabled={!connected}
                aria-pressed={playing}
                onClick={onTogglePlay}
              >
                {playing ? strings.pause : strings.play}
              </button>
            </Tooltip>
          </div>
        </div>

        {/* Right: Export journal + Reset */}
        <div className="clock-strip-actions">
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
