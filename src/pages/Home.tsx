import { Link } from "react-router-dom";
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Globe,
  Languages,
  Moon,
  MousePointerClick,
  Palette,
  Plane,
  Ticket,
  Clapperboard,
  MonitorPlay,
  Wifi,
} from "lucide-react";
import { useI18n } from "../i18n";
import { Poster } from "../components/common/Primitives";
import { movies } from "../data";

const CinemaPreview = () => (
  <svg
    viewBox="0 0 340 190"
    width="100%"
    role="img"
    aria-label="Cinema auditorium preview"
  >
    <defs>
      <linearGradient id="scr" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#dff1ff" />
        <stop offset="55%" stopColor="#8fc3e8" />
        <stop offset="100%" stopColor="#3c6f96" />
      </linearGradient>
      <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="7" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <g id="seat">
        <rect x="0" y="6" width="16" height="10" rx="3" fill="#2c2c33" />
        <rect x="1" y="0" width="14" height="9" rx="3.5" fill="#3a3a42" />
      </g>
    </defs>
    <rect width="340" height="190" fill="#0b0b0d" />
    {/* screen */}
    <rect
      x="95"
      y="16"
      width="150"
      height="62"
      rx="4"
      fill="url(#scr)"
      filter="url(#glow)"
    />
    <rect
      x="90"
      y="12"
      width="160"
      height="70"
      rx="5"
      fill="none"
      stroke="#1b1b20"
      strokeWidth="5"
    />
    {/* light spill */}
    <path
      d="M100 86 L60 190 L280 190 L240 86 Z"
      fill="#7fb6d9"
      opacity="0.07"
    />
    {/* rows */}
    {[
      { y: 104, s: 0.75, n: 12, x0: 78, c: "#1f9d55" },
      { y: 128, s: 0.95, n: 13, x0: 64, c: "#7d7d82" },
      { y: 156, s: 1.15, n: 14, x0: 46, c: "#14b8a6" },
    ].map((row, ri) => (
      <g key={ri} transform={`translate(${row.x0} ${row.y}) scale(${row.s})`}>
        {Array.from({ length: row.n }).map((_, i) => (
          <g key={i} transform={`translate(${i * 18} 0)`}>
            <use href="#seat" />
            {i % 5 === 2 && (
              <rect
                x="2"
                y="2"
                width="12"
                height="6"
                rx="3"
                fill={row.c}
                opacity="0.9"
              />
            )}
          </g>
        ))}
      </g>
    ))}
    {/* aisle strips */}
    <rect x="0" y="184" width="340" height="2" fill="#6b5136" opacity="0.7" />
  </svg>
);

