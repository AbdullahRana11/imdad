import { Card, SegmentedControl, Switch } from '../../components/ui';
import { MoonIcon, SunIcon } from '../../components/icons/Icons';
import {
  useSettings,
  type AmbientPref,
  type DensityPref,
  type ThemePref,
  type TimeFormatPref,
} from '../../lib/settingsStore';
import type { Language } from '../../lib/i18n/strings';

export default function SettingsPage() {
  const { settings, resolvedTheme, updateSettings } = useSettings();

  return (
    <div style={{ maxWidth: 820, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Card variant="panel" style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          {resolvedTheme === 'dark' ? <MoonIcon size={22} /> : <SunIcon size={22} />}
          <h1 style={{ fontSize: 'var(--text-2xl)' }}>Console Settings</h1>
        </div>
        <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
          Appearance, layout density, ambient motion, clock format, and language preferences are saved locally in your browser.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong>Color Theme</strong>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
                Calm Command light theme, Night Shift dark green console, or follow system preference.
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

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong>Control-Room Density</strong>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
                Compact tightens row spacing for large multi-case monitors.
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

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong>Ambient Motion</strong>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
                Controls the top-bar light drift and optional soft dew accent (always paused when reduced motion is active).
              </p>
            </div>
            <SegmentedControl<AmbientPref>
              ariaLabel="Ambient Motion"
              value={settings.ambient}
              options={[
                { value: 'off', label: 'Off' },
                { value: 'subtle', label: 'Subtle' },
              ]}
              onChange={(ambient) => updateSettings({ ambient })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong>Simulated Time Display</strong>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
                Format logical clock as mm:ss or raw whole seconds.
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

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong>Interface Language &amp; Direction</strong>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)' }}>
                Switch between English (LTR) and Urdu (RTL scaffold; safety translations flagged for human review).
              </p>
            </div>
            <SegmentedControl<Language>
              ariaLabel="Language"
              value={settings.language}
              options={[
                { value: 'en', label: 'English (LTR)' },
                { value: 'ur', label: 'اردو (RTL · Beta)' },
              ]}
              onChange={(language) => updateSettings({ language })}
            />
          </div>

          <div style={{ paddingTop: 10, borderTop: '1px solid var(--hairline)' }}>
            <Switch
              checked={settings.criticalAudio}
              onChange={(criticalAudio) => updateSettings({ criticalAudio })}
              label="Audible soft chime when a new critical escalation alert appears (off by default)"
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
