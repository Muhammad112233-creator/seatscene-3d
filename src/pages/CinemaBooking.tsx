import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Armchair,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Eye,
  Info,
  List,
  Maximize2,
  Sparkles,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import { useI18n } from "../i18n";
import { useSettings } from "../contexts/SettingsContext";
import { useBookings } from "../contexts/BookingsContext";
import { useToast } from "../contexts/ToastContext";
import { useWebGLSupport } from "../hooks/useEnvironment";
import { cinemas, getMovie, movies } from "../data";
import type { Booking, BookingStep, Seat, SeatView } from "../types";
import { buildCinemaSeats, serviceFee } from "../services/seatService";
import {
  createRef,
  loadSelection,
  saveSelection,
} from "../services/bookingService";
import { downloadCinemaTicketPdf } from "../services/pdfService";
import { ProgressSteps } from "../components/common/ProgressSteps";
import {
  ErrorBoundary,
  Poster,
  Spinner,
} from "../components/common/Primitives";
import { Modal } from "../components/common/Modal";
import {
  BookingSummaryLines,
  SeatDetails,
  SeatLegend,
  SelectedSeatPills,
  categoryLabel,
  stateLabel,
} from "../components/booking/Panels";
import { SeatList2D } from "../components/seat-selection/SeatList2D";
import { CinemaTicket } from "../components/booking/Tickets";
import type { SceneStrings } from "../scenes/cinema/CinemaSeats";

const CinemaScene = lazy(() =>
  import("../scenes/cinema/CinemaScene").then((m) => ({
    default: m.CinemaScene,
  })),
);

const STEPS = [
  { key: "step.search" as const },
  { key: "step.experience" as const },
  { key: "step.seats" as const },
  { key: "step.review" as const },
  { key: "step.confirm" as const },
];

function nextDays(count: number): { iso: string; dow: string; num: string }[] {
  const out: { iso: string; dow: string; num: string }[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    out.push({
      iso,
      dow: d.toLocaleDateString("en-US", { weekday: "short" }),
      num: String(d.getDate()).padStart(2, "0"),
    });
  }
  return out;
}

