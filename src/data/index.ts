import type {
  Aircraft,
  Airline,
  Airport,
  Cinema,
  Flight,
  Movie,
} from "../types";

import moviesJson from "./movies.json";
import cinemasJson from "./cinemas.json";
import flightsJson from "./flights.json";
import aircraftJson from "./aircraft.json";

// All demo data lives in plain JSON next to this loader. Components never
// import the JSON directly, so datasets can be swapped without touching UI.
export const movies: Movie[] = (moviesJson as { movies: Movie[] }).movies;
export const cinemas: Cinema[] = (cinemasJson as { cinemas: Cinema[] }).cinemas;
export const airports: Airport[] = (flightsJson as { airports: Airport[] })
  .airports;
export const airlines: Airline[] = (flightsJson as { airlines: Airline[] })
  .airlines;
export const flights: Flight[] = (flightsJson as { flights: Flight[] }).flights;
export const aircraftList: Aircraft[] = (
  aircraftJson as { aircraft: Aircraft[] }
).aircraft;

export function getAircraft(id: string): Aircraft | undefined {
  return aircraftList.find((a) => a.id === id);
}

export function getAirline(id: string): Airline | undefined {
  return airlines.find((a) => a.id === id);
}

export function getAirport(code: string): Airport | undefined {
  return airports.find((a) => a.code === code);
}

export function getMovie(id: string): Movie | undefined {
  return movies.find((m) => m.id === id);
}

export function getCinema(id: string): Cinema | undefined {
  return cinemas.find((c) => c.id === id);
}

export function routeLabel(from: string, to: string): string {
  return `${from} → ${to}`;
}

/** Flights that serve the requested cabin class on the requested route. */
export function searchFlights(
  from: string,
  to: string,
  cabin: string,
): Flight[] {
  return flights.filter(
    (f) =>
      f.from === from &&
      f.to === to &&
      (f.prices as Record<string, number>)[cabin] !== undefined,
  );
}

/** Deterministic demo return leg for round trips. */
export function findReturnFlight(
  outbound: Flight,
  preferredDep?: string,
): Flight {
  const reverse = flights.filter(
    (f) => f.from === outbound.to && f.to === outbound.from,
  );
  if (reverse.length === 0) {
    // Mirror the outbound as a last-resort demo return leg.
    return {
      ...outbound,
      id: `${outbound.id}-R`,
      from: outbound.to,
      to: outbound.from,
      dep: outbound.arr,
      arr: outbound.dep,
    };
  }
  if (preferredDep) {
    const exact = reverse.find((f) => f.dep === preferredDep);
    if (exact) return exact;
  }
  return reverse[0];
}
