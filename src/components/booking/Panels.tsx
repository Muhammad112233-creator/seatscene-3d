import { useMemo } from "react";
import type { CabinClass, CinemaCategory, Seat, SeatView } from "../../types";
import { useI18n } from "../../i18n";
import { X } from "lucide-react";

// ── Legend ────────────────────────────────────────────────────────────────

const SWATCH: Record<string, string> = {
  available: "var(--green)",
  selected: "var(--teal)",
  occupied: "var(--gray-seat)",
  reserved: "var(--amber)",
  unavailable: "var(--red)",
  premium: "var(--gold)",
};

export function SeatLegend({
  showPremium = true,
  showOtherCabin = false,
}: {
  showPremium?: boolean;
  showOtherCabin?: boolean;
}) {
  const { t } = useI18n();
  const items: { key: string; label: string; color: string }[] = [
    { key: "available", label: t("seat.available"), color: SWATCH.available },
    { key: "selected", label: t("seat.selected"), color: SWATCH.selected },
    { key: "occupied", label: t("seat.occupied"), color: SWATCH.occupied },
    { key: "reserved", label: t("seat.reserved"), color: SWATCH.reserved },
    {
      key: "unavailable",
      label: t("seat.unavailable"),
      color: SWATCH.unavailable,
    },
  ];
  if (showPremium)
    items.push({
      key: "premium",
      label: t("seat.premium"),
      color: SWATCH.premium,
    });

  return (
    <div className="legend" aria-label={t("seat.legend")}>
      <div className="panel-head">
        <h3>{t("seat.legend")}</h3>
      </div>
      {items.map((it) => (
        <div className="legend-item" key={it.key}>
          <span
            className="legend-swatch"
            style={{ background: it.color }}
            aria-hidden
          />
          <span>{it.label}</span>
        </div>
      ))}
      {showOtherCabin && (
        <div className="legend-item">
          <span
            className="legend-swatch"
            style={{ background: "var(--border-strong)" }}
            aria-hidden
          />
          <span style={{ color: "var(--fg-muted)" }}>
            {t("flight.cabinNote")}
          </span>
        </div>
      )}
    </div>
  );
}

// ── Seat details panel ────────────────────────────────────────────────────

function stateBadge(view: SeatView) {
  switch (view) {
    case "selected":
      return <span className="badge badge-teal">{/* label below */}</span>;
    default:
      return null;
  }
}

const STATE_CLASS: Record<SeatView, string> = {
  available: "badge-green",
  selected: "badge-teal",
  occupied: "badge-gray",
  reserved: "badge-amber",
  unavailable: "badge-red",
};

const CATEGORY_KEYS: Record<
  string,
  | "seat.standard"
  | "seat.premium"
  | "seat.vip"
  | "seat.recliner"
  | "seat.couple"
  | "seat.accessible"
  | "seat.economy"
  | "seat.premiumEconomy"
  | "seat.business"
  | "seat.first"
> = {
  standard: "seat.standard",
  premium: "seat.premium",
  vip: "seat.vip",
  recliner: "seat.recliner",
  couple: "seat.couple",
  accessible: "seat.accessible",
  economy: "seat.economy",
  "premium-economy": "seat.premiumEconomy",
  business: "seat.business",
  first: "seat.first",
};

const FEATURE_KEYS = {
  window: "seat.window",
  aisle: "seat.aisle",
  middle: "seat.middle",
  legroom: "seat.legroom",
  "extra-legroom": "seat.extraLegroom",
} as const;

export function categoryLabel(
  t: ReturnType<typeof useI18n>["t"],
  category: string,
): string {
  const key = CATEGORY_KEYS[category];
  return key ? t(key) : category;
}

export function stateLabel(
  t: ReturnType<typeof useI18n>["t"],
  view: SeatView,
): string {
  switch (view) {
    case "available":
      return t("seat.available");
    case "selected":
      return t("seat.selected");
    case "occupied":
      return t("seat.occupied");
    case "reserved":
      return t("seat.reserved");
    default:
      return t("seat.unavailable");
  }
}

export function featureLabel(
  t: ReturnType<typeof useI18n>["t"],
  f: string,
): string {
  const key = FEATURE_KEYS[f as keyof typeof FEATURE_KEYS];
  return key ? t(key) : f;
}

