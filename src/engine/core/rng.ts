/**
 * Deterministic RNG for the simulation engine.
 *
 * API: rng(seed, stream, tick, index) -> number in [0, 1)
 *
 * Implementation: 32-bit mix function (SplitMix32-style finalizer) fed with
 * seed, a stable FNV-1a hash of the stream name, tick and index. Each
 * dimension is mixed so nearby inputs do not correlate.
 *
 * Non-cryptographic by design. No Math.random(), no Date.now().
 */

const UINT32_MAX = 0x1_0000_0000;

function toUint32(value: number): number {
  return value >>> 0;
}

function mix32(value: number): number {
  let x = toUint32(value + 0x9e37_79b9);
  x = toUint32(Math.imul(x ^ (x >>> 16), 0x85eb_ca6b));
  x = toUint32(Math.imul(x ^ (x >>> 13), 0xc2b2_ae35));
  return toUint32(x ^ (x >>> 16));
}

function hashString(value: string): number {
  let hash = 0x811c_9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x0100_0193);
  }
  return toUint32(hash);
}

export type RngStream = 'weather' | 'market' | 'geology' | 'incidents' | 'events' | (string & {});

/**
 * Returns a deterministic pseudo-random number in [0, 1) for a given
 * (seed, stream, tick, index) coordinate.
 */
export function rng(seed: number, stream: RngStream, tick: number, index: number): number {
  let x = toUint32(seed);
  x = mix32(x ^ hashString(stream));
  x = mix32(x ^ toUint32(tick));
  x = mix32(x ^ toUint32(index));
  return x / UINT32_MAX;
}

/**
 * Deterministic integer in [min, max] (inclusive).
 */
export function rngInt(
  seed: number,
  stream: RngStream,
  tick: number,
  index: number,
  min: number,
  max: number,
): number {
  const low = Math.ceil(min);
  const high = Math.floor(max);
  if (high < low) {
    throw new RangeError(`rngInt: invalid range [${min}, ${max}]`);
  }
  const span = high - low + 1;
  return low + Math.floor(rng(seed, stream, tick, index) * span);
}

export function hashStreamName(value: string): number {
  return hashString(value);
}
