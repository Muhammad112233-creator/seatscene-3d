import type { Booking } from "../types";

const BOOKINGS_KEY = "ss.bookings";
const SELECTION_PREFIX = "ss.selection.";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadBookings(): Booking[] {
  return safeParse<Booking[]>(localStorage.getItem(BOOKINGS_KEY), []);
}

export function saveBookings(bookings: Booking[]): void {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
}

export function generateRef(type: "cinema" | "flight"): string {
  const prefix = type === "cinema" ? "SC" : "SF";
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let body = "";
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < 6; i++) body += alphabet[bytes[i] % alphabet.length];
  return `${prefix}-${body}`;
}

export function createRef(
  bookings: Booking[],
  type: "cinema" | "flight",
): string {
  let ref = generateRef(type);
  let guard = 0;
  while (bookings.some((b) => b.ref === ref) && guard < 20) {
    ref = generateRef(type);
    guard++;
  }
  return ref;
}

// ── In-progress seat selections (persisted per show/flight) ───────────────

export function loadSelection(key: string): string[] {
  return safeParse<string[]>(localStorage.getItem(SELECTION_PREFIX + key), []);
}

export function saveSelection(key: string, ids: string[]): void {
  if (ids.length === 0) localStorage.removeItem(SELECTION_PREFIX + key);
  else localStorage.setItem(SELECTION_PREFIX + key, JSON.stringify(ids));
}

export function clearAllLocalData(): void {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (
      k &&
      (k === BOOKINGS_KEY ||
        k.startsWith(SELECTION_PREFIX) ||
        k.startsWith("ss."))
    )
      keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
}
