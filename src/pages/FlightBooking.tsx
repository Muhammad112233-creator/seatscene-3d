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
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Plane,
  Search,
  Sparkles,
  Ticket,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useI18n } from "../i18n";
import { useSettings } from "../contexts/SettingsContext";
import { useBookings } from "../contexts/BookingsContext";
import { useToast } from "../contexts/ToastContext";
import { useWebGLSupport } from "../hooks/useEnvironment";
import {
  airports,
  getAircraft,
  getAirline,
  getAirport,
  searchFlights,
} from "../data";
import type {
  Booking,
  CabinClass,
  Flight,
  FlightStep,
  Seat,
  SeatView,
} from "../types";
import { buildFlightSeats, serviceFee } from "../services/seatService";
import {
  createRef,
  loadSelection,
  saveSelection,
} from "../services/bookingService";
import { downloadBoardingPassPdf } from "../services/pdfService";
import { ProgressSteps } from "../components/common/ProgressSteps";
import { ErrorBoundary, Spinner } from "../components/common/Primitives";
import { Modal } from "../components/common/Modal";
import {
  BookingSummaryLines,
  SeatDetails,
  SeatLegend,
  SelectedSeatPills,
  stateLabel,
} from "../components/booking/Panels";
import { FlightCard } from "../components/booking/FlightCard";
import { SeatList2D } from "../components/seat-selection/SeatList2D";
import { BoardingPass } from "../components/booking/Tickets";
import type { SceneStrings } from "../scenes/cinema/CinemaSeats";

const AircraftScene = lazy(() =>
  import("../scenes/aircraft/AircraftScene").then((m) => ({
    default: m.AircraftScene,
  })),
);

const STEPS = [
  { key: "step.search" as const },
  { key: "step.experience" as const },
  { key: "step.seats" as const },
  { key: "step.review" as const },
  { key: "step.confirm" as const },
];

const CABIN_OPTIONS: {
  id: CabinClass;
  labelKey:
    | "seat.economy"
    | "seat.premiumEconomy"
    | "seat.business"
    | "seat.first";
}[] = [
  { id: "economy", labelKey: "seat.economy" },
  { id: "premium-economy", labelKey: "seat.premiumEconomy" },
  { id: "business", labelKey: "seat.business" },
  { id: "first", labelKey: "seat.first" },
];

function isoDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function FlightBooking() {
  const { t, formatPrice, formatDate } = useI18n();
  const { theme, effectiveQuality } = useSettings();
  const { bookings, addBooking } = useBookings();
  const { push } = useToast();
  const webgl = useWebGLSupport();

  // ── Search state ───────────────────────────────────────────────
  const [trip, setTrip] = useState<"one" | "round">("one");
  const [from, setFrom] = useState("LHE");
  const [to, setTo] = useState("DXB");
  const [depDate, setDepDate] = useState(isoDate(1));
  const [retDate, setRetDate] = useState(isoDate(8));
  const [pax, setPax] = useState(1);
  const [cabin, setCabin] = useState<CabinClass>("economy");
  const [searched, setSearched] = useState(false);

  const [step, setStep] = useState<FlightStep>("search");
  const [selectedFlight, setSelectedFlight] = useState<Flight | null>(null);
  const [view, setView] = useState<"scene" | "list">("scene");
  const [collapsed, setCollapsed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [passengerName, setPassengerName] = useState("");
  const [lastSelected, setLastSelected] = useState<string | null>(null);

  const results = useMemo(
    () => (searched ? searchFlights(from, to, cabin) : []),
    [searched, from, to, cabin],
  );

  const aircraft = selectedFlight
    ? getAircraft(selectedFlight.aircraft)
    : undefined;
  const airline = selectedFlight
    ? getAirline(selectedFlight.airline)
    : undefined;
  const cabinLabel = (c: CabinClass) =>
    t(CABIN_OPTIONS.find((o) => o.id === c)?.labelKey ?? "seat.economy");

  // ── Seats ──────────────────────────────────────────────────────
  const flightKey = selectedFlight
    ? `flight.${selectedFlight.id}.${depDate}.${cabin}`
    : "";
  const booked = useMemo(() => {
    const set = new Set<string>();
    if (!selectedFlight) return set;
    for (const b of bookings) {
      if (b.type !== "flight" || b.status !== "confirmed" || !b.flight)
        continue;
      if (b.flight.flightNo !== selectedFlight.id || b.flight.date !== depDate)
        continue;
      for (const s of b.flight.seats) set.add(s.id);
    }
    return set;
  }, [bookings, selectedFlight, depDate]);

  const seats = useMemo(() => {
    if (!selectedFlight || !aircraft) return [];
    return buildFlightSeats({
      aircraft,
      flight: selectedFlight,
      cabin,
      date: depDate,
      booked,
    });
  }, [selectedFlight, aircraft, cabin, depDate, booked]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const keyRef = useRef(flightKey);

  useEffect(() => {
    if (keyRef.current !== flightKey) {
      keyRef.current = flightKey;
      setSelectedIds(flightKey ? loadSelection(flightKey) : []);
      setLastSelected(null);
    }
  }, [flightKey]);

  useEffect(() => {
    if (!flightKey || keyRef.current !== flightKey) return;
    try {
      saveSelection(flightKey, selectedIds);
    } catch {
      /* ignore */
    }
  }, [selectedIds, flightKey]);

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

  const toggleSeat = useCallback(
    (seat: Seat) => {
      if (seat.cabin && seat.cabin !== cabin) {
        push(t("seat.otherCabin"), "warning");
        return;
      }
      if (selectedSet.has(seat.id)) {
        setSelectedIds((ids) => ids.filter((x) => x !== seat.id));
        push(t("toast.seatRemoved", { id: seat.id }));
        return;
      }
      if (seat.state !== "available") {
        push(
          seat.state === "occupied"
            ? t("seat.occupiedToast", { id: seat.id })
            : seat.state === "reserved"
              ? t("seat.reservedToast", { id: seat.id })
              : t("seat.unavailableToast", { id: seat.id }),
          "warning",
        );
        return;
      }
      if (selectedIds.length >= pax) {
        push(t("seat.maxToast", { max: pax }), "warning");
        return;
      }
      setSelectedIds((ids) => [...ids, seat.id]);
      setLastSelected(seat.id);
      push(t("toast.seatAdded", { id: seat.id }), "success");
    },
    [cabin, selectedSet, selectedIds.length, pax, push, t],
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

  const sceneStrings: SceneStrings = useMemo(
    () => ({
      state: (v: SeatView) => stateLabel(t, v),
      category: (c: string) => cabinLabel(c as CabinClass),
      price: (n: number) => formatPrice(n),
      position: (s: Seat) =>
        s.features.includes("window")
          ? t("seat.positionWindow")
          : s.features.includes("aisle")
            ? t("seat.positionAisle")
            : t("seat.positionMiddle"),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, formatPrice],
  );

  const runSearch = () => {
    if (from === to) {
      push(t("error.sameAirports"), "error");
      return;
    }
    if (!depDate || (trip === "round" && !retDate)) {
      push(t("error.dates"), "error");
      return;
    }
    setSearched(true);
    setStep("results");
  };

  const chooseFlight = (f: Flight) => {
    setSelectedFlight(f);
    setStep("seats");
  };

  const confirmBooking = () => {
    if (!selectedFlight || !aircraft || !airline) return;
    const origin = getAirport(selectedFlight.from);
    const dest = getAirport(selectedFlight.to);
    const booking: Booking = {
      ref: createRef(bookings, "flight"),
      type: "flight",
      createdAt: new Date().toISOString(),
      status: "confirmed",
      flight: {
        airlineName: airline.name,
        airlineNameUr: airline.nameUr,
        flightNo: selectedFlight.id,
        from: selectedFlight.from,
        to: selectedFlight.to,
        fromCity: origin?.city ?? selectedFlight.from,
        toCity: dest?.city ?? selectedFlight.to,
        date: depDate,
        returnDate: trip === "round" ? retDate : undefined,
        dep: selectedFlight.dep,
        arr: selectedFlight.arr,
        duration: selectedFlight.duration,
        aircraft: aircraft.name,
        cabin,
        passengers: pax,
        passengerName: passengerName.trim() || "Demo Passenger",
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

  // ── Search screen ──────────────────────────────────────────────
  if (step === "search" || step === "results") {
    return (
      <div>
        <div className="page-head">
          <div className="container">
            <p className="eyebrow">{t("nav.flights")}</p>
            <h1 className="page-title">{t("flight.title")}</h1>
            <p className="page-sub">{t("flight.subtitle")}</p>
            <ProgressSteps steps={STEPS} current={step === "search" ? 0 : 1} />
          </div>
        </div>

        <div
          className="container"
          style={{ paddingTop: 26, paddingBottom: 60 }}
        >
          <div className="demo-banner" style={{ marginBottom: 20 }}>
            <Info size={15} />
            <span>{t("home.disclaimer")}</span>
          </div>

          <section className="card search-panel">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                marginBottom: 16,
              }}
            >
              <h2 style={{ fontSize: 16.5, fontWeight: 800 }}>
                {t("flight.searchTitle")}
              </h2>
              <div
                className="segmented"
                role="group"
                aria-label={t("flight.tripType")}
              >
                <button
                  type="button"
                  className={trip === "one" ? "active" : ""}
                  onClick={() => setTrip("one")}
                >
                  {t("common.oneWay")}
                </button>
                <button
                  type="button"
                  className={trip === "round" ? "active" : ""}
                  onClick={() => setTrip("round")}
                >
                  {t("common.roundTrip")}
                </button>
              </div>
            </div>

            <div className="search-grid">
              <label className="field">
                <span className="field-label">{t("common.from")}</span>
                <select
                  className="select"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                >
                  {airports.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.city} ({a.code})
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field-label">{t("common.to")}</span>
                <select
                  className="select"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                >
                  {airports.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.city} ({a.code})
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field-label">{t("flight.departDate")}</span>
                <input
                  className="input"
                  type="date"
                  value={depDate}
                  onChange={(e) => setDepDate(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">{t("flight.returnDate")}</span>
                <input
                  className="input"
                  type="date"
                  value={trip === "round" ? retDate : ""}
                  disabled={trip !== "round"}
                  onChange={(e) => setRetDate(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">{t("flight.passengers")}</span>
                <select
                  className="select"
                  value={pax}
                  onChange={(e) => setPax(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field-label">{t("flight.cabinClass")}</span>
                <select
                  className="select"
                  value={cabin}
                  onChange={(e) => setCabin(e.target.value as CabinClass)}
                >
                  {CABIN_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {t(o.labelKey)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="search-actions">
              <button type="button" className="btn btn-lg" onClick={runSearch}>
                <Search size={16} /> {t("flight.searchBtn")}
              </button>
              <span style={{ fontSize: 13, color: "var(--fg-muted)" }}>
                {from} ({getAirport(from)?.city}) → {to} ({getAirport(to)?.city}
                ) ·{" "}
                {formatDate(depDate, {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
          </section>

          {step === "results" && (
            <section style={{ marginTop: 30 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <h2
                  style={{
                    fontSize: 19,
                    fontWeight: 800,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {t("flight.resultsTitle")}
                </h2>
                <span style={{ fontSize: 13.5, color: "var(--fg-muted)" }}>
                  {t("flight.resultsCount", {
                    count: results.length,
                    route: `${from} → ${to}`,
                  })}
                </span>
              </div>

              {results.length === 0 ? (
                <div className="empty-state" style={{ marginTop: 18 }}>
                  <Plane
                    size={34}
                    style={{ margin: "0 auto 12px", color: "var(--fg-faint)" }}
                  />
                  <h3>{t("flight.noResults")}</h3>
                  <p>{t("flight.noResultsDesc")}</p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setStep("search")}
                  >
                    <ArrowLeftRight size={15} /> {t("common.back")}
                  </button>
                </div>
              ) : (
                <div className="flight-list">
                  {results.map((f) => (
                    <FlightCard
                      key={f.id}
                      flight={f}
                      airline={getAirline(f.airline)!}
                      cabin={cabin}
                      cabinLabel={cabinLabel(cabin)}
                      onSelect={chooseFlight}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    );
  }

  // ── Done: boarding pass ────────────────────────────────────────
  if (step === "done") {
    const last = bookings.find(
      (b) => b.type === "flight" && b.status === "confirmed",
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
          {last && <BoardingPass booking={last} printArea />}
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
                onClick={() => downloadBoardingPassPdf(last)}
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
                setStep("search");
                setSelectedFlight(null);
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
  if (step === "review" && selectedFlight && airline) {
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
              <div className="airline-cell" style={{ marginBottom: 16 }}>
                <span
                  className="airline-dot"
                  style={{ background: airline.color }}
                >
                  {airline.code}
                </span>
                <div>
                  <div className="an">{airline.name}</div>
                  <div className="af">
                    {selectedFlight.id} · {selectedFlight.from} →{" "}
                    {selectedFlight.to} · {selectedFlight.duration}
                  </div>
                </div>
              </div>

              <div className="ticket-grid" style={{ marginTop: 0 }}>
                <div className="tg-item">
                  <div className="k">{t("common.departure")}</div>
                  <div className="v">{selectedFlight.dep}</div>
                </div>
                <div className="tg-item">
                  <div className="k">{t("common.arrival")}</div>
                  <div className="v">{selectedFlight.arr}</div>
                </div>
                <div className="tg-item">
                  <div className="k">{t("flight.departDate")}</div>
                  <div className="v">
                    {formatDate(depDate, { day: "numeric", month: "short" })}
                  </div>
                </div>
                <div className="tg-item">
                  <div className="k">{t("flight.cabinClass")}</div>
                  <div className="v">{cabinLabel(cabin)}</div>
                </div>
              </div>

              <hr className="divider" />

              <table className="review-table">
                <thead>
                  <tr>
                    <th>{t("common.seat")}</th>
                    <th>{t("seat.position")}</th>
                    <th>{t("common.status")}</th>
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
                      <td>
                        {s.features.includes("window")
                          ? t("seat.window")
                          : s.features.includes("aisle")
                            ? t("seat.aisle")
                            : t("seat.middle")}
                        {s.features.includes("extra-legroom")
                          ? ` · ${t("seat.extraLegroom")}`
                          : ""}
                      </td>
                      <td>{stateLabel(t, "selected")}</td>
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

              <label className="field" style={{ marginTop: 16 }}>
                <span className="field-label">{t("flight.passengerName")}</span>
                <input
                  className="input"
                  value={passengerName}
                  placeholder={t("flight.passengerNamePlaceholder")}
                  onChange={(e) => setPassengerName(e.target.value)}
                />
              </label>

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
                    {
                      label: t("ticket.flight"),
                      value: `${airline.name} ${selectedFlight.id}`,
                    },
                    {
                      label: t("common.from") + " → " + t("common.to"),
                      value: `${selectedFlight.from} → ${selectedFlight.to}`,
                    },
                    {
                      label: t("flight.departDate"),
                      value: formatDate(depDate, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      }),
                    },
                    { label: t("flight.passengers"), value: `${pax}` },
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
                  <CheckCircle2 size={16} /> {t("booking.confirmDemo")}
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
                {
                  label: t("ticket.flight"),
                  value: `${selectedFlight.id} · ${cabinLabel(cabin)}`,
                },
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
  if (step === "seats" && selectedFlight && aircraft) {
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
          <AircraftScene
            aircraft={aircraft}
            seats={seats}
            selectedIds={selectedSet}
            focusSeat={focusSeat}
            activeCabin={cabin}
            theme={theme}
            quality={effectiveQuality}
            onSelect={toggleSeat}
          />
        </Suspense>
      </ErrorBoundary>
    ) : null;

    return (
      <div style={{ paddingBottom: 44 }}>
        <div className="container">
          <ProgressSteps steps={STEPS} current={2} />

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
              onClick={() => {
                setStep("results");
                setSelectedIds([]);
              }}
            >
              <ChevronLeft size={14} /> {t("flight.backResults")}
            </button>
            <span className="badge">
              <Plane size={12} style={{ marginInlineEnd: 5 }} />
              {selectedFlight.id}
            </span>
            <span className="badge">{airline?.name}</span>
            <span className="badge">
              {selectedFlight.from} → {selectedFlight.to}
            </span>
            <span className="badge">
              {formatDate(depDate, { day: "numeric", month: "short" })}
            </span>
            <span className="badge badge-gold">{cabinLabel(cabin)}</span>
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
                    filterableCategories={[cabin]}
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
                      selectedIds.length < pax &&
                      focusSeat.cabin === cabin
                    }
                  />

                  <div className="panel-section">
                    <div className="panel-head">
                      <h3>{t("booking.yourSelection")}</h3>
                      <span className="badge badge-teal">
                        {t("seat.selectedCount", {
                          count: selectedIds.length,
                          max: pax,
                        })}
                      </span>
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <SelectedSeatPills
                        seats={selectedSeats}
                        onRemove={removeSeat}
                      />
                    </div>
                    <p
                      style={{
                        fontSize: 12.5,
                        color: "var(--fg-muted)",
                        marginTop: 8,
                      }}
                    >
                      <User size={12} style={{ marginInlineEnd: 4 }} />
                      {t("flight.seatNote", { max: pax })}{" "}
                      {t("flight.cabinNote")}
                    </p>
                  </div>

                  <div className="panel-section">
                    <div className="panel-head">
                      <h3>{t("booking.summary")}</h3>
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <BookingSummaryLines
                        rows={[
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
                  </div>

                  <SeatLegend showPremium={false} showOtherCabin />
                </div>

                <div className="panel-actions">
                  <div className="panel-meta">
                    <span>
                      {t("seat.selectedCount", {
                        count: selectedIds.length,
                        max: pax,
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

          <div
            style={{
              display: "flex",
              gap: 14,
              marginTop: 14,
              flexWrap: "wrap",
            }}
          >
            <span className="badge">
              <Calendar size={12} style={{ marginInlineEnd: 5 }} />
              {formatDate(depDate, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </span>
            <span className="badge">{selectedFlight.duration}</span>
            <span className="badge">{aircraft.name}</span>
            {trip === "round" && (
              <span className="badge">
                {t("flight.legReturn")}:{" "}
                {formatDate(retDate, { day: "numeric", month: "short" })}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Safety fallback — inconsistent state (e.g. refresh mid-flow).
  return (
    <div className="container" style={{ padding: "60px 20px" }}>
      <div className="empty-state">
        <Plane
          size={34}
          style={{ margin: "0 auto 12px", color: "var(--fg-faint)" }}
        />
        <h3>{t("error.generic")}</h3>
        <p>{t("flight.searchTitle")}</p>
        <button type="button" className="btn" onClick={() => setStep("search")}>
          {t("common.back")}
        </button>
      </div>
    </div>
  );
}
