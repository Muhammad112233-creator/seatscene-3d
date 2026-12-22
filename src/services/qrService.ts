import { hashString } from "../utils/hash";

/**
 * Renders a QR-code-style demo matrix. This is a decorative, deterministic
 * pattern (finder patterns + hash-driven data modules) used to visually mark
 * demo tickets — it does not encode a real URL.
 */
export function qrMatrix(text: string, size = 25): boolean[][] {
  const m: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false),
  );

  const placeFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const edge = x === 0 || x === 6 || y === 0 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        m[oy + y][ox + x] = edge || core;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(size - 7, 0);
  placeFinder(0, size - 7);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    m[6][i] = i % 2 === 0;
    m[i][6] = i % 2 === 0;
  }

  // Data area from a seeded stream
  let seed = hashString(text) || 1;
  const nextBit = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed >>> 31 === 1;
  };

  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inFinder(x, y) || x === 6 || y === 6) continue;
      m[y][x] = nextBit();
    }
  }

  // Alignment pattern bottom-right
  const ax = size - 9;
  const ay = size - 9;
  for (let y = -2; y <= 2; y++) {
    for (let x = -2; x <= 2; x++) {
      const edge = Math.abs(x) === 2 || Math.abs(y) === 2;
      const core = x === 0 && y === 0;
      m[ay + y][ax + x] = edge || core;
    }
  }

  return m;
}