const CabinPreview = () => (
  <svg
    viewBox="0 0 340 190"
    width="100%"
    role="img"
    aria-label="Airplane cabin preview"
  >
    <defs>
      <g id="pseat">
        <rect x="0" y="10" width="13" height="7" rx="2" fill="#2c2c33" />
        <rect x="1" y="0" width="11" height="12" rx="3" fill="#3a3a42" />
        <rect x="2" y="2" width="9" height="2.5" rx="1.2" fill="#b45309" />
      </g>
      <g id="pseat-sel">
        <rect x="0" y="10" width="13" height="7" rx="2" fill="#0d9488" />
        <rect x="1" y="0" width="11" height="12" rx="3" fill="#14b8a6" />
        <rect x="2" y="2" width="9" height="2.5" rx="1.2" fill="#042f2e" />
      </g>
      <g id="pseat-occ">
        <rect x="0" y="10" width="13" height="7" rx="2" fill="#3f3f46" />
        <rect x="1" y="0" width="11" height="12" rx="3" fill="#55555c" />
      </g>
    </defs>
    <rect width="340" height="190" fill="#0b0b0d" />
    {/* fuselage cross-section */}
    <path
      d="M40 175 L40 95 Q40 28 170 28 Q300 28 300 95 L300 175 Z"
      fill="#151519"
      stroke="#2e2e35"
      strokeWidth="3"
    />
    {/* ceiling light */}
    <rect
      x="140"
      y="34"
      width="60"
      height="6"
      rx="3"
      fill="#fff6e6"
      opacity="0.9"
    />
    <rect
      x="120"
      y="44"
      width="100"
      height="14"
      rx="6"
      fill="#ffe9c9"
      opacity="0.1"
    />
    {/* windows */}
    {[62, 96, 244, 278].map((x) => (
      <ellipse
        key={x}
        cx={x}
        cy={x === 62 || x === 278 ? 118 : 96}
        rx="7"
        ry="9"
        fill="#e8f1fb"
        stroke="#2a2a2e"
        strokeWidth="2.5"
      />
    ))}
    {/* bins */}
    <path
      d="M48 86 Q60 66 84 62 L84 76 Q64 78 54 92 Z"
      fill="#d9d9de"
      opacity="0.85"
    />
    <path
      d="M292 86 Q280 66 256 62 L256 76 Q276 78 286 92 Z"
      fill="#d9d9de"
      opacity="0.85"
    />
    {/* floor + aisle */}
    <rect x="44" y="166" width="252" height="9" fill="#26262b" />
    <rect x="158" y="166" width="24" height="9" fill="#141417" />
    {/* seat rows 3-3 with aisle */}
    {[
      { y: 138, sel: 4, occ: [1, 8] },
      { y: 154, sel: -1, occ: [6] },
    ].map((row, ri) => (
      <g key={ri}>
        {[46, 61, 76, 91, 106, 121, 175, 190, 205, 220, 235, 250, 265, 280].map(
          (x, i) => (
            <g key={i} transform={`translate(${x} ${row.y}) scale(1.05)`}>
              <use
                href={
                  row.occ.includes(i)
                    ? "#pseat-occ"
                    : row.sel === i
                      ? "#pseat-sel"
                      : "#pseat"
                }
              />
            </g>
          ),
        )}
      </g>
    ))}
    {/* business class pair at front */}
    {[70, 240].map((x) => (
      <g key={x} transform={`translate(${x} 108) scale(1.5)`}>
        <use href="#pseat" />
      </g>
    ))}
  </svg>
);

