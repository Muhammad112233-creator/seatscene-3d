import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Seat } from "../../types";
import { CINEMA_FRONT_Z } from "../../services/seatService";

export type CinemaPreset =
  | "full"
  | "front"
  | "middle"
  | "rear"
  | "screen"
  | "selected";

export interface Pose {
  pos: [number, number, number];
  target: [number, number, number];
}

interface HallDims {
  rows: number;
  rowPitch: number;
}

export function cinemaGeometryDims(hall: HallDims) {
  const rowsZ = hall.rows * hall.rowPitch;
  const screenZ = CINEMA_FRONT_Z - 6.6;
  const backZ = CINEMA_FRONT_Z + rowsZ + 3.4;
  const midZ = CINEMA_FRONT_Z + rowsZ * 0.5;
  return { rowsZ, screenZ, backZ, midZ };
}

export function cinemaPresets(hall: HallDims): Record<CinemaPreset, Pose> {
  const { rowsZ, screenZ, backZ, midZ } = cinemaGeometryDims(hall);
  return {
    full: {
      pos: [0, 5.2, backZ - 0.8],
      target: [0, 2.3, screenZ + rowsZ * 0.55],
    },
    front: { pos: [0, 1.7, CINEMA_FRONT_Z + 0.4], target: [0, 2.9, screenZ] },
    middle: { pos: [0, 2.0, midZ + 0.5], target: [0, 2.3, screenZ] },
    rear: {
      pos: [0, 3.0, CINEMA_FRONT_Z + rowsZ - 0.6],
      target: [0, 1.7, screenZ + 1],
    },
    screen: { pos: [0, 1.6, midZ - 1.5], target: [0, 3.15, screenZ] },
    selected: { pos: [0, 3.0, backZ - 4], target: [0, 1.5, midZ] },
  };
}

export function poseForSeat(seat: Seat): Pose {
  return {
    pos: [seat.pos[0] * 0.35, seat.pos[1] + 1.5, seat.pos[2] + 2.3],
    target: [seat.pos[0], seat.pos[1] + 0.55, seat.pos[2]],
  };
}

/** Cinematic scroll path: entrance → over the rows → close to the screen. */
function pathPose(progress: number, hall: HallDims): Pose {
  const { rowsZ, screenZ, backZ, midZ } = cinemaGeometryDims(hall);
  const waypoints: Pose[] = [
    { pos: [0, 6.2, backZ + 2.5], target: [0, 2.4, screenZ + rowsZ * 0.5] },
    { pos: [3.2, 3.6, midZ + rowsZ * 0.28], target: [0, 2.0, screenZ + 2] },
    { pos: [-2.4, 2.2, midZ - 1.2], target: [0.6, 1.7, screenZ + 1] },
    { pos: [0, 1.7, CINEMA_FRONT_Z + 1.6], target: [0, 3.1, screenZ] },
  ];
  const clamped = Math.min(0.9999, Math.max(0, progress));
  const seg = clamped * (waypoints.length - 1);
  const i = Math.floor(seg);
  const t = smooth(seg - i);
  const a = waypoints[i];
  const b = waypoints[Math.min(waypoints.length - 1, i + 1)];
  return {
    pos: lerp3(a.pos, b.pos, t),
    target: lerp3(a.target, b.target, t),
  };
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}
function lerp3(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}
function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface RigProps {
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
  pose: Pose;
  /** 0..1 while cinematic scroll drives the camera, null for manual control. */
  scrollProgress: number | null;
  /** Cinema hall dims — required only when cinematic scroll is used. */
  hall?: HallDims;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  reducedMotion?: boolean;
}

const ZOOM_EVENT = "ss:zoom";

export function triggerZoom(dir: 1 | -1) {
  window.dispatchEvent(new CustomEvent(ZOOM_EVENT, { detail: dir }));
}

/**
 * Smooth camera rig: preset transitions, scroll-driven flight and
 * target clamping so the user can never leave the auditorium.
 */
