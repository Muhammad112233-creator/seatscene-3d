import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SeatView } from "../../types";

/** Rounded-box geometry (extruded rounded rectangle with bevel). */
export function roundedBox(
  w: number,
  h: number,
  d: number,
  r = 0.03,
): THREE.BufferGeometry {
  const radius = Math.max(0.004, Math.min(r, w / 2 - 0.002, h / 2 - 0.002));
  const x = -w / 2;
  const y = -h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + w - radius, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + radius);
  shape.lineTo(x + w, y + h - radius);
  shape.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  shape.lineTo(x + radius, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);

  const bevel = Math.min(0.012, d / 5);
  const depth = Math.max(0.002, d - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 3,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

export function box(w: number, h: number, d: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(w, h, d);
}

function normalize(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  // Keep the attribute set consistent so merges never fail.
  for (const key of Object.keys(out.attributes)) {
    if (
      key !== "position" &&
      key !== "normal" &&
      key !== "uv" &&
      key !== "color"
    )
      out.deleteAttribute(key);
  }
  if (!out.attributes.uv) {
    const count = out.attributes.position.count;
    out.setAttribute(
      "uv",
      new THREE.BufferAttribute(new Float32Array(count * 2), 2),
    );
  }
  if (!out.attributes.color) {
    const count = out.attributes.position.count;
    out.setAttribute(
      "color",
      new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3),
    );
  }
  out.clearGroups();
  return out;
}

/**
 * Paint a geometry with a flat vertex colour (used by the detail material,
 * which enables vertexColors while fabric/accent materials ignore the attr).
 */
export function paint(
  g: THREE.BufferGeometry,
  hex: string,
): THREE.BufferGeometry {
  const c = new THREE.Color().setStyle(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
}

/**
 * Merge seat parts into one geometry with material groups:
 * group 0 = fabric (state colour), group 1 = accent trim (category colour),
 * group 2 = optional detail (vertex-coloured: pockets, covers, belts…).
 */
export function mergeSeatParts(
  fabric: THREE.BufferGeometry[],
  accent: THREE.BufferGeometry[],
  detail?: THREE.BufferGeometry[],
): THREE.BufferGeometry {
  const fab = fabric.map(normalize);
  const acc = accent.map(normalize);
  const det = detail && detail.length ? detail.map(normalize) : null;
  const fabMerged = mergeGeometries(fab, false);
  fab.forEach((g, i) => {
    if (g !== fabric[i]) g.dispose();
  });
  const accMerged = acc.length ? mergeGeometries(acc, false) : null;
  acc.forEach((g, i) => {
    if (g !== acc[i]) g.dispose();
  });
  const detMerged = det ? mergeGeometries(det, false) : null;
  det?.forEach((g, i) => {
    if (g !== detail![i]) g.dispose();
  });
  if (!fabMerged) throw new Error("Failed to merge seat fabric parts");
  if (!accMerged) {
    fabric.forEach((g) => g.dispose());
    return fabMerged;
  }
  const chunks = detMerged
    ? [fabMerged, accMerged, detMerged]
    : [fabMerged, accMerged];
  const merged = mergeGeometries(chunks, true);
  fabMerged.dispose();
  accMerged.dispose();
  detMerged?.dispose();
  if (!merged) throw new Error("Failed to merge seat groups");
  return merged;
}

// ── Shared materials ──────────────────────────────────────────────────────

const stateMats = new Map<string, THREE.MeshStandardMaterial>();

const STATE_DEFS: Record<
  SeatView | "inactive",
  Partial<THREE.MeshStandardMaterialParameters>
> = {
  available: { color: "#1f9d55", roughness: 0.88, metalness: 0.02 },
  selected: {
    color: "#14b8a6",
    roughness: 0.45,
    metalness: 0.05,
    emissive: "#0d9488",
    emissiveIntensity: 0.55,
  },
  occupied: { color: "#7d7d82", roughness: 0.92, metalness: 0.0 },
  reserved: { color: "#d97706", roughness: 0.85, metalness: 0.02 },
  unavailable: { color: "#cf4343", roughness: 0.85, metalness: 0.02 },
  inactive: { color: "#45454d", roughness: 0.92, metalness: 0.0 },
};

export function stateMaterial(
  view: SeatView | "inactive",
): THREE.MeshStandardMaterial {
  const key = view;
  let m = stateMats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial(STATE_DEFS[key]);
    stateMats.set(key, m);
  }
  return m;
}