export function Home() {
  const { t } = useI18n();
  const featured = movies.slice(0, 3);

  const steps = [
    { key: "home.how1Title", desc: "home.how1Desc" },
    { key: "home.how2Title", desc: "home.how2Desc" },
    { key: "home.how3Title", desc: "home.how3Desc" },
  ] as const;

  const features = [
    { icon: Box, label: "home.feature1" },
    { icon: MousePointerClick, label: "home.feature2" },
    { icon: Languages, label: "home.feature3" },
    { icon: Palette, label: "home.feature4" },
    { icon: Ticket, label: "home.feature5" },
    { icon: Wifi, label: "home.feature6" },
  ] as const;

  return (
    <div>
      {/* ── Hero ── */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">{t("home.eyebrow")}</p>
            <h1 className="hero-title">{t("home.title")}</h1>
            <p className="hero-desc">{t("home.desc")}</p>
            <div className="hero-ctas">
              <Link to="/cinema" className="btn btn-lg">
                <Clapperboard size={17} />
                {t("home.ctaCinema")}
                <ArrowRight size={16} className="flip" />
              </Link>
              <Link to="/flights" className="btn btn-lg btn-secondary">
                <Plane size={17} />
                {t("home.ctaFlights")}
              </Link>
            </div>
            <div className="hero-meta">
              <div className="hero-meta-item">
                <strong>3D</strong>
                <span>{t("home.feature1")}</span>
              </div>
              <div className="hero-meta-item">
                <strong>2</strong>
                <span>{t("home.modulesTitle")}</span>
              </div>
              <div className="hero-meta-item">
                <strong>EN · اردو</strong>
                <span>{t("home.feature3")}</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-frame">
              <img
                src="images/hero-cinematic.jpg"
                alt="A cinema auditorium blending into an airplane cabin"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <div className="hero-frame-tags">
                <span className="hero-tag">{t("home.previewCinema")}</span>
                <span className="hero-tag">{t("home.previewFlight")}</span>
              </div>
            </div>
            <p className="hero-note">{t("home.previewNote")}</p>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="section section-alt">
        <div className="container">
          <p className="eyebrow">{t("home.howTitle")}</p>
          <h2 className="section-title">{t("home.title")}</h2>
          <div className="steps-grid">
            {steps.map((s, i) => (
              <div className="step-card" key={s.key}>
                <div className="step-num">{i + 1}</div>
                <h3>{t(s.key)}</h3>
                <p>{t(s.desc)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Modules ── */}
      <section className="section">
        <div className="container">
          <p className="eyebrow">
            {t("nav.cinema")} · {t("nav.flights")}
          </p>
          <h2 className="section-title">{t("home.modulesTitle")}</h2>
          <div className="modules-grid">
            <article className="module-card">
              <div className="module-visual">
                <CinemaPreview />
              </div>
              <div className="module-body">
                <h3>{t("home.cinemaCardTitle")}</h3>
                <p>{t("home.cinemaCardDesc")}</p>
                <div className="module-tags">
                  <span className="badge badge-green">
                    {t("seat.available")}
                  </span>
                  <span className="badge badge-gold">{t("seat.premium")}</span>
                  <span className="badge badge-teal">{t("seat.selected")}</span>
                </div>
                <Link
                  to="/cinema"
                  className="btn"
                  style={{ marginTop: 6, alignSelf: "flex-start" }}
                >
                  {t("home.ctaCinema")} <ArrowRight size={15} />
                </Link>
              </div>
            </article>

            <article className="module-card">
              <div className="module-visual">
                <CabinPreview />
              </div>
              <div className="module-body">
                <h3>{t("home.flightCardTitle")}</h3>
                <p>{t("home.flightCardDesc")}</p>
                <div className="module-tags">
                  <span className="badge">{t("seat.business")}</span>
                  <span className="badge">{t("seat.premiumEconomy")}</span>
                  <span className="badge">{t("seat.economy")}</span>
                </div>
                <Link
                  to="/flights"
                  className="btn"
                  style={{ marginTop: 6, alignSelf: "flex-start" }}
                >
                  {t("home.ctaFlights")} <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ── Featured movies strip ── */}
      <section className="section section-alt">
        <div className="container">
          <p className="eyebrow">{t("cinema.showing")}</p>
          <h2 className="section-title">{t("cinema.title")}</h2>
          <div
            className="modules-grid"
            style={{ gridTemplateColumns: "repeat(3, 1fr)", marginTop: 28 }}
          >
            {featured.map((m) => (
              <article
                className="card card-pad"
                key={m.id}
                style={{ display: "flex", gap: 16 }}
              >
                <Poster src={m.poster} alt={m.title} title={m.title} />
                <div style={{ minWidth: 0 }}>
                  <h3
                    style={{
                      fontSize: 16.5,
                      fontWeight: 800,
                      letterSpacing: "-0.01em",
                    }}
                  >
                    {m.title}
                  </h3>
                  <div className="movie-meta" style={{ marginTop: 6 }}>
                    <span>{m.genre}</span>
                    <span className="dot">{m.duration}</span>
                    <span className="dot">{m.rating}</span>
                  </div>
                  <p
                    style={{
                      fontSize: 13,
                      color: "var(--fg-muted)",
                      marginTop: 8,
                    }}
                  >
                    {m.synopsis}
                  </p>
                </div>
              </article>
            ))}
          </div>
          <div
            style={{
              marginTop: 24,
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <Link to="/cinema" className="btn btn-secondary">
              <MonitorPlay size={15} /> {t("cinema.explore")}
            </Link>
            <Link to="/flights" className="btn btn-secondary">
              <Plane size={15} /> {t("home.ctaFlights")}
            </Link>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="section">
        <div className="container">
          <p className="eyebrow">SeatScene</p>
          <h2 className="section-title">{t("home.feature1")}</h2>
          <div className="features-strip">
            {features.map((f) => (
              <div className="feature-item" key={f.label}>
                <f.icon size={17} />
                <span>{t(f.label)}</span>
              </div>
            ))}
          </div>

          <div className="demo-banner" style={{ marginTop: 34 }}>
            <Globe size={15} />
            <span>{t("home.disclaimer")}</span>
            <CheckCircle2 size={15} style={{ display: "none" }} />
            <Moon size={15} style={{ display: "none" }} />
          </div>
        </div>
      </section>
    </div>
  );
}
