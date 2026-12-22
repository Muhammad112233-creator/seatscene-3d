import { useMemo, useState } from "react";
import type { Seat, SeatView } from "../../types";
import { useI18n } from "../../i18n";
import { categoryLabel, stateLabel } from "../booking/Panels";

interface Props {
  seats: Seat[];
  selected: Set<string>;
  onSelect: (seat: Seat) => void;
  /** Extra filter: only these categories are selectable (e.g. cabin class). */
  filterableCategories?: string[];
  showPrice?: boolean;
}

/**
 * Accessible 2D seat list — the full booking flow works without the 3D scene.
 */
export function SeatList2D({
  seats,
  selected,
  onSelect,
  filterableCategories,
  showPrice = true,
}: Props) {
  const { t, formatPrice } = useI18n();
  const [cat, setCat] = useState("all");
  const [state, setState] = useState("all");

  const categories = useMemo(() => {
    const set = new Set(seats.map((s) => s.category));
    return Array.from(set);
  }, [seats]);

  const view = (s: Seat): SeatView =>
    selected.has(s.id) ? "selected" : s.state;

  const filtered = seats.filter((s) => {
    if (cat !== "all" && s.category !== cat) return false;
    if (state !== "all" && view(s) !== state) return false;
    return true;
  });

  return (
    <div className="seatlist-wrap">
      <p style={{ fontSize: 13.5, color: "var(--fg-muted)" }}>
        {t("seat.listHint")}
      </p>

      <div className="seatlist-controls">
        <label className="field">
          <span className="field-label">{t("seat.listFilterCategory")}</span>
          <select
            className="select"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
          >
            <option value="all">{t("common.all")}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {categoryLabel(t, c)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">{t("seat.listFilterState")}</span>
          <select
            className="select"
            value={state}
            onChange={(e) => setState(e.target.value)}
          >
            <option value="all">{t("common.all")}</option>
            <option value="available">{t("seat.available")}</option>
            <option value="selected">{t("seat.selected")}</option>
            <option value="occupied">{t("seat.occupied")}</option>
            <option value="reserved">{t("seat.reserved")}</option>
            <option value="unavailable">{t("seat.unavailable")}</option>
          </select>
        </label>
        <span
          style={{ fontSize: 13, color: "var(--fg-muted)", paddingBottom: 9 }}
        >
          {filtered.length} / {seats.length}
        </span>
      </div>

      <div className="seat-legend-row">
        {(
          [
            "available",
            "selected",
            "occupied",
            "reserved",
            "unavailable",
          ] as SeatView[]
        ).map((v) => (
          <span
            key={v}
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <span
              className="legend-swatch"
              style={{
                background:
                  v === "available"
                    ? "var(--green)"
                    : v === "selected"
                      ? "var(--teal)"
                      : v === "occupied"
                        ? "var(--gray-seat)"
                        : v === "reserved"
                          ? "var(--amber)"
                          : "var(--red)",
              }}
            />
            {stateLabel(t, v)}
          </span>
        ))}
      </div>

      <div className="seatlist" role="list">
        {filtered.map((s) => {
          const v = view(s);
          const enabled =
            (filterableCategories
              ? filterableCategories.includes(s.category)
              : true) &&
            (s.state === "available" || selected.has(s.id));
          return (
            <button
              key={s.id}
              type="button"
              role="listitem"
              className={`seat-cell st-${v}`}
              disabled={!enabled}
              onClick={() => onSelect(s)}
              aria-pressed={selected.has(s.id)}
              aria-label={`${s.id}, ${categoryLabel(t, s.category)}, ${stateLabel(t, v)}${showPrice ? `, ${formatPrice(s.price)}` : ""}`}
            >
              <span className="sid">{s.id}</span>
              <span className="sstate">{stateLabel(t, v)}</span>
              {showPrice && (
                <span className="sprice">{formatPrice(s.price)}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
