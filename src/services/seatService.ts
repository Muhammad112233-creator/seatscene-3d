import type {
  Aircraft,
  CabinClass,
  CinemaHall,
  Flight,
  Seat,
  SeatFeature,
  SeatState,
} from "../types";
import { hashKey, hashUnit } from "../utils/hash";

const ROW_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // cinema rows (no I/O)
const SEAT_LETTERS = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "J",
  "K",
  "L",
  "M",
];

const SERVICE_FEE_RATE = 0.05;

/** Distance of the first cinema row from the scene origin (shared with the 3D environment). */
export const CINEMA_FRONT_Z = 4.2;

export function serviceFee(subtotal: number): number {
  return Math.round(subtotal * SERVICE_FEE_RATE);
}

function availabilityFromHash(h: number, occupancyPermille: number): SeatState {
  const occ = Math.max(20, Math.min(930, occupancyPermille));
  if (h < occ) return "occupied";
  if (h < occ + 55) return "reserved";
  if (h > 988) return "unavailable";
  return "available";
}

// ── Cinema ────────────────────────────────────────────────────────────────

export interface CinemaSeatContext {
  hall: CinemaHall;
  showId: string;
  /** Seat ids already held by confirmed demo bookings for this show. */
  booked: Set<string>;
}

/**
 * Builds the complete seat map for one show. Availability is a deterministic
 * function of (showId, seatId) so every reload shows the same demo state.
 */
export function buildCinemaSeats({
  hall,
  showId,
  booked,
}: CinemaSeatContext): Seat[] {
  const seats: Seat[] = [];
  const totalSeats = hall.blocks.reduce((a, b) => a + b, 0);
  const blocksWidth =
    totalSeats * hall.seatWidth + (hall.blocks.length - 1) * hall.aisleWidth;
  const startX = -blocksWidth / 2;
  const showJitter = Math.round((hashUnit(showId) - 0.5) * 160); // ±8%
  const occupancy = Math.round((hall.occupancy + showJitter / 1000) * 1000);
  const frontZ = CINEMA_FRONT_Z;

  const centreBlock =
    hall.blocks.length % 2 === 1 ? Math.floor(hall.blocks.length / 2) : -1;

  for (let r = 0; r < hall.rows; r++) {
    const rowLetter = ROW_LETTERS[r] ?? `R${r + 1}`;
    let number = 0;
    let cursor = startX;

    for (let b = 0; b < hall.blocks.length; b++) {
      const blockSeats = hall.blocks[b];
      let zone: string = hall.zoneByRow[r] ?? "standard";
      const isCoupleBlock = zone === "couple" && b === centreBlock;
      if (zone === "couple" && !isCoupleBlock) zone = "premium";

      const units = isCoupleBlock ? Math.floor(blockSeats / 2) : blockSeats;
      const width = isCoupleBlock ? hall.seatWidth * 2 - 0.06 : hall.seatWidth;

      for (let s = 0; s < units; s++) {
        number += 1;
        const cx = cursor + width / 2;
        cursor += width;

        const id = `${rowLetter}${number}`;
        let category = zone;
        if (
          hall.accessibleEnds &&
          (r === 0 || r === hall.rows - 1) &&
          (b === 0 || b === hall.blocks.length - 1) &&
          (s === 0 || s === units - 1) &&
          zone === "standard"
        ) {
          category = "accessible";
        }

        const features: SeatFeature[] = [];
        const outerEdge = b === 0 ? s === 0 : false;
        const outerRight =
          b === hall.blocks.length - 1 ? s === units - 1 : false;
        const innerLeft = s === 0 && b > 0;
        const innerRight = s === units - 1 && b < hall.blocks.length - 1;
        if (outerEdge || outerRight || innerLeft || innerRight)
          features.push("aisle");

        const h = hashKey(`${showId}:${id}`);
        let state = availabilityFromHash(h, occupancy);
        if (booked.has(id)) state = "occupied";

        const price =
          hall.pricing[category as keyof typeof hall.pricing] ??
          hall.pricing.standard;
        const y = (r + 1) * hall.riser;
        const z = frontZ + r * hall.rowPitch;

        seats.push({
          id,
          row: rowLetter,
          number,
          label: `${rowLetter}${number}`,
          category,
          state,
          features,
          price,
          pos: [cx, y, z],
        });
      }

      cursor += hall.aisleWidth;
    }
  }

  return seats;
}

export function cinemaSeatCount(hall: CinemaHall): number {
  return hall.blocks.reduce((a, b) => a + b, 0) * hall.rows;
}

// ── Flights ───────────────────────────────────────────────────────────────

export interface FlightSeatContext {
  aircraft: Aircraft;
  flight: Flight;
  cabin: CabinClass;
  date: string;
  booked: Set<string>;
}

function groupLetters(abreast: number[]): string[][] {
  const out: string[][] = [];
  let idx = 0;
  for (const n of abreast) {
    const g: string[] = [];
    for (let i = 0; i < n; i++) {
      g.push(SEAT_LETTERS[idx % SEAT_LETTERS.length]);
      idx++;
    }
    out.push(g);
  }
  return out;
}

