import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { HashRouter, Route, Routes, useLocation, Link } from "react-router-dom";
import { SettingsProvider, useSettings } from "./contexts/SettingsContext";
import { BookingsProvider } from "./contexts/BookingsContext";
import { ToastProvider } from "./contexts/ToastContext";
import { I18nProvider } from "./i18n";
import { Header, Footer } from "./components/navigation/Header";
import { LogoReveal } from "./components/common/LogoReveal";
import { ToastHost } from "./components/common/ToastHost";
import { EmptyState, Spinner } from "./components/common/Primitives";
import { Home } from "./pages/Home";
import { Compass } from "lucide-react";

const CinemaBooking = lazy(() => import("./pages/CinemaBooking"));
const FlightBooking = lazy(() => import("./pages/FlightBooking"));
const MyBookings = lazy(() => import("./pages/MyBookings"));
const Help = lazy(() => import("./pages/Help"));
const Settings = lazy(() => import("./pages/Settings"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div
      style={{
        display: "grid",
        placeItems: "center",
        minHeight: "50vh",
        gap: 14,
      }}
    >
      <Spinner />
    </div>
  );
}

function NotFound() {
  return (
    <div className="container" style={{ padding: "70px 20px" }}>
      <EmptyState
        icon={<Compass size={38} />}
        title="404"
        desc="This page does not exist in the SeatScene demo."
        action={
          <Link to="/" className="btn">
            Home
          </Link>
        }
      />
    </div>
  );
}

function Shell() {
  return (
    <>
      <Header />
      <main className="app-main" id="main">
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/cinema" element={<CinemaBooking />} />
            <Route path="/flights" element={<FlightBooking />} />
            <Route path="/bookings" element={<MyBookings />} />
            <Route path="/help" element={<Help />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

/** Bridges settings → i18n → bookings/toasts. */
function AppProviders({ children }: { children: React.ReactNode }) {
  const { lang, setLang } = useSettings();
  return (
    <I18nProvider lang={lang} setLang={setLang}>
      <BookingsProvider>
        <ToastProvider>
          {children}
          <ToastHost />
        </ToastProvider>
      </BookingsProvider>
    </I18nProvider>
  );
}

export default function App() {
  const [revealing, setRevealing] = useState(true);
  const finishReveal = useCallback(() => setRevealing(false), []);

  // Start the app behind the reveal immediately; the overlay simply fades out.
  return (
    <SettingsProvider>
      <AppProviders>
        <HashRouter>
          <ScrollToTop />
          {revealing && <LogoReveal onDone={finishReveal} />}
          <Shell />
        </HashRouter>
      </AppProviders>
    </SettingsProvider>
  );
}
