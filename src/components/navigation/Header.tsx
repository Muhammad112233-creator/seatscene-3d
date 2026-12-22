import { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  Menu,
  X,
  Moon,
  Sun,
  Settings as SettingsIcon,
  Home,
  Clapperboard,
  Plane,
  Ticket,
  HelpCircle,
} from "lucide-react";
import { Brand } from "../common/Logo";
import { useI18n } from "../../i18n";
import { useSettings } from "../../contexts/SettingsContext";

const links = [
  { to: "/", key: "nav.home" as const, icon: Home, end: true },
  { to: "/cinema", key: "nav.cinema" as const, icon: Clapperboard, end: false },
  { to: "/flights", key: "nav.flights" as const, icon: Plane, end: false },
  { to: "/bookings", key: "nav.myBookings" as const, icon: Ticket, end: false },
  { to: "/help", key: "nav.help" as const, icon: HelpCircle, end: false },
];

export function Header() {
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme } = useSettings();
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" aria-label="SeatScene home">
            <Brand tagline={t("brand.tagline")} />
          </Link>

          <nav className="main-nav" aria-label="Primary">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `nav-link${isActive ? " active" : ""}`
                }
              >
                {t(l.key)}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <div
              className="lang-switch"
              role="group"
              aria-label={t("common.language")}
            >
              <button
                type="button"
                className={lang === "en" ? "active" : ""}
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
              >
                EN
              </button>
              <button
                type="button"
                className={lang === "ur" ? "active" : ""}
                onClick={() => setLang("ur")}
                aria-pressed={lang === "ur"}
                style={{
                  fontFamily: lang === "ur" ? "var(--font-urdu)" : undefined,
                }}
              >
                اردو
              </button>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label={
                theme === "light" ? t("settings.dark") : t("settings.light")
              }
              title={
                theme === "light" ? t("settings.dark") : t("settings.light")
              }
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            <Link
              to="/settings"
              className="icon-btn"
              aria-label={t("nav.settings")}
              title={t("nav.settings")}
            >
              <SettingsIcon size={16} />
            </Link>

            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? t("nav.closeMenu") : t("nav.menu")}
            >
              {open ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>
      </header>

      <nav className={`mobile-nav${open ? " open" : ""}`} aria-label="Mobile">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            onClick={() => setOpen(false)}
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            {t(l.key)}
          </NavLink>
        ))}
        <NavLink
          to="/settings"
          onClick={() => setOpen(false)}
          className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
        >
          {t("nav.settings")}
        </NavLink>
      </nav>
    </>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Brand compact tagline={t("brand.tagline")} />
        <p className="footer-note">{t("home.disclaimer")}</p>
      </div>
    </footer>
  );
}
