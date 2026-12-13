import { Kbd, SegmentedControl, Switch } from '../../components/ui';
import {
  useSettings,
  type AmbientPref,
  type DensityPref,
  type ThemePref,
  type TimeFormatPref,
} from '../../lib/settingsStore';
import type { Language } from '../../lib/i18n/strings';

export default function SettingsPage() {
  const { settings, updateSettings } = useSettings();

  return (
    <div style={{ maxWidth: 860, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <header style={{ paddingBottom: 14, borderBottom: '1px solid var(--hairline-strong)' }}>
        <span className="eyebrow">Preferences</span>
        <h1 style={{ fontSize: '2rem', marginTop: 4 }}>Instrument Settings</h1>
        <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
          Control display polarity, row density, WebGL ambient lighting, clock formatting, and Urdu RTL layout.
        </p>
      </header>

      <div style={{ borderTop: '1px solid var(--hairline)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <strong>Color Theme</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Light instrument paper, Night Shift pine-950 theme, or match OS setting.
            </p>
          </div>
          <SegmentedControl<ThemePref>
            ariaLabel="Color Theme"
            value={settings.theme}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Night Shift' },
              { value: 'system', label: 'System' },
            ]}
            onChange={(theme) => updateSettings({ theme })}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <strong>Row Density</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Compact tightens queue, fleet, and ledger row height for control-room monitors.
            </p>
          </div>
          <SegmentedControl<DensityPref>
            ariaLabel="Density"
            value={settings.density}
            options={[
              { value: 'comfortable', label: 'Comfortable' },
              { value: 'compact', label: 'Compact' },
            ]}
            onChange={(density) => updateSettings({ density })}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <strong>Ambient Light</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Subtle animates only Command Bar and Situation Stage caustics. Operations work surfaces stay still.
            </p>
          </div>
          <SegmentedControl<AmbientPref>
            ariaLabel="Ambient Motion"
            value={settings.ambient}
            options={[
              { value: 'off', label: 'Off' },
              { value: 'subtle', label: 'Subtle' },
              { value: 'full', label: 'Full' },
            ]}
            onChange={(ambient) => updateSettings({ ambient })}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <strong>Simulated Clock Format</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Display logical simulation time as mm:ss or raw seconds.
            </p>
          </div>
          <SegmentedControl<TimeFormatPref>
            ariaLabel="Time Format"
            value={settings.timeFormat}
            options={[
              { value: 'mmss', label: 'mm:ss (02:05)' },
              { value: 'seconds', label: 'Seconds (125 s)' },
            ]}
            onChange={(timeFormat) => updateSettings({ timeFormat })}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <strong>Language &amp; Layout Direction</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Switch between English (LTR) and Urdu (RTL). Human review pending on Urdu safety text.
            </p>
          </div>
          <SegmentedControl<Language>
            ariaLabel="Language"
            value={settings.language}
            options={[
              { value: 'en', label: 'English (LTR)' },
              { value: 'ur', label: 'اردو (RTL)' },
            ]}
            onChange={(language) => updateSettings({ language })}
          />
        </div>

        <div style={{ padding: '14px 0', borderBottom: '1px solid var(--hairline)' }}>
          <Switch
            checked={settings.criticalAudio}
            onChange={(criticalAudio) => updateSettings({ criticalAudio })}
            label="Audible soft chime when a new critical simulation alert is raised (off by default)"
          />
        </div>
      </div>

      <section aria-label="Keyboard shortcuts">
        <span className="eyebrow">Shortcuts</span>
        <h2 style={{ fontSize: '1.25rem', margin: '4px 0 12px' }}>Keyboard Navigation</h2>
        <div style={{ borderTop: '1px solid var(--hairline)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 0 }}>
          {[
            ['Open Command Palette', 'Ctrl / Cmd + K'],
            ['Step next / previous case', 'J / K'],
            ['Go to Operations', 'G then O'],
            ['Go to Policy Editor', 'G then P'],
            ['Go to Audit Trace', 'G then A'],
            ['Show shortcuts reference', '?'],
          ].map(([label, keys]) => (
            <div
              key={label}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px 10px 0',
                borderBottom: '1px solid var(--hairline)',
              }}
            >
              <span>{label}</span>
              <Kbd>{keys!}</Kbd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
