import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Maximize2, Minus, Plus, RotateCcw, MousePointer2 } from "lucide-react";
import type {
  Aircraft,
  CabinClass,
  EffectiveQuality,
  Seat,
  SeatView,
} from "../../types";
import { useI18n } from "../../i18n";
import { cabinLength } from "../../services/seatService";
import { AircraftEnvironment } from "./AircraftEnvironment";
import { AircraftSeats } from "./AircraftSeats";
import { CameraRig, triggerZoom, type Pose } from "../cinema/CinemaCamera";
import { aircraftPresets, type AircraftPreset } from "./AircraftCamera";

export interface AircraftSceneProps {
  aircraft: Aircraft;
  seats: Seat[];
  selectedIds: Set<string>;
  focusSeat: Seat | null;
  activeCabin: CabinClass;
  theme: "light" | "dark";
  quality: EffectiveQuality;
  onSelect: (seat: Seat) => void;
}

export function AircraftScene({
  aircraft,
  seats,
  selectedIds,
  focusSeat,
  activeCabin,
  theme,
  quality,
  onSelect,
}: AircraftSceneProps) {
  const { t, formatPrice } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [hover, setHover] = useState<Seat | null>(null);
  const [activePreset, setActivePreset] = useState<AircraftPreset>("full");
  const [ready, setReady] = useState(false);
  const [fsActive, setFsActive] = useState(false);

  const L = cabinLength(aircraft);
  const presets = useMemo(
    () => aircraftPresets(aircraft, focusSeat),
    [aircraft, focusSeat],
  );
  const pose: Pose = presets[activePreset];

  const widths = useMemo(() => {
    const map: Partial<Record<CabinClass, number>> = {};
    for (const c of aircraft.classes) map[c.cabin] = c.seatWidth;
    return map;
  }, [aircraft]);

  const bounds = useMemo(
    () => ({ minX: -0.95, maxX: 0.95, minZ: -L / 2 + 1.2, maxZ: L / 2 - 1.2 }),
    [L],
  );

  const stateLabels: Record<SeatView, string> = useMemo(
    () => ({
      available: t("seat.available"),
      selected: t("seat.selected"),
      occupied: t("seat.occupied"),
      reserved: t("seat.reserved"),
      unavailable: t("seat.unavailable"),
    }),
    [t],
  );

  const cabinLabels = useMemo(
    () => ({
      economy: t("seat.economy"),
      "premium-economy": t("seat.premiumEconomy"),
      business: t("seat.business"),
      first: t("seat.first"),
    }),
    [t],
  );

  useEffect(() => {
    const onChange = () => setFsActive(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "r" || e.key === "R") setActivePreset("full");
      const map: Record<string, AircraftPreset> = {
        "1": "full",
        "2": "business",
        "3": "premium",
        "4": "economy",
        "5": "front",
        "6": "rear",
        "7": "windows",
        "8": "aisle",
        "9": "selected",
      };
      if (map[e.key]) setActivePreset(map[e.key]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleFullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  const goPreset = (key: AircraftPreset) => {
    if (key === "selected" && !focusSeat) return;
    setActivePreset(key);
  };

  // Spec: clicking a seat smoothly focuses the camera on it.
  const focusId = focusSeat?.id ?? null;
  useEffect(() => {
    if (focusId) goPreset("selected");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  const dpr: [number, number] =
    quality === "high" ? [1, 2] : quality === "medium" ? [1, 1.6] : [1, 1.25];

  const viewpointButtons: { key: AircraftPreset; label: string }[] = [
    { key: "full", label: t("seat.viewFullCabin") },
    { key: "business", label: t("seat.viewBusiness") },
    { key: "premium", label: t("seat.viewPremium") },
    { key: "economy", label: t("seat.viewEconomy") },
    { key: "windows", label: t("seat.viewWindows") },
    { key: "aisle", label: t("seat.viewAisle") },
    { key: "front", label: t("flight.moveFront") },
    { key: "rear", label: t("flight.moveRear") },
    { key: "selected", label: t("seat.viewSelected") },
  ];

  return (
    <div className="scene-canvas" ref={wrapRef}>
      <Canvas
        shadows={quality !== "low"}
        dpr={dpr}
        gl={{
          antialias: quality !== "low",
          powerPreference: "high-performance",
        }}
        camera={{ fov: 62, near: 0.05, far: 120, position: presets.full.pos }}
        onCreated={({ scene, gl }) => {
          scene.fog = new THREE.Fog("#101013", 20, 62);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          setReady(true);
        }}
        onPointerMissed={() => setHover(null)}
      >
        <Suspense fallback={null}>
          <AircraftEnvironment aircraft={aircraft} theme={theme} />
          <AircraftSeats
            seats={seats}
            selected={selectedIds}
            hoveredId={hover?.id ?? null}
            activeCabin={activeCabin}
            widths={widths}
            onSelect={onSelect}
            onHover={setHover}
          />
          <OrbitControls
            ref={controlsRef}
            makeDefault
            enableDamping
            dampingFactor={0.08}
            enableZoom
            enablePan
            minDistance={0.7}
            maxDistance={L * 0.85}
            minPolarAngle={0.35}
            maxPolarAngle={Math.PI / 2 + 0.05}
            target={[0, 1.15, 0]}
          />
          <CameraRig
            controlsRef={controlsRef}
            pose={pose}
            scrollProgress={null}
            bounds={bounds}
            reducedMotion={
              typeof window !== "undefined" &&
              typeof window.matchMedia === "function" &&
              window.matchMedia("(prefers-reduced-motion: reduce)").matches
            }
          />
          {hover && (
            <Html
              position={[hover.pos[0], hover.pos[1] + 1.35, hover.pos[2]]}
              center
              zIndexRange={[30, 0]}
              style={{ pointerEvents: "none" }}
            >
              <div className="seat-tip">
                <strong>{hover.id}</strong>
                <div className="tip-row">
                  <span>{cabinLabels[hover.cabin ?? "economy"]}</span>
                  <b>
                    {
                      stateLabels[
                        selectedIds.has(hover.id) ? "selected" : hover.state
                      ]
                    }
                  </b>
                </div>
                <div className="tip-row">
                  <span>
                    {hover.features.includes("window")
                      ? t("seat.window")
                      : hover.features.includes("aisle")
                        ? t("seat.aisle")
                        : t("seat.middle")}
                    {hover.features.includes("extra-legroom")
                      ? ` · ${t("seat.extraLegroom")}`
                      : ""}
                  </span>
                  <b>{formatPrice(hover.price)}</b>
                </div>
              </div>
            </Html>
          )}
        </Suspense>
      </Canvas>

      <div className="scene-toolbar">
        <button
          className="tool-btn"
          type="button"
          onClick={() => triggerZoom(-1)}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Minus size={13} />
        </button>
        <button
          className="tool-btn"
          type="button"
          onClick={() => triggerZoom(1)}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Plus size={13} />
        </button>
        <button
          className="tool-btn"
          type="button"
          onClick={() => setActivePreset("full")}
          aria-label={t("common.resetView")}
          title={t("common.resetView")}
        >
          <RotateCcw size={13} />
        </button>
        <button
          className="tool-btn"
          type="button"
          onClick={toggleFullscreen}
          aria-label={
            fsActive ? t("common.exitFullscreen") : t("common.fullscreen")
          }
        >
          <Maximize2 size={13} />
        </button>
      </div>

      <div className="scene-hint">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <MousePointer2 size={12} />
          {t("seat.hoverHint")}
        </span>
      </div>

      <div
        className="viewpoint-bar"
        role="group"
        aria-label={t("seat.viewpoint")}
      >
        {viewpointButtons.map((p) => (
          <button
            key={p.key}
            type="button"
            className={`vp-btn${activePreset === p.key ? " active" : ""}`}
            onClick={() => goPreset(p.key)}
            disabled={p.key === "selected" && !focusSeat}
          >
            {p.label}
          </button>
        ))}
      </div>

      {!ready && (
        <div className="scene-loading">
          <span className="spinner on-dark" />
          {t("common.loading")}
        </div>
      )}
    </div>
  );
}