const accentMats = new Map<string, THREE.MeshStandardMaterial>();

const ACCENT_DEFS: Record<string, string> = {
  standard: "#26262b",
  premium: "#b45309",
  vip: "#d97706",
  recliner: "#2f6f8f",
  couple: "#9f1239",
  accessible: "#0891b2",
  economy: "#3f3f46",
  "premium-economy": "#9a7b3f",
  business: "#b45309",
  first: "#8a5a12",
};

export function accentMaterial(category: string): THREE.MeshStandardMaterial {
  let m = accentMats.get(category);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: ACCENT_DEFS[category] ?? "#3f3f46",
      roughness: 0.6,
      metalness:
        category === "premium" ||
        category === "vip" ||
        category === "business" ||
        category === "first"
          ? 0.45
          : 0.1,
    });
    accentMats.set(category, m);
  }
  return m;
}

export function plainMaterial(
  color: string,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.9,
    metalness: 0.04,
    ...opts,
  });
}

let detailMat: THREE.MeshStandardMaterial | null = null;

/** Shared vertex-coloured detail material (group 2 of seat geometries). */
export function detailMaterial(): THREE.MeshStandardMaterial {
  if (!detailMat) {
    detailMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.18,
    });
  }
  return detailMat;
}

// ── Canvas textures (offline-safe labels) ─────────────────────────────────

const textTextures = new Map<string, THREE.CanvasTexture>();

export interface TextTextureOptions {
  bg?: string;
  fg?: string;
  font?: string;
  bold?: boolean;
  w?: number;
  h?: number;
  border?: string;
}

export function textTexture(
  text: string,
  opts: TextTextureOptions = {},
): THREE.CanvasTexture {
  const key = `${text}|${JSON.stringify(opts)}`;
  const cached = textTextures.get(key);
  if (cached) return cached;

  const w = opts.w ?? 256;
  const h = opts.h ?? 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = opts.bg ?? "#111114";
  ctx.fillRect(0, 0, w, h);
  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  }
  ctx.fillStyle = opts.fg ?? "#f5f5f5";
  ctx.font = `${opts.bold ? "700" : "600"} ${opts.font ?? Math.floor(h * 0.5)}px Inter, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textTextures.set(key, tex);
  return tex;
}

/** Soft glowing screen texture for the cinema screen. */
export function cinemaScreenTexture(): THREE.CanvasTexture {
  const key = "__screen";
  const cached = textTextures.get(key);
  if (cached) return cached;
  const w = 1024;
  const h = 448;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#0a1622");
  grad.addColorStop(0.45, "#123047");
  grad.addColorStop(0.7, "#1d4a5e");
  grad.addColorStop(1, "#0a1622");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // horizon glow
  const glow = ctx.createRadialGradient(
    w / 2,
    h * 0.62,
    10,
    w / 2,
    h * 0.62,
    w * 0.55,
  );
  glow.addColorStop(0, "rgba(255, 214, 160, 0.55)");
  glow.addColorStop(0.4, "rgba(120, 190, 210, 0.18)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  // film grain
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  ctx.fillStyle = "rgba(245,245,244,0.9)";
  ctx.font = "700 44px Inter, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SEATSCENE CINEMA", w / 2, h * 0.4);
  ctx.font = "500 24px Inter, Arial, sans-serif";
  ctx.fillStyle = "rgba(245,245,244,0.55)";
  ctx.fillText("— DEMO PRESENTATION —", w / 2, h * 0.52);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textTextures.set(key, tex);
  return tex;
}

/** Window texture: bright rounded pane with a dark frame. */
export function windowTexture(): THREE.CanvasTexture {
  const key = "__window";
  const cached = textTextures.get(key);
  if (cached) return cached;
  const w = 128;
  const h = 96;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);
  const r = 34;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(w, 0, w, h, r);
  ctx.arcTo(w, h, 0, h, r);
  ctx.arcTo(0, h, 0, 0, r);
  ctx.arcTo(0, 0, w, 0, r);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#f8fbff");
  grad.addColorStop(0.55, "#e8f1fb");
  grad.addColorStop(1, "#cfe2f4");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#2a2a2e";
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textTextures.set(key, tex);
  return tex;
}
