import { useState } from "react";
import {
  Gauge,
  Info,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Languages,
} from "lucide-react";
import { useI18n } from "../i18n";
import { useSettings } from "../contexts/SettingsContext";
import { useBookings } from "../contexts/BookingsContext";
import { useToast } from "../contexts/ToastContext";
import { Modal } from "../components/common/Modal";
import type { QualitySetting } from "../types";

export default function Settings() {
  const { t, lang, setLang } = useI18n();
  const {
    theme,
    setTheme,
    quality,
    setQuality,
    cinematicScroll,
    setCinematicScroll,
    effectiveQuality,
    resetSettings,
  } = useSettings();
  const { clearBookings } = useBookings();
  const { push } = useToast();
  const [resetOpen, setResetOpen] = useState(false);

  const doReset = () => {
    clearBookings();
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("ss."))
        .forEach((k) => localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
    resetSettings();
    setResetOpen(false);
    push(t("settings.resetDone"), "success");
  };

  const qualityOptions: { id: QualitySetting; label: string }[] = [
    { id: "auto", label: t("settings.qualityAuto") },
    { id: "high", label: t("settings.qualityHigh") },
    { id: "low", label: t("settings.qualityLow") },
  ];

  return (
    <div>
      <div className="page-head">
        <div className="container">
          <p className="eyebrow">{t("nav.settings")}</p>
          <h1 className="page-title">{t("settings.title")}</h1>
          <p className="page-sub">{t("settings.desc")}</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 30, paddingBottom: 70 }}>
        <div className="settings-grid">
          {/* Appearance */}
          <section className="card settings-group">
            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <Monitor size={17} color="var(--fg-muted)" />
              <h3 style={{ margin: 0 }}>{t("settings.appearance")}</h3>
            </div>
            <p className="gsub">{t("settings.desc")}</p>

            <div className="setting-row">
              <div>
                <div className="slabel">{t("common.theme")}</div>
                <div className="sdesc">{t("help.themeDesc")}</div>
              </div>
              <div
                className="segmented"
                role="group"
                aria-label={t("common.theme")}
              >
                <button
                  type="button"
                  className={theme === "light" ? "active" : ""}
                  onClick={() => setTheme("light")}
                >
                  <Sun size={14} style={{ marginInlineEnd: 6 }} />
                  {t("settings.light")}
                </button>
                <button
                  type="button"
                  className={theme === "dark" ? "active" : ""}
                  onClick={() => setTheme("dark")}
                >
                  <Moon size={14} style={{ marginInlineEnd: 6 }} />
                  {t("settings.dark")}
                </button>
              </div>
            </div>

            <div className="setting-row">
              <div>
                <div className="slabel">
                  <Languages
                    size={14}
                    style={{ marginInlineEnd: 6, verticalAlign: -2 }}
                  />
                  {t("common.language")}
                </div>
                <div className="sdesc">{t("help.langDesc")}</div>
              </div>
              <div
                className="segmented"
                role="group"
                aria-label={t("common.language")}
              >
                <button
                  type="button"
                  className={lang === "en" ? "active" : ""}
                  onClick={() => setLang("en")}
                >
                  English
                </button>
                <button
                  type="button"
                  className={lang === "ur" ? "active" : ""}
                  onClick={() => setLang("ur")}
                  style={
                    lang === "ur"
                      ? { fontFamily: "var(--font-urdu)" }
                      : undefined
                  }
                >
                  اردو
                </button>
              </div>
            </div>
          </section>

          {/* Performance */}
          <section className="card settings-group">
            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <Gauge size={17} color="var(--fg-muted)" />
              <h3 style={{ margin: 0 }}>{t("settings.performance")}</h3>
            </div>
            <p className="gsub">{t("settings.qualityHint")}</p>

            <div className="setting-row">
              <div>
                <div className="slabel">{t("settings.quality")}</div>
                <div className="sdesc">
                  {t("settings.qualityHint")} — {t("settings.quality")}:{" "}
                  <strong>{effectiveQuality}</strong>
                </div>
              </div>
              <div
                className="segmented"
                role="group"
                aria-label={t("settings.quality")}
              >
                {qualityOptions.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    className={quality === o.id ? "active" : ""}
                    onClick={() => setQuality(o.id)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="setting-row">
              <div>
                <div className="slabel">{t("settings.cinematicScroll")}</div>
                <div className="sdesc">{t("settings.cinematicScrollDesc")}</div>
              </div>
              <button
                type="button"
                className={`switch${cinematicScroll ? " on" : ""}`}
                role="switch"
                aria-checked={cinematicScroll}
                aria-label={t("settings.cinematicScroll")}
                onClick={() => setCinematicScroll(!cinematicScroll)}
              />
            </div>
          </section>

          {/* Data */}
          <section
            className="card settings-group"
            style={{ gridColumn: "1 / -1" }}
          >
            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <Trash2 size={17} color="var(--red)" />
              <h3 style={{ margin: 0 }}>{t("settings.data")}</h3>
            </div>
            <p className="gsub">{t("settings.resetDataDesc")}</p>

            <div className="setting-row">
              <div>
                <div className="slabel">{t("settings.resetData")}</div>
                <div className="sdesc">{t("settings.resetDataDesc")}</div>
              </div>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setResetOpen(true)}
              >
                <RotateCcw size={14} /> {t("common.reset")}
              </button>
            </div>

            <div className="demo-banner" style={{ marginTop: 16 }}>
              <Info size={15} />
              <span>{t("home.disclaimer")}</span>
            </div>
          </section>
        </div>
      </div>

      <Modal
        open={resetOpen}
        title={t("settings.resetConfirm")}
        onClose={() => setResetOpen(false)}
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setResetOpen(false)}
            >
              {t("common.cancel")}
            </button>
            <button type="button" className="btn btn-danger" onClick={doReset}>
              <Trash2 size={14} /> {t("common.reset")}
            </button>
          </>
        }
      >
        <p>{t("settings.resetConfirmBody")}</p>
      </Modal>
    </div>
  );
}
