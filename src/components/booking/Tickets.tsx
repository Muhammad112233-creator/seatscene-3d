import type { Booking } from "../../types";
import { useI18n } from "../../i18n";
import { QrVisual } from "../common/Primitives";

export function CinemaTicket({
  booking,
  printArea = false,
}: {
  booking: Booking;
  printArea?: boolean;
}) {
  const { t, formatPrice, formatDate } = useI18n();
  const d = booking.cinema;
  if (!d) return null;

  return (
    <article className={`ticket${printArea ? " print-area" : ""}`}>
      <header className="ticket-head">
        <div>
          <div className="brandline">SeatScene</div>
          <div className="sub">
            {t("ticket.demoTicket")} · {t("ticket.admitOne")}
          </div>
        </div>
        <span className="demo-flag">DEMO</span>
      </header>
      <div className="ticket-body">
        <div className="ticket-title">{d.movieTitle}</div>
        <div className="ticket-sub">
          {d.cinemaName} · {d.hallName}
        </div>
        <div className="ticket-grid">
          <div className="tg-item">
            <div className="k">{t("common.date")}</div>
            <div className="v">
              {formatDate(d.date, {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </div>
          </div>
          <div className="tg-item">
            <div className="k">{t("common.time")}</div>
            <div className="v">{d.time}</div>
          </div>
          <div className="tg-item">
            <div className="k">{t("ticket.hall")}</div>
            <div className="v">{d.hallName}</div>
          </div>
          <div className="tg-item">
            <div className="k">{t("booking.total")}</div>
            <div className="v">{formatPrice(d.total)}</div>
          </div>
        </div>
        <div className="ticket-seats">
          {d.seats.map((s) => (
            <span className="seat-pill" key={s.id}>
              {t("common.seat")} {s.id} · {s.category}
            </span>
          ))}
        </div>
        <div className="ticket-foot">
          <div>
            <div
              className="k"
              style={{
                fontSize: 10.5,
                letterSpacing: "0.08em",
                color: "var(--fg-muted)",
                fontWeight: 700,
              }}
            >
              {t("booking.reference")}
            </div>
            <div className="ref-box">{booking.ref}</div>
            <div
              style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 6 }}
            >
              {t("booking.bookedOn")}{" "}
              {new Date(booking.createdAt).toLocaleDateString()}
            </div>
          </div>
          <QrVisual value={booking.ref} size={92} />
        </div>
      </div>
      <footer className="ticket-notice">{t("ticket.notReal")}</footer>
    </article>
  );
}

export function BoardingPass({
  booking,
  printArea = false,
}: {
  booking: Booking;
  printArea?: boolean;
}) {
  const { t, formatDate } = useI18n();
  const f = booking.flight;
  if (!f) return null;

  const cabinLabel =
    f.cabin === "business"
      ? t("seat.business")
      : f.cabin === "premium-economy"
        ? t("seat.premiumEconomy")
        : f.cabin === "first"
          ? t("seat.first")
          : t("seat.economy");

  return (
    <article className={`ticket boarding${printArea ? " print-area" : ""}`}>
      <div>
        <header className="ticket-head">
          <div>
            <div className="brandline">SeatScene</div>
            <div className="sub">{t("ticket.boardingPass")}</div>
          </div>
          <span className="demo-flag">DEMO</span>
        </header>
        <div className="ticket-body">
          <div className="ticket-title">{f.passengerName}</div>
          <div className="ticket-sub">{t("ticket.passenger")}</div>

          <div className="times-big">
            <div>
              <div className="t">{f.dep}</div>
              <div className="ap">
                {f.from} · {f.fromCity}
              </div>
            </div>
            <div
              style={{
                flex: 1,
                height: 1.5,
                background: "var(--border-strong)",
                position: "relative",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: -18,
                  insetInlineStart: "50%",
                  transform: "translateX(-50%)",
                  fontSize: 11,
                  color: "var(--fg-muted)",
                  background: "var(--bg-elev)",
                  padding: "0 8px",
                }}
              >
                {f.duration}
              </span>
            </div>
            <div style={{ textAlign: "end" }}>
              <div className="t">{f.arr}</div>
              <div className="ap">
                {f.to} · {f.toCity}
              </div>
            </div>
          </div>

          <div
            className="ticket-grid"
            style={{ gridTemplateColumns: "repeat(3, 1fr)" }}
          >
            <div className="tg-item">
              <div className="k">{t("ticket.flight")}</div>
              <div className="v">{f.flightNo}</div>
            </div>
            <div className="tg-item">
              <div className="k">{t("common.date")}</div>
              <div className="v">
                {formatDate(f.date, { day: "numeric", month: "short" })}
              </div>
            </div>
            <div className="tg-item">
              <div className="k">{t("ticket.cabin")}</div>
              <div className="v">{cabinLabel}</div>
            </div>
            <div className="tg-item">
              <div className="k">{t("flight.aircraft")}</div>
              <div className="v">{f.aircraft}</div>
            </div>
            <div className="tg-item">
              <div className="k">{t("flight.gate")}</div>
              <div className="v">—</div>
            </div>
            <div className="tg-item">
              <div className="k">{t("flight.terminal")}</div>
              <div className="v">—</div>
            </div>
          </div>

          <div className="ticket-seats">
            {f.seats.map((s) => (
              <span className="seat-pill" key={s.id}>
                {t("common.seat")} {s.id}
              </span>
            ))}
          </div>

          <div className="ticket-foot">
            <div>
              <div
                style={{
                  fontSize: 10.5,
                  letterSpacing: "0.08em",
                  color: "var(--fg-muted)",
                  fontWeight: 700,
                }}
              >
                {t("booking.reference")}
              </div>
              <div className="ref-box">{booking.ref}</div>
            </div>
            <div style={{ fontSize: 12, color: "var(--fg-muted)" }}>
              {f.from} → {f.to}
              {f.returnDate
                ? ` · ${t("flight.legReturn")} ${formatDate(f.returnDate, { day: "numeric", month: "short" })}`
                : ""}
            </div>
          </div>
        </div>
        <footer className="ticket-notice">{t("ticket.notReal")}</footer>
      </div>
      <aside className="boarding-stub">
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.1em",
            color: "var(--fg-muted)",
          }}
        >
          {t("ticket.seat").toUpperCase()}
        </div>
        <div className="big-seat">{f.seats.map((s) => s.id).join(" ")}</div>
        <div style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
          {cabinLabel}
        </div>
        <QrVisual value={booking.ref} size={96} />
        <div
          style={{
            fontSize: 11,
            color: "var(--fg-muted)",
            fontFamily: "ui-monospace, monospace",
          }}
        >
          {booking.ref}
        </div>
      </aside>
    </article>
  );
}
