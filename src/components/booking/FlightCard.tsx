import { Clock, Plane, Luggage } from "lucide-react";
import type { Airline, Flight } from "../../types";
import { useI18n } from "../../i18n";

interface Props {
  flight: Flight;
  airline: Airline;
  cabin: string;
  cabinLabel: string;
  onSelect: (flight: Flight) => void;
}

export function FlightCard({
  flight,
  airline,
  cabin,
  cabinLabel,
  onSelect,
}: Props) {
  const { t, formatPrice } = useI18n();
  const price = (flight.prices as Record<string, number | undefined>)[cabin];

  return (
    <article className="card flight-card">
      <div className="airline-cell">
        <span
          className="airline-dot"
          style={{ background: airline.color }}
          aria-hidden
        >
          {airline.code}
        </span>
        <div>
          <div className="an">{airline.name}</div>
          <div className="af">
            {flight.id} · {cabinLabel}
          </div>
        </div>
      </div>

      <div>
        <div className="flight-times">
          <div>
            <div className="t">{flight.dep}</div>
            <div className="ap">{flight.from}</div>
          </div>
          <div className="route-line">
            <span className="dur">{flight.duration}</span>
            <Plane size={14} className="plane" aria-hidden />
          </div>
          <div style={{ textAlign: "end" }}>
            <div className="t">{flight.arr}</div>
            <div className="ap">{flight.to}</div>
          </div>
        </div>
        <div className="flight-meta">
          <span className="badge badge-outline">
            <Luggage size={12} style={{ marginInlineEnd: 4 }} />
            {flight.aircraft}
          </span>
          <span className="badge badge-outline">
            <Clock size={12} style={{ marginInlineEnd: 4 }} />
            {flight.duration}
          </span>
          <span className="badge badge-outline">{cabinLabel}</span>
        </div>
      </div>

      <div className="flight-price-cell">
        <div style={{ textAlign: "end" }}>
          <div className="price-label">{t("flight.priceFrom")}</div>
          <div className="price-value">
            {price !== undefined ? formatPrice(price) : "—"}
            <small> / {t("common.seat")}</small>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-teal"
          onClick={() => onSelect(flight)}
        >
          {t("flight.selectFlight")}
        </button>
      </div>
    </article>
  );
}