export function CameraRig({
  controlsRef,
  pose,
  scrollProgress,
  hall,
  bounds,
  reducedMotion,
}: RigProps) {
  const { camera } = useThree();
  const anim = useRef<{
    fromP: THREE.Vector3;
    toP: THREE.Vector3;
    fromT: THREE.Vector3;
    toT: THREE.Vector3;
    t: number;
  } | null>(null);
  const poseKey = `${pose.pos.join()}|${pose.target.join()}`;
  const lastKey = useRef<string | null>(null);

  // Start a transition whenever the requested pose changes.
  useEffect(() => {
    if (lastKey.current === null) {
      // First mount: if the camera isn't already at the requested pose
      // (e.g. remount after List view with a selection), glide there.
      lastKey.current = poseKey;
      const c = controlsRef.current;
      const toP = new THREE.Vector3(...pose.pos);
      const toT = new THREE.Vector3(...pose.target);
      if (c && camera.position.distanceTo(toP) > 0.4) {
        anim.current = {
          fromP: camera.position.clone(),
          toP,
          fromT: c.target.clone(),
          toT,
          t: 0,
        };
      } else if (c) {
        c.target.copy(toT);
      }
      return;
    }
    if (lastKey.current === poseKey) return;
    lastKey.current = poseKey;
    const c = controlsRef.current;
    anim.current = {
      fromP: camera.position.clone(),
      toP: new THREE.Vector3(...pose.pos),
      fromT: c ? c.target.clone() : new THREE.Vector3(),
      toT: new THREE.Vector3(...pose.target),
      t: 0,
    };
    if (reducedMotion && c) {
      camera.position.copy(anim.current.toP);
      c.target.copy(anim.current.toT);
      anim.current = null;
    }
  }, [poseKey, pose, camera, controlsRef, reducedMotion]);

  // Scrolling cancels any running preset transition so the path takes over.
  useEffect(() => {
    if (scrollProgress !== null) anim.current = null;
  }, [scrollProgress]);

  // Zoom buttons (wheel is reserved for cinematic scroll when active).
  useEffect(() => {
    const onZoom = (e: Event) => {
      const dir = (e as CustomEvent<number>).detail as 1 | -1;
      const c = controlsRef.current;
      if (!c) return;
      const offset = camera.position.clone().sub(c.target);
      const factor = dir > 0 ? 0.82 : 1.22;
      const next = offset.multiplyScalar(factor);
      const len = next.length();
      if (len < 1.1 || len > 46) return;
      camera.position.copy(c.target).add(next);
    };
    window.addEventListener(ZOOM_EVENT, onZoom);
    return () => window.removeEventListener(ZOOM_EVENT, onZoom);
  }, [camera, controlsRef]);

  useFrame((_, dt) => {
    const c = controlsRef.current;
    if (!c) return;

    if (anim.current) {
      const a = anim.current;
      a.t = Math.min(1, a.t + dt / (reducedMotion ? 0.2 : 1.15));
      const e = easeInOutCubic(a.t);
      camera.position.lerpVectors(a.fromP, a.toP, e);
      c.target.lerpVectors(a.fromT, a.toT, e);
      if (a.t >= 1) anim.current = null;
    } else if (scrollProgress !== null && hall) {
      const p = pathPose(scrollProgress, hall);
      const k = 1 - Math.exp(-dt * 5.5);
      camera.position.lerp(new THREE.Vector3(...p.pos), k);
      c.target.lerp(new THREE.Vector3(...p.target), k);
    } else {
      // Keep the look-at target inside the room while panning.
      c.target.x = THREE.MathUtils.clamp(c.target.x, bounds.minX, bounds.maxX);
      c.target.y = THREE.MathUtils.clamp(c.target.y, 0.4, 6);
      c.target.z = THREE.MathUtils.clamp(c.target.z, bounds.minZ, bounds.maxZ);
    }
    c.update();
  });

  return null;
}

export function useCinemaBounds(hall: HallDims & { width: number }) {
  return useMemo(() => {
    const { backZ, screenZ } = cinemaGeometryDims(hall);
    return {
      minX: -hall.width / 2,
      maxX: hall.width / 2,
      minZ: screenZ - 0.5,
      maxZ: backZ + 0.5,
    };
  }, [hall]);
}
