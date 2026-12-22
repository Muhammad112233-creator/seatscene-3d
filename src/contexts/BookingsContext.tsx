import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Booking } from "../types";
import { loadBookings, saveBookings } from "../services/bookingService";

export interface BookingsValue {
  bookings: Booking[];
  addBooking: (b: Booking) => void;
  cancelBooking: (ref: string) => void;
  getBooking: (ref: string) => Booking | undefined;
  clearBookings: () => void;
}

const BookingsContext = createContext<BookingsValue | null>(null);

export function BookingsProvider({ children }: { children: ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>(() => {
    try {
      return loadBookings();
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      saveBookings(bookings);
    } catch {
      /* ignore quota errors in demo */
    }
  }, [bookings]);

  const addBooking = useCallback((b: Booking) => {
    setBookings((list) => [b, ...list.filter((x) => x.ref !== b.ref)]);
  }, []);

  const cancelBooking = useCallback((ref: string) => {
    setBookings((list) =>
      list.map((b) =>
        b.ref === ref ? { ...b, status: "cancelled" as const } : b,
      ),
    );
  }, []);

  const getBooking = useCallback(
    (ref: string) => bookings.find((b) => b.ref === ref),
    [bookings],
  );

  const clearBookings = useCallback(() => setBookings([]), []);

  const value = useMemo<BookingsValue>(
    () => ({ bookings, addBooking, cancelBooking, getBooking, clearBookings }),
    [bookings, addBooking, cancelBooking, getBooking, clearBookings],
  );

  return (
    <BookingsContext.Provider value={value}>
      {children}
    </BookingsContext.Provider>
  );
}

export function useBookings(): BookingsValue {
  const ctx = useContext(BookingsContext);
  if (!ctx) throw new Error("useBookings must be used inside BookingsProvider");
  return ctx;
}