/**
 * Builds the full cabin seat map for a flight. Every class in the aircraft
 * layout is generated; seats outside `cabin` are marked unselectable by the UI.
 */
export function buildFlightSeats({
  aircraft,
  flight,
  cabin,
  date,
  booked,
}: FlightSeatContext): Seat[] {
  const seats: Seat[] = [];
  const frontGalley = 2.8;
  const rearGalley = 2.4;
  const totalRowsPitch = aircraft.classes.reduce(
    (a, c) => a + c.rows * c.pitch,
    0,
  );
  const totalLen = frontGalley + totalRowsPitch + rearGalley;
  const startZ = -totalLen / 2 + frontGalley;

  const baseOcc = 240 + Math.round(hashUnit(flight.id + date) * 300); // 240..540 permille

  let z = startZ;
  let globalRow = 0;

  for (const cls of aircraft.classes) {
    const letters = groupLetters(cls.abreast);
    const groupWidths = cls.abreast.map((n) => n * cls.seatWidth);
    const classWidth =
      groupWidths.reduce((a, b) => a + b, 0) +
      (cls.abreast.length - 1) * aircraft.aisleWidth;
    const classX0 = -classWidth / 2;

    const exitRows = new Set<number>();
    if (cls.cabin === "economy" || cls.cabin === "premium-economy") {
      if (cls.rows >= 6) {
        exitRows.add(Math.floor(cls.rows / 3));
        exitRows.add(Math.floor((cls.rows * 2) / 3));
      }
    }

    for (let r = 0; r < cls.rows; r++) {
      globalRow += 1;
      const rowStr = String(globalRow);
      let x = classX0;
      const rowZ = z + r * cls.pitch + cls.pitch / 2;

      for (let g = 0; g < cls.abreast.length; g++) {
        for (let s = 0; s < cls.abreast[g]; s++) {
          const cx = x + cls.seatWidth / 2;
          x += cls.seatWidth;
          const letter = letters[g][s];
          const id = `${rowStr}${letter}`;

          const features: SeatFeature[] = [];
          const isOuterLeft = g === 0 && s === 0;
          const isOuterRight =
            g === cls.abreast.length - 1 && s === cls.abreast[g] - 1;
          const aisleLeft = s === 0 && g > 0;
          const aisleRight =
            s === cls.abreast[g] - 1 && g < cls.abreast.length - 1;
          if (isOuterLeft || isOuterRight) features.push("window");
          if (aisleLeft || aisleRight) features.push("aisle");
          if (!features.includes("window") && !features.includes("aisle"))
            features.push("middle");

          const isExit = exitRows.has(r);
          if (isExit) features.push("extra-legroom");
          else if (cls.cabin === "business" || cls.cabin === "first")
            features.push("legroom");

          const h = hashKey(`${flight.id}:${date}:${id}`);
          let state = availabilityFromHash(h, baseOcc);
          if (booked.has(id)) state = "occupied";

          // Per-seat fare on top of the cabin fare.
          const base =
            flight.prices[cls.cabin] ?? flight.prices.economy ?? 30000;
          let price = base;
          if (cls.cabin === "economy" || cls.cabin === "premium-economy") {
            if (isExit) price = Math.round((base * 1.1) / 100) * 100;
            else if (features.includes("window"))
              price = Math.round((base * 1.03) / 100) * 100;
          }

          seats.push({
            id,
            row: rowStr,
            number: globalRow,
            label: `Row ${rowStr} · ${letter}`,
            category: cls.cabin,
            cabin: cls.cabin,
            state,
            features,
            price,
            pos: [cx, 0.06, rowZ],
          });
        }
        if (g < cls.abreast.length - 1) x += aircraft.aisleWidth;
      }
      // x resets for the next row
    }

    z += cls.rows * cls.pitch;
  }

  // Cabin length used by the environment renderer too.
  (seats as Seat[] & { __cabinLength?: number }).__cabinLength = totalLen;
  return seats;
}

export function cabinLength(aircraft: Aircraft): number {
  const frontGalley = 2.8;
  const rearGalley = 2.4;
  const pitch = aircraft.classes.reduce((a, c) => a + c.rows * c.pitch, 0);
  return frontGalley + pitch + rearGalley;
}

/** Class bands in z-space so the camera presets and dividers can be placed. */
export function cabinBands(
  aircraft: Aircraft,
): { cabin: CabinClass; fromZ: number; toZ: number; midZ: number }[] {
  const total = cabinLength(aircraft);
  let z = -total / 2 + 2.8;
  return aircraft.classes.map((cls) => {
    const len = cls.rows * cls.pitch;
    const band = {
      cabin: cls.cabin,
      fromZ: z,
      toZ: z + len,
      midZ: z + len / 2,
    };
    z += len;
    return band;
  });
}
