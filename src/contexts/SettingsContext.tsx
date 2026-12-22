import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  AppSettings,
  EffectiveQuality,
  Lang,
  QualitySetting,
  ThemeMode,
} from "../types";

const KEY = "ss.settings";

interface StoredSettings extends Partial<AppSettings> {}

function readStored(): AppSettings {
  const fallback: AppSettings = {
    theme: "light",
    lang: "en",
    quality: "auto",
    cinematicScroll: true,
  };
  try {
    const raw = localStorage.getItem(KEY);
    // Backwards-compatible: individual keys written by the boot script.
    const legacyTheme = localStorage.getItem("ss.theme");
    const legacyLang = localStorage.getItem("ss.lang");
    if (raw) {
      const parsed = JSON.parse(raw) as StoredSettings;
      return { ...fallback, ...parsed };
    }
    return {
      ...fallback,
      theme: (legacyTheme as ThemeMode) || fallback.theme,
      lang: (legacyLang as Lang) || fallback.lang,
    };
  } catch {
    return fallback;
  }
}

function detectEffectiveQuality(setting: QualitySetting): EffectiveQuality {
  if (setting === "high") return "high";
  if (setting === "low") return "low";
  try {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const cores = navigator.hardwareConcurrency || 4;
    const mem =
      (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
    if (coarse || cores <= 4 || mem <= 4) return "low";
    if (cores >= 8 && mem >= 8) return "high";
    return "medium";
  } catch {
    return "medium";
  }
}

export interface SettingsValue extends AppSettings {
  setTheme: (t: ThemeMode) => void;
  setLang: (l: Lang) => void;
  setQuality: (q: QualitySetting) => void;
  setCinematicScroll: (v: boolean) => void;
  resetSettings: () => void;
  effectiveQuality: EffectiveQuality;
}

const SettingsContext = createContext<SettingsValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => readStored());

  // Persist + reflect on <html> for CSS/RTL.
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
      localStorage.setItem("ss.theme", settings.theme);
      localStorage.setItem("ss.lang", settings.lang);
    } catch {
      /* storage unavailable */
    }
    const root = document.documentElement;
    root.setAttribute("data-theme", settings.theme);
    root.setAttribute("lang", settings.lang);
    root.setAttribute("dir", settings.lang === "ur" ? "rtl" : "ltr");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta)
      meta.setAttribute(
        "content",
        settings.theme === "dark" ? "#0a0a0a" : "#ffffff",
      );
  }, [settings]);

  const setTheme = useCallback(
    (theme: ThemeMode) => setSettings((s) => ({ ...s, theme })),
    [],
  );
  const setLang = useCallback(
    (lang: Lang) => setSettings((s) => ({ ...s, lang })),
    [],
  );
  const setQuality = useCallback(
    (quality: QualitySetting) => setSettings((s) => ({ ...s, quality })),
    [],
  );
  const setCinematicScroll = useCallback(
    (cinematicScroll: boolean) =>
      setSettings((s) => ({ ...s, cinematicScroll })),
    [],
  );
  const resetSettings = useCallback(
    () =>
      setSettings({
        theme: "light",
        lang: "en",
        quality: "auto",
        cinematicScroll: true,
      }),
    [],
  );

  const effectiveQuality = useMemo(
    () => detectEffectiveQuality(settings.quality),
    [settings.quality],
  );

  const value = useMemo<SettingsValue>(
    () => ({
      ...settings,
      setTheme,
      setLang,
      setQuality,
      setCinematicScroll,
      resetSettings,
      effectiveQuality,
    }),
    [
      settings,
      setTheme,
      setLang,
      setQuality,
      setCinematicScroll,
      resetSettings,
      effectiveQuality,
    ],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
