// Small deterministic string hash (djb2 variant) used for demo availability.
export function hashString(str: string): number {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  }
  return h >>> 0;
}

/** Stable 0..999 value for a key. */
export function hashKey(str: string): number {
  return hashString(str) % 1000;
}

/** Random-looking but reproducible 0..1 float. */
export function hashUnit(str: string): number {
  return hashString(str) / 4294967296;
}
