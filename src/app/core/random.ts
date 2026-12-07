/** FNV-1a style string hash, used to seed the generator from stable keys. */
export function hash32(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** mulberry32 — small, fast, deterministic PRNG. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic value in [0, 1) for any key. */
export function unit(key: string): number {
  return seeded(hash32(key))();
}

/** Deterministic pick from a list. */
export function pick<T>(key: string, items: readonly T[]): T {
  const index = Math.floor(unit(key) * items.length) % items.length;
  return items[index] as T;
}

/** Deterministic value in [min, max). */
export function between(key: string, min: number, max: number): number {
  return min + unit(key) * (max - min);
}
