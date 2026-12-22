import { useState } from "react";
import {
  Accessibility,
  ChevronDown,
  Database,
  Globe,
  Hand,
  Keyboard,
  Moon,
  MousePointer2,
  RotateCcw,
  ZoomIn,
} from "lucide-react";
import { useI18n } from "../i18n";
import type { MessageKey } from "../i18n";

const FAQ: { q: MessageKey; a: MessageKey }[] = [
  { q: "help.q1", a: "help.a1" },
  { q: "help.q2", a: "help.a2" },
  { q: "help.q3", a: "help.a3" },
  { q: "help.q4", a: "help.a4" },
  { q: "help.q5", a: "help.a5" },
  { q: "help.q6", a: "help.a6" },
];

export default function Help() {
  const { t } = useI18n();
  const [open, setOpen] = useState<number | null>(0);

  const controls = [
    {
      icon: MousePointer2,
      title: t("help.controlRotate").split("—")[0].trim(),
      desc: t("help.controlRotate"),
    },
    { icon: ZoomIn, title: "Zoom", desc: t("help.controlZoom") },
    { icon: Hand, title: "Pan", desc: t("help.controlPan") },
    { icon: Keyboard, title: "Keyboard", desc: t("help.controlKeys") },
  ];

  return (
    <div>
      <div className="page-head">
        <div className="container">
          <p className="eyebrow">{t("nav.help")}</p>
          <h1 className="page-title">{t("help.title")}</h1>
          <p className="page-sub">{t("help.subtitle")}</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 30, paddingBottom: 70 }}>
        <div className="review-grid">
          <div>
            <h2 className="section-title" style={{ fontSize: 21 }}>
              {t("help.controlsTitle")}
            </h2>
            <div className="controls-grid" style={{ marginTop: 18 }}>
              {controls.map((c, i) => (
                <div className="control-item" key={i}>
                  <c.icon size={19} />
                  <div>
                    <strong>{c.title}</strong>
                    <span>{c.desc}</span>
                  </div>
                </div>
              ))}
            </div>

            <h2
              className="section-title"
              style={{ fontSize: 21, marginTop: 44 }}
            >
              {t("help.faqTitle")}
            </h2>
            <div className="faq">
              {FAQ.map((item, i) => (
                <div className="faq-item" key={item.q}>
                  <button
                    type="button"
                    className="faq-q"
                    aria-expanded={open === i}
                    onClick={() => setOpen(open === i ? null : i)}
                  >
                    {t(item.q)}
                    <ChevronDown
                      size={17}
                      style={{
                        transform: open === i ? "rotate(180deg)" : "none",
                        transition: "transform 0.18s",
                        flexShrink: 0,
                      }}
                    />
                  </button>
                  {open === i && <div className="faq-a">{t(item.a)}</div>}
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <section className="card card-pad">
              <div
                style={{ display: "flex", gap: 11, alignItems: "flex-start" }}
              >
                <Accessibility
                  size={20}
                  color="var(--teal)"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800 }}>
                    {t("help.a11yTitle")}
                  </h3>
                  <p
                    style={{
                      fontSize: 14,
                      color: "var(--fg-muted)",
                      marginTop: 7,
                    }}
                  >
                    {t("help.a11yDesc")}
                  </p>
                </div>
              </div>
            </section>

            <section className="card card-pad">
              <div
                style={{ display: "flex", gap: 11, alignItems: "flex-start" }}
              >
                <Database
                  size={20}
                  color="var(--gold)"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800 }}>
                    {t("help.dataTitle")}
                  </h3>
                  <p
                    style={{
                      fontSize: 14,
                      color: "var(--fg-muted)",
                      marginTop: 7,
                    }}
                  >
                    {t("help.dataDesc")}
                  </p>
                </div>
              </div>
            </section>

            <section className="card card-pad">
              <div
                style={{ display: "flex", gap: 11, alignItems: "flex-start" }}
              >
                <Globe
                  size={20}
                  color="var(--green)"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800 }}>
                    {t("help.langTitle")}
                  </h3>
                  <p
                    style={{
                      fontSize: 14,
                      color: "var(--fg-muted)",
                      marginTop: 7,
                    }}
                  >
                    {t("help.langDesc")}
                  </p>
                </div>
              </div>
            </section>

            <section className="card card-pad">
              <div
                style={{ display: "flex", gap: 11, alignItems: "flex-start" }}
              >
                <Moon
                  size={20}
                  color="var(--fg)"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800 }}>
                    {t("help.themeTitle")}
                  </h3>
                  <p
                    style={{
                      fontSize: 14,
                      color: "var(--fg-muted)",
                      marginTop: 7,
                    }}
                  >
                    {t("help.themeDesc")}
                  </p>
                </div>
              </div>
            </section>

            <section className="card card-pad">
              <div
                style={{ display: "flex", gap: 11, alignItems: "flex-start" }}
              >
                <RotateCcw
                  size={20}
                  color="var(--red)"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800 }}>
                    {t("seat.viewpoint")}
                  </h3>
                  <p
                    style={{
                      fontSize: 14,
                      color: "var(--fg-muted)",
                      marginTop: 7,
                    }}
                  >
                    {t("help.controlKeys")}
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