export default function CinemaBooking() {
  const { t, formatPrice, formatDate } = useI18n();
  const { theme, effectiveQuality, cinematicScroll, setCinematicScroll } =
    useSettings();
  const { bookings, addBooking } = useBookings();
  const { push } = useToast();
  const webgl = useWebGLSupport();

  // ── Configuration ──────────────────────────────────────────────
  const [cinemaId, setCinemaId] = useState(cinemas[0].id);
  const cinema = cinemas.find((c) => c.id === cinemaId) ?? cinemas[0];
  const [hallId, setHallId] = useState(cinema.halls[0].id);
  const hall = cinema.halls.find((h) => h.id === hallId) ?? cinema.halls[0];
  const [movieId, setMovieId] = useState(movies[0].id);
  const movie = getMovie(movieId) ?? movies[0];
  const dates = useMemo(() => nextDays(7), []);
  const [dateIdx, setDateIdx] = useState(0);
  const [timeIdx, setTimeIdx] = useState(
    Math.min(2, cinema.showtimes.length - 1),
  );
  const date = dates[dateIdx].iso;
  const time = cinema.showtimes[Math.min(timeIdx, cinema.showtimes.length - 1)];

  const [step, setStep] = useState<BookingStep>("configure");
  const [view, setView] = useState<"scene" | "list">("scene");
  const [collapsed, setCollapsed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastSelected, setLastSelected] = useState<string | null>(null);

  const showId = `${cinema.id}:${hall.id}:${movie.id}:${date}:${time}`;

  // ── Seats & selection ──────────────────────────────────────────
  const booked = useMemo(() => {
    const set = new Set<string>();
    for (const b of bookings) {
      if (b.type !== "cinema" || b.status !== "confirmed" || !b.cinema)
        continue;
      if (
        b.cinema.cinemaId !== cinema.id ||
        b.cinema.date !== date ||
        b.cinema.time !== time
      )
        continue;
      if (b.cinema.movieId && b.cinema.movieId !== movie.id) continue;
      for (const s of b.cinema.seats) set.add(s.id);
    }
    return set;
  }, [bookings, cinema.id, date, time, movie.id]);

  const seats = useMemo(
    () => buildCinemaSeats({ hall, showId, booked }),
    [hall, showId, booked],
  );

  const selectionKey = `cinema.${showId}`;
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    try {
      return loadSelection(selectionKey);
    } catch {
      return [];
    }
  });
  const keyRef = useRef(selectionKey);

  useEffect(() => {
    if (keyRef.current !== selectionKey) {
      keyRef.current = selectionKey;
      setSelectedIds(loadSelection(selectionKey));
      setLastSelected(null);
    }
  }, [selectionKey]);

  useEffect(() => {
    if (keyRef.current !== selectionKey) return;
    try {
      saveSelection(selectionKey, selectedIds);
    } catch {
      /* ignore */
    }
  }, [selectedIds, selectionKey]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedSeats = useMemo(
    () =>
      selectedIds
        .map((id) => seats.find((s) => s.id === id))
        .filter(Boolean) as Seat[],
    [selectedIds, seats],
  );
  const focusSeat = useMemo(() => {
    if (!lastSelected) return selectedSeats[selectedSeats.length - 1] ?? null;
    return (
      selectedSeats.find((s) => s.id === lastSelected) ??
      selectedSeats[selectedSeats.length - 1] ??
      null
    );
  }, [lastSelected, selectedSeats]);

  const subtotal = selectedSeats.reduce((a, s) => a + s.price, 0);
  const fee = serviceFee(subtotal);
  const total = subtotal + fee;
  const maxTickets = hall.maxTickets;

  const toggleSeat = useCallback(
    (seat: Seat) => {
      if (selectedSet.has(seat.id)) {
        setSelectedIds((ids) => ids.filter((x) => x !== seat.id));
        push(t("toast.seatRemoved", { id: seat.id }));
        return;
      }
      if (seat.state === "occupied") {
        push(t("seat.occupiedToast", { id: seat.id }), "warning");
        return;
      }
      if (seat.state === "reserved") {
        push(t("seat.reservedToast", { id: seat.id }), "warning");
        return;
      }
      if (seat.state === "unavailable") {
        push(t("seat.unavailableToast", { id: seat.id }), "error");
        return;
      }
      if (selectedIds.length >= maxTickets) {
        push(t("seat.maxToast", { max: maxTickets }), "warning");
        return;
      }
      setSelectedIds((ids) => [...ids, seat.id]);
      setLastSelected(seat.id);
      push(t("toast.seatAdded", { id: seat.id }), "success");
    },
    [selectedSet, selectedIds.length, maxTickets, push, t],
  );

  const removeSeat = useCallback(
    (id: string) => {
      setSelectedIds((ids) => ids.filter((x) => x !== id));
      push(t("toast.seatRemoved", { id }));
    },
    [push, t],
  );

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
    setLastSelected(null);
    push(t("toast.cleared"));
  }, [push, t]);

  // ── Scene strings (passed into the canvas — no context there) ──
  const sceneStrings: SceneStrings = useMemo(
    () => ({
      state: (v: SeatView) => stateLabel(t, v),
      category: (c: string) => categoryLabel(t, c),
      price: (n: number) => formatPrice(n),
      position: (s: Seat) =>
        s.features.includes("aisle")
          ? t("seat.positionAisle")
          : t("seat.positionMiddle"),
    }),
    [t, formatPrice],
  );

  // ── Booking confirmation ───────────────────────────────────────
  const confirmBooking = () => {
    const booking: Booking = {
      ref: createRef(bookings, "cinema"),
      type: "cinema",
      createdAt: new Date().toISOString(),
      status: "confirmed",
      cinema: {
        cinemaId: cinema.id,
        cinemaName: cinema.name,
        cinemaNameUr: cinema.nameUr,
        hallId: hall.id,
        hallName: hall.name,
        hallNameUr: hall.nameUr,
        movieId: movie.id,
        movieTitle: movie.title,
        movieTitleUr: movie.titleUr,
        date,
        time,
        seats: selectedSeats.map((s) => ({
          id: s.id,
          label: s.label,
          category: s.category,
          price: s.price,
        })),
        subtotal,
        fee,
        total,
      },
    };
    addBooking(booking);
    setSelectedIds([]);
    setConfirmOpen(false);
    setStep("done");
    push(t("toast.bookingSaved"), "success");
  };

  const stepIndex =
    step === "configure" ? 0 : step === "seats" ? 2 : step === "review" ? 3 : 4;

  const totalSeats = hall.blocks.reduce((a, b) => a + b, 0) * hall.rows;

  // ── Configure screen ───────────────────────────────────────────
  if (step === "configure") {
    return (
      <div>
        <div className="page-head">
          <div className="container">
            <p className="eyebrow">{t("nav.cinema")}</p>
            <h1 className="page-title">{t("cinema.title")}</h1>
            <p className="page-sub">{t("cinema.subtitle")}</p>
            <ProgressSteps steps={STEPS} current={0} />
          </div>
        </div>

        <div className="container config-wrap" style={{ paddingTop: 26 }}>
          <div className="demo-banner" style={{ marginBottom: 20 }}>
            <Info size={15} />
            <span>{t("home.disclaimer")}</span>
          </div>

          <div className="config-grid">
            <section className="card config-panel">
              <h3>{t("step.experience")}</h3>
              <div className="form-grid">
                <label className="field span-2">
                  <span className="field-label">{t("cinema.cinema")}</span>
                  <select
                    className="select"
                    value={cinemaId}
                    onChange={(e) => {
                      const c = cinemas.find((x) => x.id === e.target.value)!;
                      setCinemaId(c.id);
                      setHallId(c.halls[0].id);
                      setTimeIdx((i) => Math.min(i, c.showtimes.length - 1));
                    }}
                  >
                    {cinemas.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — {c.city}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span className="field-label">{t("cinema.hall")}</span>
                  <select
                    className="select"
                    value={hall.id}
                    onChange={(e) => setHallId(e.target.value)}
                  >
                    {cinema.halls.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span className="field-label">{t("cinema.showtime")}</span>
                  <select
                    className="select"
                    value={Math.min(timeIdx, cinema.showtimes.length - 1)}
                    onChange={(e) => setTimeIdx(Number(e.target.value))}
                  >
                    {cinema.showtimes.map((s) => (
                      <option key={s} value={cinema.showtimes.indexOf(s)}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="field span-2">
                  <span className="field-label">{t("cinema.date")}</span>
                  <div
                    className="date-strip"
                    role="group"
                    aria-label={t("cinema.date")}
                  >
                    {dates.map((d, i) => (
                      <button
                        key={d.iso}
                        type="button"
                        className={`date-chip${i === dateIdx ? " active" : ""}`}
                        onClick={() => setDateIdx(i)}
                        aria-pressed={i === dateIdx}
                      >
                        <span className="dow">{d.dow}</span>
                        <span className="dnum">{d.num}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field span-2">
                  <span className="field-label">
                    {t("cinema.hallInfo", {
                      rows: hall.rows,
                      seats: totalSeats,
                      blocks: hall.blocks.length,
                    })}
                  </span>
                  <div style={{ fontSize: 13.5, color: "var(--fg-muted)" }}>
                    {cinema.address} · {t("cinema.showtime")}: {time} ·{" "}
                    {formatDate(date)}
                  </div>
                </div>
              </div>

              <hr className="divider" />
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-lg"
                  onClick={() => setStep("seats")}
                  disabled={!movie || !hall || !time}
                >
                  <Armchair size={17} />
                  {t("cinema.explore")}
                </button>
                <span
                  style={{
                    alignSelf: "center",
                    fontSize: 13,
                    color: "var(--fg-muted)",
                  }}
                >
                  {t("cinema.selectPrompt")}
                </span>
              </div>
            </section>

            <section>
              <div className="panel-head" style={{ marginBottom: 12 }}>
                <h3>{t("cinema.movie")}</h3>
                <span className="badge">
                  {movies.length} · {t("cinema.showing")}
                </span>
              </div>
              <div className="movie-list">
                {movies.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`movie-card${m.id === movieId ? " active" : ""}`}
                    onClick={() => setMovieId(m.id)}
                    aria-pressed={m.id === movieId}
                  >
                    <Poster src={m.poster} alt={m.title} title={m.title} />
                    <div className="movie-info">
                      <h4>{m.title}</h4>
                      <div className="movie-meta">
                        <span>{m.genre}</span>
                        <span className="dot">{m.duration}</span>
                        <span className="dot">{m.language}</span>
                        <span className="badge badge-outline">{m.rating}</span>
                      </div>
                      <p className="movie-syn">{m.synopsis}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  // ── Done: ticket ───────────────────────────────────────────────
  if (step === "done") {
    const last = bookings.find(
      (b) => b.type === "cinema" && b.status === "confirmed",
    );
    return (
      <div>
        <div className="page-head">
          <div className="container">
            <p className="eyebrow">{t("step.confirm")}</p>
            <h1 className="page-title">{t("booking.confirmedTitle")}</h1>
            <p className="page-sub">{t("booking.confirmedDesc")}</p>
            <ProgressSteps steps={STEPS} current={4} />
          </div>
        </div>
        <div className="container" style={{ padding: "34px 20px 60px" }}>
          {last && <CinemaTicket booking={last} printArea />}
          <div
            className="booking-actions no-print"
            style={{ justifyContent: "center", marginTop: 22 }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => window.print()}
            >
              <Ticket size={15} /> {t("booking.printTicket")}
            </button>
            {last && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => downloadCinemaTicketPdf(last)}
              >
                {t("booking.downloadPdf")}
              </button>
            )}
            <Link to="/bookings" className="btn">
              {t("booking.viewMyBookings")}
            </Link>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setStep("configure");
                setSelectedIds([]);
              }}
            >
              {t("booking.bookAnother")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Review ─────────────────────────────────────────────────────
  if (step === "review") {
    return (
      <div>
        <div className="page-head">
          <div className="container">
            <p className="eyebrow">{t("step.review")}</p>
            <h1 className="page-title">{t("booking.summary")}</h1>
            <p className="page-sub">{t("booking.demoNotice")}</p>
            <ProgressSteps steps={STEPS} current={3} />
          </div>
        </div>

        <div
          className="container"
          style={{ paddingTop: 26, paddingBottom: 60 }}
        >
          <div className="review-grid">
            <section className="card card-pad">
              <div
                style={{ display: "flex", gap: 16, alignItems: "flex-start" }}
              >
                <Poster
                  src={movie.poster}
                  alt={movie.title}
                  title={movie.title}
                />
                <div>
                  <h2
                    style={{
                      fontSize: 20,
                      fontWeight: 800,
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {movie.title}
                  </h2>
                  <div className="movie-meta" style={{ marginTop: 6 }}>
                    <span>{cinema.name}</span>
                    <span className="dot">{hall.name}</span>
                    <span className="dot">{formatDate(date)}</span>
                    <span className="dot">{time}</span>
                  </div>
                </div>
              </div>

              <hr className="divider" />

              <table className="review-table">
                <thead>
                  <tr>
                    <th>{t("common.seat")}</th>
                    <th>{t("seat.listFilterCategory")}</th>
                    <th>{t("seat.position")}</th>
                    <th className="num">{t("common.price")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {selectedSeats.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.id}</strong>
                      </td>
                      <td>{categoryLabel(t, s.category)}</td>
                      <td>
                        {s.features.includes("aisle")
                          ? t("seat.positionAisle")
                          : t("seat.positionMiddle")}
                      </td>
                      <td className="num">{formatPrice(s.price)}</td>
                      <td className="num">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => removeSeat(s.id)}
                          aria-label={t("booking.removeSeat", { id: s.id })}
                        >
                          <X size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setStep("seats")}
                >
                  <ChevronLeft size={14} /> {t("common.back")}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={clearSelection}
                >
                  <Trash2 size={14} /> {t("booking.clearAll")}
                </button>
              </div>
            </section>

            <section className="card card-pad">
              <div className="panel-head">
                <h3>{t("booking.summary")}</h3>
                <Sparkles size={15} color="var(--fg-muted)" />
              </div>
              <div style={{ marginTop: 14 }}>
                <BookingSummaryLines
                  rows={[
                    { label: t("cinema.cinema"), value: cinema.name },
                    { label: t("cinema.hall"), value: hall.name },
                    { label: t("cinema.movie"), value: movie.title },
                    {
                      label: `${t("common.date")} · ${t("common.time")}`,
                      value: `${formatDate(date, { day: "numeric", month: "short" })} · ${time}`,
                    },
                    {
                      label: t("booking.seatsLabel"),
                      value: selectedSeats.map((s) => s.id).join(", ") || "—",
                    },
                    {
                      label: t("common.subtotal"),
                      value: formatPrice(subtotal),
                    },
                    { label: t("common.fees"), value: formatPrice(fee) },
                  ]}
                  total={formatPrice(total)}
                  totalLabel={t("booking.total")}
                />
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  marginTop: 18,
                }}
              >
                <button
                  type="button"
                  className="btn btn-lg btn-block"
                  onClick={() => setConfirmOpen(true)}
                >
                  <Ticket size={16} /> {t("booking.confirmDemo")}
                </button>
                <p
                  style={{
                    fontSize: 12.5,
                    color: "var(--fg-muted)",
                    textAlign: "center",
                  }}
                >
                  {t("booking.demoNotice")}
                </p>
              </div>
            </section>
          </div>
        </div>

        <Modal
          open={confirmOpen}
          title={t("booking.confirmTitle")}
          onClose={() => setConfirmOpen(false)}
          actions={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmOpen(false)}
              >
                {t("common.cancel")}
              </button>
              <button type="button" className="btn" onClick={confirmBooking}>
                {t("booking.confirmDemo")}
              </button>
            </>
          }
        >
          <p>{t("booking.confirmBody")}</p>
          <div className="panel-section" style={{ marginTop: 14 }}>
            <BookingSummaryLines
              rows={[
                { label: movie.title, value: `${cinema.name} · ${time}` },
                {
                  label: t("booking.seatsLabel"),
                  value: selectedSeats.map((s) => s.id).join(", "),
                },
                { label: t("common.subtotal"), value: formatPrice(subtotal) },
                { label: t("common.fees"), value: formatPrice(fee) },
              ]}
              total={formatPrice(total)}
              totalLabel={t("booking.total")}
            />
          </div>
        </Modal>
      </div>
    );
  }

  // ── Seats screen ───────────────────────────────────────────────
  const sceneNode = !webgl ? (
    <div className="error-fallback">
      <div>
        <AlertTriangle size={26} style={{ margin: "0 auto 10px" }} />
        <h4>{t("seat.webglTitle")}</h4>
        <p>{t("seat.webglDesc")}</p>
        <button
          type="button"
          className="btn btn-teal btn-sm"
          style={{ marginTop: 14 }}
          onClick={() => setView("list")}
        >
          {t("common.listView")}
        </button>
      </div>
    </div>
  ) : view === "scene" ? (
    <ErrorBoundary
      fallback={
        <div className="error-fallback">
          <div>
            <h4>{t("seat.sceneError")}</h4>
            <p>{t("seat.sceneErrorDesc")}</p>
            <button
              type="button"
              className="btn btn-teal btn-sm"
              style={{ marginTop: 14 }}
              onClick={() => setView("list")}
            >
              {t("common.listView")}
            </button>
          </div>
        </div>
      }
    >
      <Suspense
        fallback={
          <div className="scene-loading">
            <Spinner dark />
            {t("common.loading")}
          </div>
        }
      >
        <CinemaScene
          hall={hall}
          seats={seats}
          selectedIds={selectedSet}
          focusSeat={focusSeat}
          strings={sceneStrings}
          theme={theme}
          quality={effectiveQuality}
          cinematicScroll={cinematicScroll}
          onToggleScroll={setCinematicScroll}
          onSelect={toggleSeat}
        />
      </Suspense>
    </ErrorBoundary>
  ) : null;

  const stepCurrent = 2;

  return (
    <div style={{ paddingBottom: 44 }}>
      <div className="container">
        <ProgressSteps steps={STEPS} current={stepCurrent} />

        {/* Context bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            marginBottom: 14,
          }}
        >
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setStep("configure")}
          >
            <ChevronLeft size={14} /> {t("cinema.backToConfig")}
          </button>
          <span className="badge">
            <Clapperboard size={12} style={{ marginInlineEnd: 5 }} />
            {movie.title}
          </span>
          <span className="badge">{cinema.name}</span>
          <span className="badge">{hall.name}</span>
          <span className="badge">
            {formatDate(date, { day: "numeric", month: "short" })} · {time}
          </span>
          <div style={{ marginInlineStart: "auto", display: "flex", gap: 8 }}>
            <div
              className="segmented"
              role="group"
              aria-label={t("common.sceneView")}
            >
              <button
                type="button"
                className={view === "scene" ? "active" : ""}
                onClick={() => setView("scene")}
              >
                {t("common.sceneView")}
              </button>
              <button
                type="button"
                className={view === "list" ? "active" : ""}
                onClick={() => setView("list")}
              >
                {t("common.listView")}
              </button>
            </div>
          </div>
        </div>

        <div className={`scene-layout${collapsed ? " panel-collapsed" : ""}`}>
          <div className="scene-main">
            {view === "list" ? (
              <div
                style={{
                  padding: 20,
                  overflowY: "auto",
                  background: "var(--bg)",
                  height: "100%",
                }}
              >
                <SeatList2D
                  seats={seats}
                  selected={selectedSet}
                  onSelect={toggleSeat}
                />
              </div>
            ) : (
              sceneNode
            )}
          </div>

          {collapsed ? (
            <div className="panel-rail">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label={t("common.expand")}
                title={t("common.expand")}
              >
                <ChevronLeft size={15} />
              </button>
              <span style={{ fontSize: 12, fontWeight: 800 }}>
                {selectedIds.length}
              </span>
            </div>
          ) : (
            <aside className="side-panel" aria-label={t("booking.summary")}>
              <div className="panel-scroll">
                <div
                  className="panel-head"
                  style={{ justifyContent: "flex-end" }}
                >
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-icon"
                    onClick={() => setCollapsed(true)}
                    aria-label={t("common.collapse")}
                    title={t("common.collapse")}
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>

                <SeatDetails
                  seat={focusSeat}
                  view={
                    focusSeat
                      ? selectedSet.has(focusSeat.id)
                        ? "selected"
                        : focusSeat.state
                      : null
                  }
                  onSelect={toggleSeat}
                  onRemove={removeSeat}
                  canSelect={
                    !!focusSeat &&
                    focusSeat.state === "available" &&
                    !selectedSet.has(focusSeat.id) &&
                    selectedIds.length < maxTickets
                  }
                />

                <div className="panel-section">
                  <div className="panel-head">
                    <h3>{t("booking.yourSelection")}</h3>
                    <span className="badge badge-teal">
                      {t("seat.selectedCount", {
                        count: selectedIds.length,
                        max: maxTickets,
                      })}
                    </span>
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <SelectedSeatPills
                      seats={selectedSeats}
                      onRemove={removeSeat}
                    />
                  </div>
                </div>

                <div className="panel-section">
                  <div className="panel-head">
                    <h3>{t("booking.summary")}</h3>
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <BookingSummaryLines
                      rows={[
                        {
                          label: `${t("common.subtotal")} (${selectedIds.length})`,
                          value: formatPrice(subtotal),
                        },
                        { label: t("common.fees"), value: formatPrice(fee) },
                      ]}
                      total={formatPrice(total)}
                      totalLabel={t("booking.total")}
                    />
                  </div>
                </div>

                <SeatLegend />
              </div>

              <div className="panel-actions">
                <div className="panel-meta">
                  <span>
                    {t("seat.selectedCount", {
                      count: selectedIds.length,
                      max: maxTickets,
                    })}
                  </span>
                  <strong>{formatPrice(total)}</strong>
                </div>
                <button
                  type="button"
                  className="btn btn-block"
                  disabled={selectedIds.length === 0}
                  onClick={() => setStep("review")}
                >
                  {t("booking.toReview")}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm btn-block"
                  disabled={selectedIds.length === 0}
                  onClick={clearSelection}
                >
                  <Trash2 size={14} /> {t("seat.clearSelection")}
                </button>
              </div>
            </aside>
          )}
        </div>

        {!webgl && view === "scene" && (
          <div className="demo-banner" style={{ marginTop: 14 }}>
            <AlertTriangle size={15} />
            <span>{t("seat.webglDesc")}</span>
          </div>
        )}
      </div>
    </div>
  );
}
