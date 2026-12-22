import * as THREE from "three";
import { mergeSeatParts, roundedBox, box, paint } from "../shared/geo";

const cache = new Map<string, THREE.BufferGeometry>();

/**
 * Procedural cinema seat: cushion, backrest, headrest, armrests, pedestal —
 * merged into two material groups (fabric + accent trim).
 */
export function cinemaSeatGeometry(
  category: string,
  seatWidth: number,
): THREE.BufferGeometry {
  let w = seatWidth;
  if (category === "couple") w = seatWidth * 2 - 0.06;
  if (category === "accessible") w = seatWidth + 0.1;
  if (category === "vip" || category === "recliner") w = seatWidth + 0.06;

  const key = `${category}:${w.toFixed(3)}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const plush = category === "vip" || category === "recliner";
  const cushionH = plush ? 0.2 : 0.16;
  const cushionD = category === "recliner" ? 0.72 : 0.62;
  const backH = plush ? 0.8 : 0.72;
  const armsOn = category !== "accessible";

  const fabric: THREE.BufferGeometry[] = [];

  // pedestal / skirt
  fabric.push(place(box(w * 0.72, 0.4, cushionD * 0.55), 0, 0.2, 0.03));
  // seat cushion
  fabric.push(
    place(
      roundedBox(w, cushionH, cushionD, 0.055),
      0,
      0.44 + cushionH / 2,
      -0.02,
    ),
  );
  // backrest (slight recline)
  const back = roundedBox(w, backH, plush ? 0.2 : 0.17, 0.055);
  fabric.push(
    place(
      back,
      0,
      0.5 + cushionH / 2 + backH / 2 - 0.06,
      cushionD / 2 - 0.09,
      -0.12,
    ),
  );
  // headrest
  fabric.push(
    place(
      roundedBox(w * 0.62, 0.17, 0.16, 0.045),
      0,
      0.5 + cushionH / 2 + backH - 0.02,
      cushionD / 2 - 0.115,
      -0.12,
    ),
  );

  if (armsOn) {
    const armX = w / 2 + 0.045;
    fabric.push(place(box(0.09, 0.08, cushionD * 0.92), -armX, 0.56, 0));
    fabric.push(place(box(0.09, 0.08, cushionD * 0.92), armX, 0.56, 0));
    fabric.push(place(box(0.07, 0.4, 0.09), -armX, 0.3, cushionD / 2 - 0.1));
    fabric.push(place(box(0.07, 0.4, 0.09), armX, 0.3, cushionD / 2 - 0.1));
  }

  if (category === "recliner") {
    // extended footrest
    fabric.push(
      place(
        roundedBox(w * 0.85, 0.12, 0.34, 0.04),
        0,
        0.3,
        -cushionD / 2 - 0.16,
        0.25,
      ),
    );
  }

  const accent: THREE.BufferGeometry[] = [];
  // trim stripe across the backrest
  accent.push(
    place(
      box(w * 0.7, 0.05, 0.03),
      0,
      0.5 + cushionH / 2 + backH * 0.62,
      cushionD / 2 - 0.16,
      -0.12,
    ),
  );
  // cupholder ring on the right arm
  if (armsOn) {
    const ring = new THREE.TorusGeometry(0.05, 0.012, 6, 14);
    accent.push(
      place(ring, w / 2 + 0.045, 0.605, -cushionD * 0.28, -Math.PI / 2),
    );
  }

  // ── Detail (vertex-coloured group 2): cupholder well ──
  const detail: THREE.BufferGeometry[] = [];
  if (armsOn) {
    detail.push(
      paint(
        place(
          new THREE.CylinderGeometry(0.046, 0.04, 0.03, 14),
          w / 2 + 0.045,
          0.596,
          -cushionD * 0.28,
        ),
        "#1b1b1f",
      ),
    );
  }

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
