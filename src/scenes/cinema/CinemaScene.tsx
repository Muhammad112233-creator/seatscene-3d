import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  MousePointer2,
  ChevronsRight,
} from "lucide-react";
import type { CinemaHall, EffectiveQuality, Seat, SeatView } from "../../types";
import { useI18n } from "../../i18n";
import { CinemaEnvironment } from "./CinemaEnvironment";
import { CinemaSeats, type SceneStrings } from "./CinemaSeats";
import {
  CameraRig,
  cinemaPresets,
  poseForSeat,
  triggerZoom,
  useCinemaBounds,
  type CinemaPreset,
} from "./CinemaCamera";

export interface CinemaSceneProps {
  hall: CinemaHall;
  seats: Seat[];
  selectedIds: Set<string>;
  focusSeat: Seat | null;
  strings: SceneStrings;
  theme: "light" | "dark";
  quality: EffectiveQuality;
  cinematicScroll: boolean;
  onToggleScroll: (v: boolean) => void;
  onSelect: (seat: Seat) => void;
}

const PRESET_KEYS: {
  key: CinemaPreset;
  labelKey:
    | "seat.viewFull"
    | "seat.viewFront"
    | "seat.viewMiddle"
    | "seat.viewRear"
    | "seat.viewScreen"
    | "seat.viewSelected";
}[] = [
  { key: "full", labelKey: "seat.viewFull" },
  { key: "front", labelKey: "seat.viewFront" },
  { key: "middle", labelKey: "seat.viewMiddle" },
  { key: "rear", labelKey: "seat.viewRear" },
  { key: "screen", labelKey: "seat.viewScreen" },
  { key: "selected", labelKey: "seat.viewSelected" },
];

