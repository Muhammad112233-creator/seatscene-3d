import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type { Seat, SeatView } from "../../types";
import { accentMaterial, detailMaterial, stateMaterial } from "../shared/geo";
import { cinemaSeatGeometry } from "./cinemaSeatGeo";

/** Translated label helpers — built outside the canvas (contexts don't cross). */
export interface SceneStrings {
  state: (v: SeatView) => string;
  category: (c: string) => string;
  price: (n: number) => string;
  position: (seat: Seat) => string;
}

interface SeatMeshProps {
  seat: Seat;
  view: SeatView;
  seatWidth: number;
  hovered: boolean;
  onSelect: (seat: Seat) => void;
  onHover: (seat: Seat | null) => void;
}

function SeatMesh({
  seat,
  view,
  seatWidth,
  hovered,
  onSelect,
  onHover,
}: SeatMeshProps) {
  const meshRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const geo = useMemo(
    () => cinemaSeatGeometry(seat.category, seatWidth),
    [seat.category, seatWidth],
  );
  const mat = stateMaterial(view);
  const accent = accentMaterial(seat.category);
  const detail = detailMaterial();
  const targetScale = hovered ? 1.07 : view === "selected" ? 1.045 : 1;

  useFrame((state, dt) => {
    const g = meshRef.current;
    if (g) {
      const s = g.scale.x;
      if (Math.abs(s - targetScale) >= 0.0005) {
        const k = 1 - Math.exp(-dt * 12);
        g.scale.setScalar(s + (targetScale - s) * k);
      }
    }
    // gentle pulse on the selection halo
    const ring = ringRef.current;
    if (ring) {
      const m = ring.material as THREE.MeshBasicMaterial;
      m.opacity = 0.44 + Math.sin(state.clock.elapsedTime * 2.4) * 0.13;
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(seat);
  };
  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(null);
  };
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(seat);
  };

  return (
    <group
      ref={meshRef}
      position={seat.pos}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      <mesh
        geometry={geo}
        material={[mat, accent, detail]}
        castShadow
        receiveShadow
      />
      {view === "selected" && (
        <mesh ref={ringRef} rotation-x={-Math.PI / 2} position={[0, 0.025, 0]}>
          <circleGeometry
            args={[seat.category === "couple" ? 0.66 : 0.44, 26]}
          />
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
  seatWidth: number;
  onSelect: (seat: Seat) => void;
  onHover: (seat: Seat | null) => void;
}

/** All auditorium seats — hover state lifted so a single tooltip renders. */
export function CinemaSeats({
  seats,
  selected,
  hoveredId,
  seatWidth,
  onSelect,
  onHover,
}: SeatsProps) {
  return (
    <group>
      {seats.map((seat) => {
        const view: SeatView = selected.has(seat.id) ? "selected" : seat.state;
        return (
          <SeatMesh
            key={seat.id}
            seat={seat}
            view={view}
            seatWidth={seatWidth}
            hovered={hoveredId === seat.id}
            onSelect={onSelect}
            onHover={onHover}
          />
        );
      })}
    </group>
  );
}
