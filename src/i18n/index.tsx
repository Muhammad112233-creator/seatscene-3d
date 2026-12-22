import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { en, type MessageKey } from "./en";
import { ur } from "./ur";
import type { Lang } from "../types";

const dictionaries: Record<Lang, Record<MessageKey, string>> = { en, ur };

export interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  dir: "ltr" | "rtl";
  locale: string;
  formatPrice: (value: number) => string;
  formatDate: (iso: string, opts?: Intl.DateTimeFormatOptions) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({
  lang,
  setLang,
  children,
}: {
  lang: Lang;
  setLang: (lang: Lang) => void;
  children: ReactNode;
}) {
  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => {
      let text = dictionaries[lang][key] ?? dictionaries.en[key] ?? String(key);
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        }
      }
      return text;
    },
    [lang],
  );

  const dir = lang === "ur" ? "rtl" : "ltr";
  const locale = lang === "ur" ? "ur-PK" : "en-PK";

  const formatPrice = useCallback((value: number) => {
    const n = Math.round(value);
    return `Rs ${n.toLocaleString("en-US")}`;
  }, []);

  const formatDate = useCallback(
    (iso: string, opts?: Intl.DateTimeFormatOptions) => {
      try {
        const d = new Date(`${iso}T00:00:00`);
        return d.toLocaleDateString(
          locale,
          opts ?? {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          },
        );
      } catch {
        return iso;
      }
    },
    [locale],
  );

  const value = useMemo<I18nValue>(
    () => ({ lang, setLang, t, dir, locale, formatPrice, formatDate }),
    [lang, setLang, t, dir, locale, formatPrice, formatDate],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

export type { MessageKey };
