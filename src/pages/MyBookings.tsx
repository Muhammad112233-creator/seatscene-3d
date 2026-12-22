import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Clapperboard,
  Eye,
  Plane,
  Printer,
  Ticket,
  Trash2,
  XCircle,
} from "lucide-react";
import { useI18n } from "../i18n";
import { useBookings } from "../contexts/BookingsContext";
import { useToast } from "../contexts/ToastContext";
import type { Booking } from "../types";
import { Modal } from "../components/common/Modal";
import { EmptyState } from "../components/common/Primitives";
import { CinemaTicket, BoardingPass } from "../components/booking/Tickets";
import { downloadBookingPdf } from "../services/pdfService";

export default function MyBookings() {
  const { t, formatPrice, formatDate } = useI18n();
  const { bookings, cancelBooking } = useBookings();
  const { push } = useToast();
  const [viewing, setViewing] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState<Booking | null>(null);

  const doCancel = () => {
    if (!cancelling) return;
    cancelBooking(cancelling.ref);
    setCancelling(null);
    push(t("toast.bookingCancelled"), "success");
  };

  return (
    <div>
      <div className="page-head">
        <div className="container">
          <p className="eyebrow">{t("nav.myBookings")}</p>
          <h1 className="page-title">{t("booking.myBookingsTitle")}</h1>
          <p className="page-sub">{t("booking.myBookingsDesc")}</p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 28, paddingBottom: 70 }}>
        <div className="demo-banner" style={{ marginBottom: 22 }}>
          <Ticket size={15} />
          <span>{t("booking.savedLocal")}</span>
        </div>

        {bookings.length === 0 ? (
          <EmptyState
            icon={<Ticket size={38} />}
            title={t("booking.emptyTitle")}
            desc={t("booking.emptyDesc")}
            action={
              <Link to="/cinema" className="btn">
                <Clapperboard size={15} /> {t("booking.emptyCta")}
              </Link>
            }
          />
        ) : (
          <div className="booking-list">
            {bookings.map((b) => {
              const isCinema = b.type === "cinema";
              const title = isCinema
                ? b.cinema?.movieTitle
                : `${b.flight?.from} → ${b.flight?.to}`;
              const sub = isCinema
                ? `${b.cinema?.cinemaName} · ${b.cinema?.hallName}`
                : `${b.flight?.airlineName} ${b.flight?.flightNo}`;
              const dateStr = isCinema ? b.cinema?.date : b.flight?.date;
              const timeStr = isCinema ? b.cinema?.time : b.flight?.dep;
              const seatIds = (isCinema ? b.cinema?.seats : b.flight?.seats)
                ?.map((s) => s.id)
                .join(", ");
              const total = isCinema ? b.cinema?.total : b.flight?.total;

              return (
                <article className="card booking-card" key={b.ref}>
                  <div>
                    <div className="btype">
                      {isCinema ? (
                        <Clapperboard size={13} />
                      ) : (
                        <Plane size={13} />
                      )}
                      {isCinema
                        ? t("booking.typeCinema")
                        : t("booking.typeFlight")}
                      <span className={`status-pill ${b.status}`}>
                        {b.status === "confirmed"
                          ? t("booking.statusConfirmed")
                          : t("booking.statusCancelled")}
                      </span>
                    </div>
                    <h3>{title}</h3>
                    <div className="bmeta">
                      {sub} ·{" "}
                      {dateStr
                        ? formatDate(dateStr, {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : ""}{" "}
                      · {timeStr}
                    </div>
                    <div className="bmeta">
                      <Calendar
                        size={12}
                        style={{ display: "inline", marginInlineEnd: 4 }}
                      />
                      {t("booking.seatsLabel")}: {seatIds} ·{" "}
                      <strong style={{ color: "var(--fg)" }}>
                        {formatPrice(total ?? 0)}
                      </strong>
                    </div>
                    <div className="bref">
                      {t("common.reference")}: {b.ref}
                    </div>
                  </div>

                  <div className="booking-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setViewing(b)}
                    >
                      <Eye size={14} /> {t("booking.viewBooking")}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => window.print()}
                      title={t("booking.printTicket")}
                      style={{ display: "none" }}
                    >
                      <Printer size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => downloadBookingPdf(b)}
                    >
                      {t("booking.downloadPdf")}
                    </button>
                    {b.status === "confirmed" && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setCancelling(b)}
                      >
                        <XCircle size={14} /> {t("booking.cancelBooking")}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* View booking */}
      <Modal
        open={!!viewing}
        wide
        title={
          viewing?.type === "cinema"
            ? t("ticket.demoTicket")
            : t("ticket.boardingPass")
        }
        onClose={() => setViewing(null)}
      >
        {viewing && (
          <div>
            {viewing.type === "cinema" ? (
              <CinemaTicket booking={viewing} />
            ) : (
              <BoardingPass booking={viewing} />
            )}
            <div
              className="booking-actions no-print"
              style={{ marginTop: 16, justifyContent: "center" }}
            >
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => window.print()}
              >
                <Printer size={14} /> {t("booking.printTicket")}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => downloadBookingPdf(viewing)}
              >
                {t("booking.downloadPdf")}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel confirm */}
      <Modal
        open={!!cancelling}
        title={t("booking.cancelTitle")}
        onClose={() => setCancelling(null)}
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCancelling(null)}
            >
              {t("common.no")}
            </button>
            <button type="button" className="btn btn-danger" onClick={doCancel}>
              <Trash2 size={14} /> {t("booking.cancelBooking")}
            </button>
          </>
        }
      >
        <p>{t("booking.cancelBody")}</p>
        {cancelling && (
          <p
            style={{
              marginTop: 10,
              fontFamily: "ui-monospace, monospace",
              fontWeight: 700,
              color: "var(--fg)",
            }}
          >
            {cancelling.ref}
          </p>
        )}
      </Modal>
    </div>
  );
}