export function CinemaScene({
  hall,
  seats,
  selectedIds,
  focusSeat,
  strings,
  theme,
  quality,
  cinematicScroll,
  onToggleScroll,
  onSelect,
}: CinemaSceneProps) {
  const { t, formatPrice } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [hover, setHover] = useState<Seat | null>(null);
  const [activePreset, setActivePreset] = useState<CinemaPreset>("full");
  const [scrollProgress, setScrollProgress] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [fsActive, setFsActive] = useState(false);
  const progressRef = useRef(0);

  const dims = useMemo(
    () => ({
      rows: hall.rows,
      rowPitch: hall.rowPitch,
      width:
        hall.blocks.reduce((a, b) => a + b, 0) * hall.seatWidth +
        (hall.blocks.length - 1) * hall.aisleWidth +
        4.6,
    }),
    [hall],
  );
  const presets = useMemo(() => cinemaPresets(hall), [hall]);
  const bounds = useCinemaBounds(dims);

  const pose = useMemo(() => {
    if (activePreset === "selected" && focusSeat) return poseForSeat(focusSeat);
    return presets[activePreset];
  }, [activePreset, focusSeat, presets]);

  const goPreset = useCallback(
    (key: CinemaPreset) => {
      if (key === "selected" && !focusSeat) return;
      setActivePreset(key);
      setScrollProgress(null); // manual pose takes over from the scroll path
    },
    [focusSeat],
  );

  // Spec: selecting a seat smoothly moves the camera toward it.
  const focusId = focusSeat?.id ?? null;
  useEffect(() => {
    if (focusId) goPreset("selected");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  // Cinematic scroll: the wheel flies the camera when enabled.
  // The path only engages on a real wheel event — never on mount — so
  // camera presets (e.g. focusing a selected seat) are never overridden.
  useEffect(() => {
    if (!cinematicScroll) setScrollProgress(null);
  }, [cinematicScroll]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!cinematicScroll) return;
      e.preventDefault();
      progressRef.current = Math.min(
        1,
        Math.max(0, progressRef.current + e.deltaY * 0.00072),
      );
      setScrollProgress(progressRef.current);
      setActivePreset((p) => (p === "full" ? p : "full"));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [cinematicScroll]);

  // Keyboard shortcuts inside the scene container.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "r" || e.key === "R") goPreset("full");
      const map: Record<string, CinemaPreset> = {
        "1": "full",
        "2": "front",
        "3": "middle",
        "4": "rear",
        "5": "screen",
        "6": "selected",
      };
      if (map[e.key]) goPreset(map[e.key]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goPreset]);

  useEffect(() => {
    const onChange = () => setFsActive(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  const handleSelect = (seat: Seat) => {
    onSelect(seat);
  };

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

  const dpr: [number, number] =
    quality === "high" ? [1, 2] : quality === "medium" ? [1, 1.6] : [1, 1.25];

  return (
    <div className="scene-canvas" ref={wrapRef}>
      <Canvas
        shadows={quality !== "low"}
        dpr={dpr}
        gl={{
          antialias: quality !== "low",
          powerPreference: "high-performance",
        }}
        camera={{ fov: 55, near: 0.1, far: 140, position: presets.full.pos }}
        onCreated={({ scene, gl }) => {
          scene.fog = new THREE.Fog("#0a0a0c", 30, 85);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
          setReady(true);
        }}
        onPointerMissed={() => setHover(null)}
      >
        <Suspense fallback={null}>
          <CinemaEnvironment
            hall={hall}
            theme={theme}
            reduced={
              typeof window !== "undefined" &&
              typeof window.matchMedia === "function" &&
              window.matchMedia("(prefers-reduced-motion: reduce)").matches
            }
          />
          <CinemaSeats
            seats={seats}
            selected={selectedIds}
            hoveredId={hover?.id ?? null}
            seatWidth={hall.seatWidth}
            onSelect={handleSelect}
            onHover={setHover}
          />
          <OrbitControls
            ref={controlsRef}
            makeDefault
            enableDamping
            dampingFactor={0.08}
            enableZoom={!cinematicScroll}
            enablePan
            minDistance={1.2}
            maxDistance={46}
            minPolarAngle={0.12}
            maxPolarAngle={Math.PI / 2 + 0.06}
            target={[0, 2.3, 0]}
          />
          <CameraRig
            controlsRef={controlsRef}
            pose={pose}
            scrollProgress={scrollProgress}
            hall={hall}
            bounds={bounds}
            reducedMotion={
              typeof window !== "undefined" &&
              typeof window.matchMedia === "function" &&
              window.matchMedia("(prefers-reduced-motion: reduce)").matches
            }
          />
          {hover && (
            <Html
              position={[hover.pos[0], hover.pos[1] + 1.5, hover.pos[2]]}
              center
              zIndexRange={[30, 0]}
              style={{ pointerEvents: "none" }}
            >
              <div className="seat-tip">
                <strong>{hover.id}</strong>
                <div className="tip-row">
                  <span>{strings.category(hover.category)}</span>
                  <b>
                    {
                      stateLabels[
                        selectedIds.has(hover.id) ? "selected" : hover.state
                      ]
                    }
                  </b>
                </div>
                <div className="tip-row">
                  <span>{strings.position(hover)}</span>
                  <b>{formatPrice(hover.price)}</b>
                </div>
              </div>
            </Html>
          )}
        </Suspense>
      </Canvas>

      {/* Toolbar */}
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
          onClick={() => {
            progressRef.current = 0;
            setScrollProgress(cinematicScroll ? 0 : null);
            goPreset("full");
          }}
          aria-label={t("common.resetView")}
          title={t("common.resetView")}
        >
          <RotateCcw size={13} />
        </button>
        <button
          className={`tool-btn${cinematicScroll ? " active" : ""}`}
          type="button"
          onClick={() => onToggleScroll(!cinematicScroll)}
          aria-pressed={cinematicScroll}
          title={
            cinematicScroll
              ? t("seat.cinematicScrollOn")
              : t("seat.cinematicScrollOff")
          }
        >
          <ChevronsRight size={13} />
          <span style={{ display: "none" }}>{t("seat.cinematicScroll")}</span>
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

      {/* Hint */}
      <div className="scene-hint">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <MousePointer2 size={12} />
          {t("seat.hoverHint")}
        </span>
      </div>

      {/* Scroll progress rail */}
      {cinematicScroll && scrollProgress !== null && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: 60,
            bottom: 60,
            insetInlineEnd: 6,
            width: 3,
            background: "rgb(255 255 255 / 0.14)",
            borderRadius: 3,
            zIndex: 4,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              width: "100%",
              height: `${scrollProgress * 100}%`,
              background: "#2dd4bf",
              borderRadius: 3,
            }}
          />
        </div>
      )}

      {/* Viewpoints */}
      <div
        className="viewpoint-bar"
        role="group"
        aria-label={t("seat.viewpoint")}
      >
        {PRESET_KEYS.map((p) => (
          <button
            key={p.key}
            type="button"
            className={`vp-btn${activePreset === p.key ? " active" : ""}`}
            onClick={() => goPreset(p.key)}
            disabled={p.key === "selected" && !focusSeat}
          >
            {t(p.labelKey)}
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
