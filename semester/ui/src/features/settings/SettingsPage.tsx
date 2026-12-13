import { Kbd, SegmentedControl, Switch } from '../../components/ui';
import {
  useSettings,
  type AmbientPref,
  type DensityPref,
  type ThemePref,
  type TimeFormatPref,
} from '../../lib/settingsStore';
import type { Language } from '../../lib/i18n/strings';
import type { ViewMode } from '../../lib/plain';

export default function SettingsPage() {
  const { settings, updateSettings } = useSettings();

  return (
    <div style={{ maxWidth: 860, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <header style={{ paddingBottom: 14, borderBottom: '1px solid var(--hairline-strong)' }}>
        <span className="eyebrow">Preferences</span>
        <h1 style={{ fontSize: '2rem', marginTop: 4 }}>Settings</h1>
        <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
          Choose plain or engineer details, language and direction, theme, density, and motion.
        </p>
      </header>

      <div style={{ borderTop: '1px solid var(--hairline)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <strong>Detail level</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Plain uses everyday language and keeps technical numbers collapsed. Engineer shows hashes, IDs, and routing tables open by default.
            </p>
          </div>
          <SegmentedControl<ViewMode>
            ariaLabel="Detail level"
            value={settings.viewMode}
            options={[
              { value: 'plain', label: 'Plain' },
              { value: 'engineer', label: 'Engineer' },
            ]}
            onChange={(viewMode) => updateSettings({ viewMode })}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <strong>Language &amp; direction</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              English (left to right) or Urdu (right to left). The map stays left to right. Human review pending on Urdu text.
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

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <strong>Theme</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Margalla Morning light theme, dark Night theme, or match your computer setting.
            </p>
          </div>
          <SegmentedControl<ThemePref>
            ariaLabel="Theme"
            value={settings.theme}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Night' },
              { value: 'system', label: 'System' },
            ]}
            onChange={(theme) => updateSettings({ theme })}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <strong>Row spacing</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Compact tightens row spacing across tables and drawers.
            </p>
          </div>
          <SegmentedControl<DensityPref>
            ariaLabel="Row spacing"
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
            <strong>Ambient motion</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Subtle animates only a slow light drift in the top bar and calm dew drops on Help and Settings.
            </p>
          </div>
          <SegmentedControl<AmbientPref>
            ariaLabel="Ambient motion"
            value={settings.ambient}
            options={[
              { value: 'subtle', label: 'Subtle' },
              { value: 'off', label: 'Off' },
            ]}
            onChange={(ambient) => updateSettings({ ambient })}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, padding: '16px 0', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <strong>Simulated clock format</strong>
            <p style={{ fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
              Show simulated time as minutes and seconds or raw seconds.
            </p>
          </div>
          <SegmentedControl<TimeFormatPref>
            ariaLabel="Clock format"
            value={settings.timeFormat}
            options={[
              { value: 'mmss', label: 'mm:ss (02:05)' },
              { value: 'seconds', label: 'Seconds (125 s)' },
            ]}
            onChange={(timeFormat) => updateSettings({ timeFormat })}
          />
        </div>

        <div style={{ padding: '14px 0', borderBottom: '1px solid var(--hairline)' }}>
          <Switch
            checked={settings.criticalAudio}
            onChange={(criticalAudio) => updateSettings({ criticalAudio })}
            label="Play a gentle chime when a new urgent simulation alert arrives (off by default)"
          />
        </div>
      </div>

      <section aria-label="Keyboard shortcuts">
        <span className="eyebrow">Shortcuts</span>
        <h2 style={{ fontSize: '1.25rem', margin: '4px 0 12px' }}>Keyboard navigation</h2>
        <div style={{ borderTop: '1px solid var(--hairline)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 0 }}>
          {[
            ['Search commands', 'Ctrl / Cmd + K'],
            ['Next / previous case', 'J / K'],
            ['Go to Operations', 'G then O'],
            ['Go to Rulebook editor', 'G then P'],
            ['Go to Audit trace', 'G then A'],
            ['Show shortcuts', '?'],
          ].map(([label, keys]) => (
            <div
              key={label}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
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
