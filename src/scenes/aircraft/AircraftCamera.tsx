import { useMemo } from "react";
import type { Aircraft, Seat } from "../../types";
import { cabinBands, cabinLength } from "../../services/seatService";
import type { Pose } from "../cinema/CinemaCamera";

export type AircraftPreset =
  | "full"
  | "business"
  | "premium"
  | "economy"
  | "windows"
  | "aisle"
  | "front"
  | "rear"
  | "selected";

export function aircraftPresets(
  aircraft: Aircraft,
  focusSeat: Seat | null,
): Record<AircraftPreset, Pose> {
  const L = cabinLength(aircraft);
  const bands = cabinBands(aircraft);
  const R = aircraft.fuselageRadius;
  const hw = Math.sqrt(Math.max(0.2, R * R - (1.15 - 0.45) * (1.15 - 0.45)));

  const band = (cabin: string, fallbackIdx: number) =>
    bands.find((b) => b.cabin === cabin) ??
    bands[Math.min(fallbackIdx, bands.length - 1)];
  const biz = band("business", 0);
  const prem = band("premium-economy", bands.length - 2);
  const econ = band("economy", bands.length - 1);

  const presets: Record<AircraftPreset, Pose> = {
    full: { pos: [0, 1.72, L / 2 - 1.0], target: [0, 1.15, -L / 2 + 3] },
    business: {
      pos: [0, 1.4, biz.midZ + 2.6],
      target: [0, 1.05, biz.midZ - 1.4],
    },
    premium: {
      pos: [0, 1.4, prem.midZ + 2.4],
      target: [0, 1.05, prem.midZ - 1.2],
    },
    economy: {
      pos: [0, 1.42, econ.midZ + 3.0],
      target: [0, 1.0, econ.midZ - 2.0],
    },
    windows: {
      pos: [-hw + 0.75, 1.3, econ.midZ + 1.5],
      target: [-hw + 0.6, 1.05, econ.midZ - 4],
    },
    aisle: { pos: [0, 1.38, econ.midZ + 1.0], target: [0, 1.0, econ.midZ - 6] },
    front: { pos: [0, 1.45, -L / 2 + 5.2], target: [0, 1.1, -L / 2 + 1.9] },
    rear: { pos: [0, 1.45, L / 2 - 5.0], target: [0, 1.1, L / 2 - 1.9] },
    selected: focusSeat
      ? {
          pos: [
            focusSeat.pos[0] * 0.25,
            focusSeat.pos[1] + 1.25,
            focusSeat.pos[2] + 1.7,
          ],
          target: [focusSeat.pos[0], focusSeat.pos[1] + 0.7, focusSeat.pos[2]],
        }
      : { pos: [0, 1.6, L / 2 - 2], target: [0, 1.1, -L / 2 + 4] },
  };
  return presets;
}

export function useAircraftPresets(aircraft: Aircraft, focusSeat: Seat | null) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(
    () => aircraftPresets(aircraft, focusSeat),
    [aircraft, focusSeat],
  );
}
