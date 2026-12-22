import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { CinemaHall } from "../../types";
import { cinemaScreenTexture, textTexture } from "../shared/geo";
import { CINEMA_FRONT_Z } from "../../services/seatService";

interface Props {
  hall: CinemaHall;
  theme: "light" | "dark";
  reduced?: boolean;
}

/** Soft radial glow used for the screen's breathing light. */
let glowTexCache: THREE.CanvasTexture | null = null;
function softGlowTexture(): THREE.CanvasTexture {
  if (glowTexCache) return glowTexCache;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(215,238,255,0.95)");
  g.addColorStop(0.4, "rgba(150,200,230,0.38)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  glowTexCache = tex;
  return tex;
}

/** Subtle living light on the cinema screen: breathing glow + drifting hotspot. */
function ScreenAtmosphere({
  z,
  w,
  h,
  dim,
  reduced,
}: {
  z: number;
  w: number;
  h: number;
  dim: number;
  reduced: boolean;
}) {
  const glowRef = useRef<THREE.Mesh>(null);
  const spotRef = useRef<THREE.Mesh>(null);
  const spotTex = useMemo(() => softGlowTexture(), []);
  useFrame((state) => {
    if (reduced) return;
    const t = state.clock.elapsedTime;
    const glow = glowRef.current;
    if (glow)
      (glow.material as THREE.MeshBasicMaterial).opacity =
        (0.1 + Math.sin(t * 0.7) * 0.028) * dim;
    const spot = spotRef.current;
    if (spot) spot.position.x = Math.sin(t * 0.17) * w * 0.16;
  });
  return (
    <group>
      <mesh ref={glowRef} position={[0, 3.15, z + 0.35]}>
        <planeGeometry args={[w + 1, h + 1]} />
        <meshBasicMaterial
          color="#7fb6d9"
          transparent
          opacity={0.1 * dim}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={spotRef} position={[0, 3.0, z + 0.18]}>
        <planeGeometry args={[w * 0.72, h * 0.6]} />
        <meshBasicMaterial
          map={spotTex}
          transparent
          opacity={0.4 * dim}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/**
 * The full cinema auditorium: stepped floor, screen + stage, walls with
 * acoustic panels, ceiling, aisle lighting, exit signs and row markers.
 */
export function CinemaEnvironment({ hall, theme, reduced = false }: Props) {
  const totalSeats = hall.blocks.reduce((a, b) => a + b, 0);
  const blocksWidth =
    totalSeats * hall.seatWidth + (hall.blocks.length - 1) * hall.aisleWidth;
  const platformW = blocksWidth + 2.0;
  const hallW = platformW + 2.6;
  const rowsZ = hall.rows * hall.rowPitch;
  const screenZ = CINEMA_FRONT_Z - 6.6;
  const backZ = CINEMA_FRONT_Z + rowsZ + 3.4;
  const depth = backZ - (screenZ - 1.6);
  const centerZ = (backZ + screenZ - 1.6) / 2;
  const hallH = hall.rows > 8 ? 7.4 : 6.4;

  const dim = theme === "dark" ? 0.82 : 1;

  const rowLetters = useMemo(() => {
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    return Array.from(
      { length: hall.rows },
      (_, i) => letters[i] ?? String(i + 1),
    );
  }, [hall.rows]);

  const screenTex = useMemo(() => cinemaScreenTexture(), []);

  // z-positions for recessed ceiling downlights
  const canZs = useMemo(() => {
    const out: number[] = [];
    for (let z = screenZ + 2.6; z <= backZ - 2; z += 2.7) out.push(z);
    return out;
  }, [screenZ, backZ]);

  // Aisle x-ranges (between blocks + side aisles)
  const aisles = useMemo(() => {
    const ranges: [number, number][] = [];
    let cursor = -blocksWidth / 2;
    for (let b = 0; b < hall.blocks.length; b++) {
      cursor += hall.blocks[b] * hall.seatWidth;
      if (b < hall.blocks.length - 1) {
        ranges.push([cursor, cursor + hall.aisleWidth]);
        cursor += hall.aisleWidth;
      }
    }
    // side aisles
    ranges.push([-platformW / 2, -blocksWidth / 2]);
    ranges.push([blocksWidth / 2, platformW / 2]);
    return ranges;
  }, [hall, blocksWidth, platformW]);

  const risers = useMemo(() => {
    const out: { y: number; z: number; h: number }[] = [];
    for (let r = 0; r < hall.rows; r++) {
      out.push({
        h: (r + 1) * hall.riser,
        z: CINEMA_FRONT_Z + r * hall.rowPitch + hall.rowPitch / 2,
        y: 0,
      });
    }
    return out;
  }, [hall]);

  const wallPanels = useMemo(() => {
    const items: { pos: [number, number, number]; rotY: number }[] = [];
    const panelH = 2.4;
    const spacing = 1.35;
    for (let z = screenZ + 1.5; z < backZ - 0.6; z += spacing) {
      for (const side of [-1, 1]) {
        items.push({
          pos: [side * (hallW / 2 - 0.06), 2.5, z],
          rotY: side === -1 ? Math.PI / 2 : -Math.PI / 2,
        });
        items.push({
          pos: [side * (hallW / 2 - 0.06), 5.1, z],
          rotY: side === -1 ? Math.PI / 2 : -Math.PI / 2,
        });
      }
      void panelH;
    }
    return items;
  }, [screenZ, backZ, hallW]);

  const panelGeo = useMemo(() => new THREE.BoxGeometry(1.1, 2.0, 0.09), []);
  const panelMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#2b2b31", roughness: 0.9 }),
    [],
  );

  return (
    <group>
      {/* Floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, centerZ]} receiveShadow>
        <planeGeometry args={[hallW, depth]} />
        <meshStandardMaterial color="#17171a" roughness={0.95} metalness={0} />
      </mesh>

      {/* Stepped platforms (one per row) */}
      {risers.map((r, i) => (
        <mesh
          key={`riser-${i}`}
          position={[0, r.h / 2, r.z]}
          receiveShadow
          castShadow={false}
        >
          <boxGeometry args={[platformW, r.h, hall.rowPitch]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? "#1d1d21" : "#212126"}
            roughness={0.94}
          />
        </mesh>
      ))}

      {/* Aisle step-edge lighting */}
      {risers.map((r, i) => (
        <mesh
          key={`strip-${i}`}
          position={[0, r.h + 0.006, r.z - hall.rowPitch / 2 + 0.03]}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={[platformW - 0.3, 0.05]} />
          <meshBasicMaterial color="#6b5136" transparent opacity={0.9 * dim} />
        </mesh>
      ))}

      {/* Stage + screen */}
      <mesh position={[0, 0.18, screenZ - 1.1]} receiveShadow castShadow>
        <boxGeometry args={[blocksWidth + 1.6, 0.36, 2.2]} />
        <meshStandardMaterial color="#141417" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.15, screenZ]}>
        <planeGeometry args={[blocksWidth + 2.4, 5.6]} />
        <meshBasicMaterial map={screenTex} toneMapped={false} />
      </mesh>
      {/* screen frame */}
      <mesh position={[0, 3.15, screenZ - 0.06]}>
        <planeGeometry args={[blocksWidth + 2.8, 6.0]} />
        <meshStandardMaterial color="#08080a" roughness={0.85} />
      </mesh>
      {/* soft screen glow (animated) */}
      <ScreenAtmosphere
        z={screenZ}
        w={blocksWidth + 2.4}
        h={5.6}
        dim={dim}
        reduced={reduced}
      />

      {/* stage curtains flanking the screen */}
      {[-1, 1].map((side) => (
        <mesh
          key={`curtain-${side}`}
          position={[
            side * ((blocksWidth + 2.4) / 2 + 0.42),
            3.15,
            screenZ + 0.12,
          ]}
        >
          <boxGeometry args={[0.78, 6.15, 0.2]} />
          <meshStandardMaterial color="#27272d" roughness={1} />
        </mesh>
      ))}

      {/* stage footlights */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh
          key={`foot-${i}`}
          position={[(i - 4) * ((blocksWidth + 0.6) / 8), 0.4, screenZ - 0.16]}
        >
          <sphereGeometry args={[0.035, 10, 8]} />
          <meshBasicMaterial color="#ffcf96" toneMapped={false} />
        </mesh>
      ))}

      {/* Walls */}
      <mesh
        position={[-hallW / 2, hallH / 2, centerZ]}
        rotation-y={Math.PI / 2}
        receiveShadow
      >
        <planeGeometry args={[depth, hallH]} />
        <meshStandardMaterial color="#232327" roughness={0.93} />
      </mesh>
      <mesh
        position={[hallW / 2, hallH / 2, centerZ]}
        rotation-y={-Math.PI / 2}
        receiveShadow
      >
        <planeGeometry args={[depth, hallH]} />
        <meshStandardMaterial color="#232327" roughness={0.93} />
      </mesh>
      <mesh position={[0, hallH / 2, backZ]} rotation-y={Math.PI} receiveShadow>
        <planeGeometry args={[hallW, hallH]} />
        <meshStandardMaterial color="#1f1f23" roughness={0.93} />
      </mesh>
      {/* front wall behind screen */}
      <mesh position={[0, hallH / 2, screenZ - 0.25]}>
        <planeGeometry args={[hallW, hallH]} />
        <meshStandardMaterial color="#161619" roughness={0.95} />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, hallH, centerZ]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[hallW, depth]} />
        <meshStandardMaterial color="#141416" roughness={0.96} />
      </mesh>

      {/* Ceiling light strips */}
      {[-0.28, 0, 0.28].map((f, i) => (
        <mesh
          key={`ceil-${i}`}
          position={[f * hallW, hallH - 0.04, centerZ]}
          rotation-x={Math.PI / 2}
        >
          <planeGeometry args={[0.16, depth * 0.86]} />
          <meshBasicMaterial color="#3a3a40" transparent opacity={0.85 * dim} />
        </mesh>
      ))}

      {/* Warm cove lighting where walls meet the ceiling */}
      {[-1, 1].map((side) => (
        <mesh
          key={`cove-${side}`}
          position={[side * (hallW / 2 - 0.07), hallH - 0.16, centerZ]}
          rotation-y={side === -1 ? Math.PI / 2 : -Math.PI / 2}
        >
          <planeGeometry args={[depth - 0.5, 0.07]} />
          <meshBasicMaterial
            color="#d9a05f"
            transparent
            opacity={0.5 * dim}
            toneMapped={false}
          />
        </mesh>
      ))}
      <mesh position={[0, hallH - 0.16, backZ - 0.07]} rotation-y={Math.PI}>
        <planeGeometry args={[hallW - 0.4, 0.07]} />
        <meshBasicMaterial
          color="#d9a05f"
          transparent
          opacity={0.45 * dim}
          toneMapped={false}
        />
      </mesh>

      {/* Recessed ceiling downlights + soft light cones */}
      {canZs.map((z, i) =>
        [-1, 1].map((side) => (
          <group key={`can-${i}-${side}`}>
            <mesh
              position={[side * hallW * 0.24, hallH - 0.03, z]}
              rotation-x={Math.PI / 2}
            >
              <circleGeometry args={[0.1, 16]} />
              <meshBasicMaterial color="#f4ecdd" toneMapped={false} />
            </mesh>
            <mesh position={[side * hallW * 0.24, hallH - 1.15, z]}>
              <coneGeometry args={[0.7, 2.24, 18, 1, true]} />
              <meshBasicMaterial
                color="#efe4d0"
                transparent
                opacity={0.036 * dim}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
        )),
      )}

      {/* Projector port, glow and light beam */}
      <mesh position={[0, 4.5, backZ - 0.1]}>
        <planeGeometry args={[0.7, 0.4]} />
        <meshBasicMaterial color="#e8f0fa" toneMapped={false} />
      </mesh>
      <mesh position={[0, 4.5, backZ - 0.17]}>
        <planeGeometry args={[1.5, 1.0]} />
        <meshBasicMaterial
          color="#b7d2ea"
          transparent
          opacity={0.15 * dim}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh
        position={[0, (4.5 + 3.15) / 2, (backZ + screenZ) / 2]}
        rotation-x={-Math.PI / 2}
      >
        <cylinderGeometry
          args={[(blocksWidth + 2.4) / 2, 0.3, backZ - screenZ, 26, 1, true]}
        />
        <meshBasicMaterial
          color="#cfe0f2"
          transparent
          opacity={0.05 * dim}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Loudspeakers on the rear wall */}
      {[-1, 1].map((side) => (
        <group
          key={`spk-${side}`}
          position={[side * hallW * 0.26, 3.4, backZ - 0.14]}
        >
          <mesh>
            <boxGeometry args={[0.55, 0.85, 0.16]} />
            <meshStandardMaterial color="#17171b" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, -0.09]} rotation-y={Math.PI}>
            <planeGeometry args={[0.44, 0.7]} />
            <meshStandardMaterial color="#33333a" roughness={1} />
          </mesh>
        </group>
      ))}

      {/* Acoustic wall panels (instanced) */}
      <instancedMesh
        args={[panelGeo, panelMat, wallPanels.length]}
        receiveShadow
        ref={(inst) => {
          if (!inst) return;
          const m = new THREE.Matrix4();
          const q = new THREE.Quaternion();
          const s = new THREE.Vector3(1, 1, 1);
          const p = new THREE.Vector3();
          wallPanels.forEach((item, i) => {
            q.setFromEuler(new THREE.Euler(0, item.rotY, 0));
            p.set(...item.pos);
            m.compose(p, q, s);
            inst.setMatrixAt(i, m);
          });
          inst.instanceMatrix.needsUpdate = true;
        }}
      />

      {/* Exit signs */}
      {[
        {
          pos: [-hallW / 2 + 0.1, 4.6, backZ - 2.2] as [number, number, number],
          rotY: Math.PI / 2,
        },
        {
          pos: [hallW / 2 - 0.1, 4.6, backZ - 2.2] as [number, number, number],
          rotY: -Math.PI / 2,
        },
        {
          pos: [0, 4.6, backZ - 0.1] as [number, number, number],
          rotY: Math.PI,
        },
      ].map((e, i) => (
        <mesh key={`exit-${i}`} position={e.pos} rotation-y={e.rotY}>
          <planeGeometry args={[1.05, 0.4]} />
          <meshBasicMaterial
            map={textTexture("EXIT", {
              bg: "#04140a",
              fg: "#37e27c",
              w: 256,
              h: 96,
              border: "#0a2e18",
            })}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Row letter plaques at the platform edges */}
      {rowLetters.map((letter, r) =>
        [-1, 1].map((side) => (
          <mesh
            key={`row-${letter}-${side}`}
            position={[
              side * (platformW / 2 + 0.02),
              (r + 1) * hall.riser + 0.55,
              CINEMA_FRONT_Z + r * hall.rowPitch,
            ]}
            rotation-y={side === -1 ? Math.PI / 2 : -Math.PI / 2}
          >
            <planeGeometry args={[0.5, 0.4]} />
            <meshBasicMaterial
              map={textTexture(letter, {
                bg: "#101013",
                fg: "#e5e5e5",
                w: 128,
                h: 100,
                border: "#3a3a40",
              })}
              toneMapped={false}
            />
          </mesh>
        )),
      )}

      {/* Sconces on side walls */}
      {[screenZ + 4, centerZ, backZ - 3.5].map((z, i) =>
        [-1, 1].map((side) => (
          <mesh
            key={`sconce-${i}-${side}`}
            position={[side * (hallW / 2 - 0.12), 4.0, z]}
            rotation-y={side === -1 ? Math.PI / 2 : -Math.PI / 2}
          >
            <planeGeometry args={[0.5, 0.9]} />
            <meshBasicMaterial
              color="#c9905a"
              transparent
              opacity={0.75 * dim}
              toneMapped={false}
            />
          </mesh>
        )),
      )}

      {/* ── Lighting ── */}
      <ambientLight intensity={theme === "dark" ? 0.32 : 0.45} />
      <hemisphereLight
        args={["#cfd8e3", "#141416", theme === "dark" ? 0.32 : 0.5]}
      />
      <directionalLight
        position={[5, hallH - 0.6, backZ - 5]}
        intensity={theme === "dark" ? 0.35 : 0.55}
        color="#e8eef6"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-camera-left={-blocksWidth}
        shadow-camera-right={blocksWidth}
        shadow-camera-top={blocksWidth}
        shadow-camera-bottom={-blocksWidth}
        shadow-bias={-0.0006}
      />
      {/* screen light spilling onto the audience */}
      <pointLight
        position={[-3.5, 3.2, screenZ + 1.6]}
        intensity={26 * dim}
        distance={26}
        decay={2}
        color="#9cc4e8"
      />
      <pointLight
        position={[3.5, 3.2, screenZ + 1.6]}
        intensity={26 * dim}
        distance={26}
        decay={2}
        color="#9cc4e8"
      />
      {/* warm wall sconces */}
      <pointLight
        position={[-hallW / 2 + 0.6, 4.0, centerZ]}
        intensity={9 * dim}
        distance={12}
        decay={2}
        color="#ffb26b"
      />
      <pointLight
        position={[hallW / 2 - 0.6, 4.0, centerZ]}
        intensity={9 * dim}
        distance={12}
        decay={2}
        color="#ffb26b"
      />
    </group>
  );
}
