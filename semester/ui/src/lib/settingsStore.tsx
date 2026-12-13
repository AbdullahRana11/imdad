import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getStrings, type Language, type UiStrings } from './i18n/strings';
import type { ViewMode } from './plain';

export type ThemePref = 'light' | 'dark' | 'system';
export type DensityPref = 'comfortable' | 'compact';
export type AmbientPref = 'off' | 'subtle';
export type TimeFormatPref = 'mmss' | 'seconds';

export interface SettingsState {
  theme: ThemePref;
  density: DensityPref;
  ambient: AmbientPref;
  timeFormat: TimeFormatPref;
  language: Language;
  viewMode: ViewMode;
  tourSeen: boolean;
  criticalAudio: boolean;
}

const DEFAULT_SETTINGS: SettingsState = {
  theme: 'light',
  density: 'comfortable',
  ambient: 'subtle',
  timeFormat: 'mmss',
  language: 'en',
  viewMode: 'plain',
  tourSeen: false,
  criticalAudio: false,
};

const STORAGE_KEY = 'imdad_margalla_settings_v1';

function loadSettings(): SettingsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SettingsState>;
    return {
      theme:
        parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
          ? parsed.theme
          : 'light',
      density: parsed.density === 'compact' ? 'compact' : 'comfortable',
      ambient: parsed.ambient === 'off' ? 'off' : 'subtle',
      timeFormat: parsed.timeFormat === 'seconds' ? 'seconds' : 'mmss',
      language: parsed.language === 'ur' ? 'ur' : 'en',
      viewMode: parsed.viewMode === 'engineer' ? 'engineer' : 'plain',
      tourSeen: parsed.tourSeen === true,
      criticalAudio: parsed.criticalAudio === true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface SettingsContextValue {
  settings: SettingsState;
  resolvedTheme: 'light' | 'dark';
  reducedMotion: boolean;
  strings: UiStrings;
  updateSettings: (patch: Partial<SettingsState>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SettingsState>(loadSettings);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false,
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onDark = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    const onMotion = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    darkMq.addEventListener('change', onDark);
    motionMq.addEventListener('change', onMotion);
    return () => {
      darkMq.removeEventListener('change', onDark);
      motionMq.removeEventListener('change', onMotion);
    };
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.density = settings.density;
    root.dataset.view = settings.viewMode;
    root.lang = settings.language;
    root.dir = settings.language === 'ur' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [resolvedTheme, settings]);

  const updateSettings = (patch: Partial<SettingsState>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      resolvedTheme,
      reducedMotion,
      strings: getStrings(settings.language),
      updateSettings,
    }),
    [settings, resolvedTheme, reducedMotion],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