export function SeatDetails({
  seat,
  view,
  onSelect,
  onRemove,
  canSelect,
  selectLabel,
}: {
  seat: Seat | null;
  view: SeatView | null;
  onSelect: (seat: Seat) => void;
  onRemove: (id: string) => void;
  canSelect: boolean;
  selectLabel?: string;
}) {
  const { t, formatPrice } = useI18n();

  if (!seat || !view) {
    return (
      <div className="panel-section">
        <div className="panel-head">
          <h3>{t("seat.detailsTitle")}</h3>
        </div>
        <p className="seat-detail-empty">{t("seat.noDetails")}</p>
      </div>
    );
  }

  const position = seat.features.includes("window")
    ? t("seat.positionWindow")
    : seat.features.includes("aisle")
      ? t("seat.positionAisle")
      : t("seat.positionMiddle");

  return (
    <div className="panel-section">
      <div className="panel-head">
        <h3>{t("seat.detailsTitle")}</h3>
        <span className={`badge ${STATE_CLASS[view]}`}>
          {stateLabel(t, view)}
        </span>
      </div>
      <div className="seat-detail-head">
        <span className="seat-detail-id">{seat.id}</span>
        <span className="badge badge-gold">
          {categoryLabel(t, seat.category)}
        </span>
      </div>
      <div className="detail-rows">
        <div className="detail-row">
          <span className="k">{t("common.row")}</span>
          <span className="v">{seat.row}</span>
        </div>
        <div className="detail-row">
          <span className="k">{t("seat.position")}</span>
          <span className="v">{position}</span>
        </div>
        <div className="detail-row">
          <span className="k">{t("common.price")}</span>
          <span className="v">{formatPrice(seat.price)}</span>
        </div>
        {seat.features.length > 0 && (
          <div className="feature-tags">
            {seat.features.map((f) => (
              <span key={f} className="badge badge-outline">
                {featureLabel(t, f)}
              </span>
            ))}
          </div>
        )}
      </div>
      <div style={{ marginTop: 14, display: "flex", gap: 9 }}>
        {view === "selected" ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm btn-block"
            onClick={() => onRemove(seat.id)}
          >
            <X size={14} /> {t("seat.removeSeat")}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-teal btn-sm btn-block"
            disabled={!canSelect}
            onClick={() => onSelect(seat)}
          >
            {selectLabel ?? t("seat.selectSeat")}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Booking summary block ────────────────────────────────────────────────

export function BookingSummaryLines({
  rows,
  total,
  totalLabel,
}: {
  rows: { label: string; value: string; muted?: boolean }[];
  total: string;
  totalLabel: string;
}) {
  const { t } = useI18n();
  return (
    <div>
      <div className="summary-lines">
        {rows.map((r, i) => (
          <div className="summary-line" key={i}>
            <span className={r.muted ? "muted" : ""}>{r.label}</span>
            <span>{r.value}</span>
          </div>
        ))}
      </div>
      <div className="summary-total" style={{ marginTop: 10 }}>
        <span>{totalLabel}</span>
        <span className="amount">{total}</span>
      </div>
      <p style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 8 }}>
        {t("booking.demoNotice")}
      </p>
    </div>
  );
}

export function SelectedSeatPills({
  seats,
  onRemove,
}: {
  seats: Seat[];
  onRemove: (id: string) => void;
}) {
  const { t, formatPrice } = useI18n();
  if (seats.length === 0) {
    return (
      <p style={{ fontSize: 13.5, color: "var(--fg-muted)" }}>
        {t("seat.noneSelected")}
      </p>
    );
  }
  return (
    <div className="selected-seat-list">
      {seats.map((s) => (
        <span className="seat-pill" key={s.id}>
          {s.id} · {formatPrice(s.price)}
          <button
            type="button"
            onClick={() => onRemove(s.id)}
            aria-label={t("booking.removeSeat", { id: s.id })}
          >
            <X size={12} />
          </button>
        </span>
      ))}
    </div>
  );
}

export function useCategoryName() {
  const { t } = useI18n();
  return useMemo(() => (c: string) => categoryLabel(t, c), [t]);
}

export type { CabinClass, CinemaCategory };
