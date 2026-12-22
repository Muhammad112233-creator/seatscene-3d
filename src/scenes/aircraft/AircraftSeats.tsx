import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type { CabinClass, Seat, SeatView } from "../../types";
import { accentMaterial, detailMaterial, stateMaterial } from "../shared/geo";
import { aircraftSeatGeometry } from "./aircraftSeatGeo";

type SeatRenderView = SeatView | "inactive";

interface SeatMeshProps {
  seat: Seat;
  view: SeatRenderView;
  hovered: boolean;
  width: number;
  onSelect: (seat: Seat) => void;
  onHover: (seat: Seat | null) => void;
}

function SeatMesh({
  seat,
  view,
  hovered,
  width,
  onSelect,
  onHover,
}: SeatMeshProps) {
  const meshRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const cabin = (seat.cabin ?? "economy") as CabinClass;
  const geo = useMemo(() => aircraftSeatGeometry(cabin, width), [cabin, width]);
  const mat = stateMaterial(view);
  const accent = accentMaterial(cabin);
  const detail = detailMaterial();
  const targetScale = hovered ? 1.08 : view === "selected" ? 1.05 : 1;

  useFrame((state, dt) => {
    const g = meshRef.current;
    if (g) {
      const s = g.scale.x;
      if (Math.abs(s - targetScale) >= 0.0005) {
        const k = 1 - Math.exp(-dt * 12);
        g.scale.setScalar(s + (targetScale - s) * k);
      }
    }
    const ring = ringRef.current;
    if (ring) {
      const m = ring.material as THREE.MeshBasicMaterial;
      m.opacity = 0.44 + Math.sin(state.clock.elapsedTime * 2.4) * 0.13;
    }
  });

  return (
    <group
      ref={meshRef}
      position={seat.pos}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHover(seat);
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHover(null);
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect(seat);
      }}
    >
      <mesh
        geometry={geo}
        material={[mat, accent, detail]}
        castShadow
        receiveShadow
      />
      {view === "selected" && (
        <mesh ref={ringRef} rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
          <circleGeometry args={[0.36, 24]} />
          <meshBasicMaterial
            color="#2dd4bf"
            transparent
            opacity={0.5}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

interface SeatsProps {
  seats: Seat[];
  selected: Set<string>;
  hoveredId: string | null;
  activeCabin: CabinClass;
  widths: Partial<Record<CabinClass, number>>;
  onSelect: (seat: Seat) => void;
  onHover: (seat: Seat | null) => void;
}

/** Cabin seats — seats outside the chosen cabin render in an inactive state. */
export function AircraftSeats({
  seats,
  selected,
  hoveredId,
  activeCabin,
  widths,
  onSelect,
  onHover,
}: SeatsProps) {
  return (
    <group>
      {seats.map((seat) => {
        const inCabin = seat.cabin === activeCabin;
        const view: SeatRenderView = selected.has(seat.id)
          ? "selected"
          : inCabin
            ? seat.state
            : "inactive";
        return (
          <SeatMesh
            key={seat.id}
            seat={seat}
            view={view}
            hovered={hoveredId === seat.id}
            width={widths[seat.cabin ?? "economy"] ?? 0.46}
            onSelect={onSelect}
            onHover={onHover}
          />
        );
      })}
    </group>
  );
}
