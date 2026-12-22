import * as THREE from "three";
import type { CabinClass } from "../../types";
import { mergeSeatParts, roundedBox, box, paint } from "../shared/geo";

const cache = new Map<string, THREE.BufferGeometry>();

/**
 * Procedural passenger seat: cushion, reclined backrest, headrest, legs and
 * armrests — two material groups (fabric state colour + category trim).
 * Business/first add a shell, side console and footrest.
 */
export function aircraftSeatGeometry(
  cabin: CabinClass,
  seatWidth: number,
): THREE.BufferGeometry {
  const w = seatWidth;
  const key = `${cabin}:${w.toFixed(3)}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const premium = cabin === "business" || cabin === "first";
  const cushionD = premium ? 0.54 : 0.46;
  const backH = premium ? 0.68 : 0.6;
  const fabric: THREE.BufferGeometry[] = [];

  // support plate + legs
  fabric.push(place(box(w * 0.92, 0.05, cushionD * 0.85), 0, 0.36, 0));
  fabric.push(
    place(box(0.05, 0.36, 0.07), -(w / 2 - 0.06), 0.18, -cushionD * 0.3),
  );
  fabric.push(
    place(box(0.05, 0.36, 0.07), w / 2 - 0.06, 0.18, -cushionD * 0.3),
  );
  fabric.push(
    place(box(0.05, 0.36, 0.07), -(w / 2 - 0.06), 0.18, cushionD * 0.3),
  );
  fabric.push(place(box(0.05, 0.36, 0.07), w / 2 - 0.06, 0.18, cushionD * 0.3));

  // cushion
  fabric.push(place(roundedBox(w, 0.13, cushionD, 0.04), 0, 0.455, -0.02));
  // reclined backrest
  const back = roundedBox(w, backH, 0.13, 0.04);
  fabric.push(
    place(back, 0, 0.46 + backH / 2 - 0.05, cushionD / 2 - 0.05, -0.12),
  );
  // headrest
  fabric.push(
    place(
      roundedBox(w * 0.52, 0.17, 0.12, 0.035),
      0,
      0.46 + backH - 0.04,
      cushionD / 2 - 0.03,
      -0.12,
    ),
  );

  // armrests
  fabric.push(
    place(box(0.06, 0.065, cushionD * 0.9), -(w / 2 - 0.015), 0.585, 0),
  );
  fabric.push(place(box(0.06, 0.065, cushionD * 0.9), w / 2 - 0.015, 0.585, 0));

  if (premium) {
    // shell behind the seat
    fabric.push(
      place(
        roundedBox(w + 0.1, 1.12, 0.09, 0.045),
        0,
        0.78,
        cushionD / 2 + 0.14,
        -0.06,
      ),
    );
    // side console
    fabric.push(
      place(
        roundedBox(0.14, 0.42, cushionD + 0.1, 0.03),
        w / 2 + 0.075,
        0.5,
        0.05,
      ),
    );
    // footrest
    fabric.push(
      place(
        roundedBox(w * 0.7, 0.09, 0.3, 0.03),
        0,
        0.3,
        -cushionD / 2 - 0.14,
        0.45,
      ),
    );
    fabric.push(
      place(box(0.05, 0.3, 0.05), -(w * 0.3), 0.16, -cushionD / 2 - 0.08),
    );
    fabric.push(
      place(box(0.05, 0.3, 0.05), w * 0.3, 0.16, -cushionD / 2 - 0.08),
    );
  }

  const accent: THREE.BufferGeometry[] = [];
  // seatback trim + pocket line
  accent.push(
    place(
      box(w * 0.78, 0.05, 0.02),
      0,
      0.46 + backH * 0.34,
      cushionD / 2 - 0.11,
      -0.12,
    ),
  );
  accent.push(
    place(
      box(w * 0.6, 0.07, 0.02),
      0,
      0.46 + backH * 0.1,
      cushionD / 2 - 0.115,
      -0.12,
    ),
  );
  if (premium) {
    accent.push(
      place(
        box(w * 0.34, 0.05, 0.03),
        0,
        0.46 + backH - 0.02,
        cushionD / 2 - 0.06,
        -0.12,
      ),
    );
  }

  // ── Detail (vertex-coloured group 2): pocket, headrest cover, belt ──
  const detail: THREE.BufferGeometry[] = [];
  const DARK = "#232327";
  const STEEL = "#c9c9d1";
  const backTop = 0.41 + backH;

  if (premium) {
    // pocket on the shell back
    detail.push(
      paint(
        place(
          roundedBox(w * 0.6, 0.3, 0.03, 0.02),
          0,
          0.68,
          cushionD / 2 + 0.195,
          -0.06,
        ),
        DARK,
      ),
    );
    detail.push(
      paint(
        place(box(w * 0.6, 0.03, 0.04), 0, 0.84, cushionD / 2 + 0.19, -0.06),
        DARK,
      ),
    );
  } else {
    // seatback pocket + lip on the rear face of the backrest
    detail.push(
      paint(
        place(
          roundedBox(w * 0.66, backH * 0.34, 0.03, 0.02),
          0,
          0.41 + backH * 0.3,
          cushionD / 2 + 0.03,
          -0.12,
        ),
        DARK,
      ),
    );
    detail.push(
      paint(
        place(
          box(w * 0.66, 0.035, 0.04),
          0,
          0.41 + backH * 0.48,
          cushionD / 2 + 0.026,
          -0.12,
        ),
        DARK,
      ),
    );
    // tray latch above the pocket
    detail.push(
      paint(
        place(
          box(w * 0.16, 0.045, 0.035),
          0,
          backTop - backH * 0.16,
          cushionD / 2 + 0.028,
          -0.12,
        ),
        DARK,
      ),
    );
  }

  // thin antimacassar strip lying flat on the headrest top
  const headY = 0.46 + backH - 0.04;
  detail.push(
    paint(
      place(
        roundedBox(w * 0.5, 0.016, 0.125, 0.007),
        0,
        headY + 0.088,
        cushionD / 2 - 0.03,
        -0.12,
      ),
      "#dcdad4",
    ),
  );

  // seatbelt strap + buckle across the cushion
  detail.push(
    paint(place(box(w * 0.78, 0.02, 0.09), 0, 0.525, -0.02), "#2e2e33"),
  );
  detail.push(
    paint(
      place(roundedBox(0.1, 0.055, 0.03, 0.012), w * 0.1, 0.532, -0.02),
      STEEL,
    ),
  );

  const merged = mergeSeatParts(fabric, accent, detail);
  cache.set(key, merged);
  return merged;
}

function place(
  geo: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  rx = 0,
): THREE.BufferGeometry {
  if (rx !== 0) geo.rotateX(rx);
  geo.translate(x, y, z);
  return geo;
}
