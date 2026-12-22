// ── SeatScene shared types ────────────────────────────────────────────────
export type Lang = "en" | "ur";
export type ThemeMode = "light" | "dark";
export type QualitySetting = "auto" | "high" | "low";
export type EffectiveQuality = "high" | "medium" | "low";

/** Base availability of a seat (selection is a UI overlay on top). */
export type SeatState = "available" | "occupied" | "reserved" | "unavailable";

/** Rendered state including the user's own selection. */
export type SeatView = SeatState | "selected";

export type CinemaCategory =
  | "standard"
  | "premium"
  | "vip"
  | "recliner"
  | "couple"
  | "accessible";

export type CabinClass = "economy" | "premium-economy" | "business" | "first";

export type SeatFeature =
  | "window"
  | "aisle"
  | "middle"
  | "legroom"
  | "extra-legroom";

export interface Seat {
  id: string; // e.g. "12A"
  row: string; // row label, e.g. "12"
  number: number; // position along the row (1-based, continuous)
  label: string; // display label e.g. "Row 12 · Seat A"
  category: string; // CinemaCategory for cinema, CabinClass for flights
  cabin?: CabinClass; // flights only
  state: SeatState;
  features: SeatFeature[];
  price: number;
  pos: [number, number, number];
}

// ── Cinema catalog ────────────────────────────────────────────────────────
export interface CinemaHall {
  id: string;
  name: string;
  nameUr: string;
  rows: number;
  blocks: number[]; // seats per block, aisles between blocks
  rowPitch: number;
  seatWidth: number;
  aisleWidth: number;
  riser: number;
  zoneByRow: CinemaCategory[];
  accessibleEnds: boolean;
  maxTickets: number;
  occupancy: number; // baseline occupancy 0..1
  pricing: Record<CinemaCategory, number>;
}

export interface Cinema {
  id: string;
  name: string;
  nameUr: string;
  city: string;
  cityUr: string;
  address: string;
  showtimes: string[];
  halls: CinemaHall[];
}

export interface Movie {
  id: string;
  title: string;
  titleUr: string;
  genre: string;
  genreUr: string;
  duration: string;
  language: string;
  languageUr: string;
  rating: string;
  poster: string;
  synopsis: string;
  synopsisUr: string;
}

// ── Flight catalog ────────────────────────────────────────────────────────
export interface Airport {
  code: string;
  city: string;
  cityUr: string;
  name: string;
  nameUr: string;
}

export interface Airline {
  id: string;
  name: string;
  nameUr: string;
  code: string;
  color: string;
}

export interface Flight {
  id: string;
  airline: string;
  from: string;
  to: string;
  dep: string;
  arr: string;
  duration: string;
  aircraft: string;
  prices: Partial<Record<CabinClass, number>>;
}

export interface AircraftClass {
  cabin: CabinClass;
  rows: number;
  abreast: number[]; // seats per group, aisles between groups
  pitch: number; // metres
  seatWidth: number;
}

export interface Aircraft {
  id: string;
  name: string; // e.g. "Airbus A321neo"
  nameUr: string;
  classes: AircraftClass[];
  fuselageRadius: number;
  aisleWidth: number;
}

// ── Bookings ──────────────────────────────────────────────────────────────
export interface BookingSeat {
  id: string;
  label: string;
  category: string;
  price: number;
}

export interface CinemaBookingData {
  cinemaId: string;
  cinemaName: string;
  cinemaNameUr: string;
  hallId: string;
  hallName: string;
  hallNameUr: string;
  movieId: string;
  movieTitle: string;
  movieTitleUr: string;
  date: string; // ISO yyyy-mm-dd
  time: string;
  seats: BookingSeat[];
  subtotal: number;
  fee: number;
  total: number;
}

export interface FlightBookingData {
  airlineName: string;
  airlineNameUr: string;
  flightNo: string;
  from: string;
  to: string;
  fromCity: string;
  toCity: string;
  date: string;
  returnDate?: string;
  dep: string;
  arr: string;
  duration: string;
  aircraft: string;
  cabin: CabinClass;
  passengers: number;
  passengerName: string;
  seats: BookingSeat[];
  subtotal: number;
  fee: number;
  total: number;
}

export interface Booking {
  ref: string;
  type: "cinema" | "flight";
  createdAt: string;
  status: "confirmed" | "cancelled";
  cinema?: CinemaBookingData;
  flight?: FlightBookingData;
}

export interface AppSettings {
  theme: ThemeMode;
  lang: Lang;
  quality: QualitySetting;
  cinematicScroll: boolean;
}

export type BookingStep = "configure" | "seats" | "review" | "done";

export type FlightStep = "search" | "results" | "seats" | "review" | "done";
