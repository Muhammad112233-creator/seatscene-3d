import { useMemo } from "react";
import * as THREE from "three";
import type { Aircraft } from "../../types";
import { cabinBands, cabinLength } from "../../services/seatService";
import { textTexture, windowTexture } from "../shared/geo";

interface Props {
  aircraft: Aircraft;
  theme: "light" | "dark";
}

const CY = 0.45; // fuselage centre height above the cabin floor

/**
 * Complete aircraft interior: fuselage shell, floor + aisle carpet, windows,
 * overhead bins, ceiling lighting, galley partitions, lavatories and class
 * curtains — sized from the data-driven aircraft layout.
 */
export function AircraftEnvironment({ aircraft, theme }: Props) {
  const R = aircraft.fuselageRadius;
  const L = cabinLength(aircraft);
  const bands = useMemo(() => cabinBands(aircraft), [aircraft]);
  const dim = theme === "dark" ? 0.85 : 1;

  const halfW = (y: number) =>
    Math.sqrt(Math.max(0.04, R * R - (y - CY) * (y - CY)));

  const floorW = halfW(0) * 2 - 0.06;
  const zFront = -L / 2 + 1.75;
  const zRear = L / 2 - 1.65;
  const binLen = zRear - zFront - 0.4;
  const binZ = (zFront + zRear) / 2;
  const binY = 1.92;
  const binX = halfW(binY) - 0.3;

  // Window instances along both sides
  const windowMatrices = useMemo(() => {
    const out: { pos: [number, number, number]; rotY: number }[] = [];
    const y = 1.16;
    const hw = halfW(y) - 0.035;
    for (let z = -L / 2 + 2.55; z < L / 2 - 2.1; z += 0.64) {
      out.push({ pos: [-hw, y, z], rotY: Math.PI / 2 });
      out.push({ pos: [hw, y, z], rotY: -Math.PI / 2 });
    }
    return out;
  }, [L, R]);

  const windowGeo = useMemo(() => new THREE.PlaneGeometry(0.27, 0.2), []);
  const windowTex = useMemo(() => windowTexture(), []);

  const curtains = bands.slice(1).map((b) => b.fromZ);
  const hwCurt = halfW(1.2);
  const aisleHalf = aircraft.aisleWidth / 2;
  const panelW = Math.max(0.5, hwCurt - aisleHalf - 0.04);

  const frontW = halfW(1.0) * 2 - 0.1;
  const doorW = 0.82;
  const sideW = (frontW - doorW) / 2;

  // Floor path-lighting dots along both aisle edges
  const pathLights = useMemo(() => {
    const out: { pos: [number, number, number] }[] = [];
    const x = aircraft.aisleWidth / 2 + 0.07;
    for (let z = -L / 2 + 2.4; z < L / 2 - 2.2; z += 1.35) {
      out.push({ pos: [-x, 0.014, z] });
      out.push({ pos: [x, 0.014, z] });
    }
    return out;
  }, [L, aircraft.aisleWidth]);

  // PSU details under the bins: alternating reading lights and air vents
  const psuLights = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let z = zFront + 0.8; z < zRear - 0.5; z += 1.28) {
      out.push([-(binX - 0.1), binY - 0.29, z]);
      out.push([binX - 0.1, binY - 0.29, z]);
    }
    return out;
  }, [zFront, zRear, binX, binY]);
  const psuVents = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let z = zFront + 0.4; z < zRear - 0.5; z += 1.28) {
      out.push([-(binX - 0.1), binY - 0.29, z + 0.64]);
      out.push([binX - 0.1, binY - 0.29, z + 0.64]);
    }
    return out;
  }, [zFront, zRear, binX, binY]);

  const psuDotGeo = useMemo(() => new THREE.CircleGeometry(0.03, 12), []);
  const psuVentGeo = useMemo(() => new THREE.CircleGeometry(0.045, 12), []);
  const psuDotMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffdca0", toneMapped: false }),
    [],
  );
  const psuVentMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#5b5b63", toneMapped: false }),
    [],
  );

  const pathGeo = useMemo(() => new THREE.CircleGeometry(0.028, 10), []);
  const pathMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffe6c2", toneMapped: false }),
    [],
  );

  const bulkTex = useMemo(
    () =>
      textTexture("SEATSCENE", {
        bg: "#0d1520",
        fg: "#cfe4f5",
        w: 256,
        h: 144,
        bold: true,
        font: "30",
      }),
    [],
  );

  return (
    <group>
      {/* Cabin floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[floorW, L - 0.4]} />
        <meshStandardMaterial color="#26262b" roughness={0.97} metalness={0} />
      </mesh>
      {/* aisle carpet */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.008, 0]}>
        <planeGeometry args={[aircraft.aisleWidth + 0.12, L - 1.2]} />
        <meshStandardMaterial color="#16161a" roughness={0.98} />
      </mesh>
      {/* subtle centre guide line down the aisle */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0]}>
        <planeGeometry args={[0.09, L - 1.8]} />
        <meshStandardMaterial color="#26262e" roughness={0.95} />
      </mesh>
      {/* warm floor cove strips along the fuselage edges */}
      {[-1, 1].map((side) => (
        <mesh
          key={`cove-${side}`}
          position={[side * (halfW(0.12) - 0.1), 0.1, 0]}
          rotation-y={side === -1 ? Math.PI / 2 : -Math.PI / 2}
        >
          <planeGeometry args={[L - 2.4, 0.05]} />
          <meshBasicMaterial
            color="#e8c99a"
            transparent
            opacity={0.35 * dim}
            toneMapped={false}
          />
        </mesh>
      ))}
      {/* aisle path lights (instanced) */}
      <instancedMesh
        args={[pathGeo, pathMat, pathLights.length]}
        ref={(inst) => {
          if (!inst) return;
          const m = new THREE.Matrix4();
          const q = new THREE.Quaternion().setFromEuler(
            new THREE.Euler(-Math.PI / 2, 0, 0),
          );
          const s = new THREE.Vector3(1, 1, 1);
          const p = new THREE.Vector3();
          pathLights.forEach((item, i) => {
            p.set(...item.pos);
            m.compose(p, q, s);
            inst.setMatrixAt(i, m);
          });
          inst.instanceMatrix.needsUpdate = true;
        }}
      />

      {/* Fuselage shell (seen from inside) */}
      <mesh rotation-x={Math.PI / 2} position={[0, CY, 0]}>
        <cylinderGeometry args={[R, R, L, 30, 1, true]} />
        <meshStandardMaterial
          color={theme === "dark" ? "#c9c9cf" : "#dedee3"}
          side={THREE.DoubleSide}
          roughness={0.78}
          metalness={0.05}
        />
      </mesh>
      {/* nose & tail bulkheads */}
      <mesh position={[0, CY, -L / 2]}>
        <circleGeometry args={[R, 30]} />
        <meshStandardMaterial color="#3a3a40" roughness={0.9} />
      </mesh>
      <mesh position={[0, CY, L / 2]} rotation-y={Math.PI}>
        <circleGeometry args={[R, 30]} />
        <meshStandardMaterial color="#3a3a40" roughness={0.9} />
      </mesh>

      {/* Ceiling light strip */}
      <mesh position={[0, CY + R - 0.24, binZ]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[0.8, binLen - 1.6]} />
        <meshBasicMaterial color="#f6ecdc" />
      </mesh>
      <mesh position={[0, CY + R - 0.3, binZ]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[1.5, binLen - 0.6]} />
        <meshBasicMaterial
          color="#ffe9c9"
          transparent
          opacity={0.09 * dim}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Overhead bins + PSU strips */}
      {[-1, 1].map((side) => (
        <group
          key={`bin-${side}`}
          position={[side * binX, binY, binZ]}
          rotation-z={side * -0.17}
        >
          <mesh castShadow>
            <boxGeometry args={[0.52, 0.44, binLen]} />
            <meshStandardMaterial
              color="#e7e7ea"
              roughness={0.6}
              metalness={0.05}
            />
          </mesh>
          <mesh position={[0, -0.235, 0]}>
            <boxGeometry args={[0.5, 0.05, binLen]} />
            <meshStandardMaterial color="#b9b9bf" roughness={0.7} />
          </mesh>
          <mesh position={[side * -0.06, -0.265, 0]}>
            <boxGeometry args={[0.28, 0.02, binLen - 0.3]} />
            <meshStandardMaterial color="#8f8f96" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Windows */}
      <instancedMesh
        args={[windowGeo, undefined, windowMatrices.length]}
        ref={(inst) => {
          if (!inst) return;
          const m = new THREE.Matrix4();
          const q = new THREE.Quaternion();
          const s = new THREE.Vector3(1, 1, 1);
          const p = new THREE.Vector3();
          windowMatrices.forEach((w, i) => {
            q.setFromEuler(new THREE.Euler(0, w.rotY, 0));
            p.set(...w.pos);
            m.compose(p, q, s);
            inst.setMatrixAt(i, m);
          });
          inst.instanceMatrix.needsUpdate = true;
          inst.material = new THREE.MeshBasicMaterial({
            map: windowTex,
            transparent: true,
            side: THREE.DoubleSide,
            toneMapped: false,
            depthWrite: false,
          });
        }}
      />

      {/* Front galley partition + doorway */}
      <mesh position={[-(doorW / 2 + sideW / 2), 1.05, zFront]} castShadow>
        <boxGeometry args={[sideW, 2.1, 0.08]} />
        <meshStandardMaterial color="#d3d3d8" roughness={0.75} />
      </mesh>
      <mesh position={[doorW / 2 + sideW / 2, 1.05, zFront]} castShadow>
        <boxGeometry args={[sideW, 2.1, 0.08]} />
        <meshStandardMaterial color="#d3d3d8" roughness={0.75} />
      </mesh>
      <mesh position={[0, 2.22, zFront]}>
        <boxGeometry args={[frontW, 0.35, 0.08]} />
        <meshStandardMaterial color="#d3d3d8" roughness={0.75} />
      </mesh>
      {/* cockpit door */}
      <mesh position={[0, 1.0, -L / 2 + 0.1]}>
        <planeGeometry args={[1.1, 2.0]} />
        <meshStandardMaterial color="#4a4a52" roughness={0.85} />
      </mesh>
      {/* galley carts */}
      {[-0.95, 0.95].map((x) => (
        <mesh key={`cart-f-${x}`} position={[x, 0.9, -L / 2 + 0.95]} castShadow>
          <boxGeometry args={[0.62, 1.8, 0.7]} />
          <meshStandardMaterial
            color="#9a9aa2"
            roughness={0.55}
            metalness={0.25}
          />
        </mesh>
      ))}

      {/* Rear partition + lavatories */}
      <mesh position={[-(doorW / 2 + sideW / 2), 1.05, zRear]} castShadow>
        <boxGeometry args={[sideW, 2.1, 0.08]} />
        <meshStandardMaterial color="#d3d3d8" roughness={0.75} />
      </mesh>
      <mesh position={[doorW / 2 + sideW / 2, 1.05, zRear]} castShadow>
        <boxGeometry args={[sideW, 2.1, 0.08]} />
        <meshStandardMaterial color="#d3d3d8" roughness={0.75} />
      </mesh>
      <mesh position={[0, 2.22, zRear]}>
        <boxGeometry args={[frontW, 0.35, 0.08]} />
        <meshStandardMaterial color="#d3d3d8" roughness={0.75} />
      </mesh>
      {[-1.15, 1.15].map((x) => (
        <group key={`lav-${x}`}>
          <mesh position={[x, 1.0, L / 2 - 0.75]} rotation-y={Math.PI}>
            <planeGeometry args={[0.7, 1.95]} />
            <meshStandardMaterial color="#c6c6cc" roughness={0.8} />
          </mesh>
          <mesh position={[x, 1.62, L / 2 - 0.76]} rotation-y={Math.PI}>
            <planeGeometry args={[0.2, 0.12]} />
            <meshBasicMaterial color="#7fb6d9" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.9, L / 2 - 0.7]} castShadow>
        <boxGeometry args={[0.6, 1.8, 0.7]} />
        <meshStandardMaterial
          color="#9a9aa2"
          roughness={0.55}
          metalness={0.25}
        />
      </mesh>

      {/* Class curtains */}
      {curtains.map((z, i) => (
        <group key={`curtain-${i}`}>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * (aisleHalf + panelW / 2), 1.2, z]}
              rotation-y={side * 0.1}
              castShadow={false}
            >
              <planeGeometry args={[panelW, 2.3]} />
              <meshStandardMaterial
                color={theme === "dark" ? "#b9b6ae" : "#e6e3db"}
                transparent
                opacity={0.88}
                side={THREE.DoubleSide}
                roughness={1}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* PSU reading lights + air vents under the bins (instanced) */}
      <instancedMesh
        args={[psuDotGeo, psuDotMat, psuLights.length]}
        ref={(inst) => {
          if (!inst) return;
          const m = new THREE.Matrix4();
          const q = new THREE.Quaternion().setFromEuler(
            new THREE.Euler(Math.PI / 2, 0, 0),
          );
          const s = new THREE.Vector3(1, 1, 1);
          const p = new THREE.Vector3();
          psuLights.forEach((pos, i) => {
            p.set(...pos);
            m.compose(p, q, s);
            inst.setMatrixAt(i, m);
          });
          inst.instanceMatrix.needsUpdate = true;
        }}
      />
      <instancedMesh
        args={[psuVentGeo, psuVentMat, psuVents.length]}
        ref={(inst) => {
          if (!inst) return;
          const m = new THREE.Matrix4();
          const q = new THREE.Quaternion().setFromEuler(
            new THREE.Euler(Math.PI / 2, 0, 0),
          );
          const s = new THREE.Vector3(1, 1, 1);
          const p = new THREE.Vector3();
          psuVents.forEach((pos, i) => {
            p.set(...pos);
            m.compose(p, q, s);
            inst.setMatrixAt(i, m);
          });
          inst.instanceMatrix.needsUpdate = true;
        }}
      />

      {/* Bulkhead monitor panel at the first class boundary */}
      <mesh position={[0, 1.5, bands[0].toZ + 0.02]}>
        <planeGeometry args={[1.4, 0.8]} />
        <meshBasicMaterial map={bulkTex} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.5, bands[0].toZ + 0.05]}>
        <planeGeometry args={[2.0, 1.2]} />
        <meshBasicMaterial
          color="#7fb6d9"
          transparent
          opacity={0.12 * dim}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* ── Lighting ── */}
      <ambientLight intensity={theme === "dark" ? 0.5 : 0.62} />
      <hemisphereLight
        args={["#eaf0f7", "#1c1c20", theme === "dark" ? 0.42 : 0.58]}
      />
      <directionalLight
        position={[3, 6, L * 0.25]}
        intensity={theme === "dark" ? 0.4 : 0.6}
        color="#f2f5fa"
        castShadow={theme !== "dark"}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0005}
      />
      <pointLight
        position={[0, CY + R - 0.5, -L / 5]}
        intensity={11 * dim}
        distance={13}
        decay={2}
        color="#ffe7c4"
      />
      <pointLight
        position={[0, CY + R - 0.5, L / 5]}
        intensity={11 * dim}
        distance={13}
        decay={2}
        color="#ffe7c4"
      />
      <pointLight
        position={[0, 1.6, zFront + 1.4]}
        intensity={7 * dim}
        distance={9}
        decay={2}
        color="#cfe4ff"
      />
    </group>
  );
}
