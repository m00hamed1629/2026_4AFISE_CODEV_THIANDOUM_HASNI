import { describe, expect, it } from 'vitest';

import { canonicalStringify, fnv1a32, hashState } from '../../engine/core/hash';
import { rng, rngInt } from '../../engine/core/rng';

describe('rng', () => {
  it('is deterministic for the same seed, stream, tick and index', () => {
    expect(rng(42, 'weather', 0, 0)).toBe(rng(42, 'weather', 0, 0));
    expect(rng(42, 'weather', 10, 3)).toBe(rng(42, 'weather', 10, 3));
  });

  it('matches golden values (regression)', () => {
    expect(rng(42, 'weather', 0, 0)).toBeCloseTo(0.8148624808527529, 12);
    expect(rng(42, 'weather', 0, 1)).toBeCloseTo(0.5996398630086333, 12);
    expect(rng(42, 'weather', 1, 0)).toBeCloseTo(0.4649369134567678, 12);
    expect(rng(42, 'market', 0, 0)).toBeCloseTo(0.9411631189286709, 12);
    expect(rng(7, 'weather', 0, 0)).toBeCloseTo(0.7143325130455196, 12);
    expect(rng(42, 'weather', 100, 5)).toBeCloseTo(0.11462410353124142, 12);
  });

  it('returns values in [0, 1)', () => {
    for (let tick = 0; tick < 200; tick += 1) {
      const value = rng(99, 'sample', tick, tick % 7);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('keeps independent streams independent', () => {
    const weather = Array.from({ length: 8 }, (_, i) => rng(42, 'weather', 0, i));
    const market = Array.from({ length: 8 }, (_, i) => rng(42, 'market', 0, i));
    expect(weather).not.toEqual(market);
  });

  it('derives integer rolls in the inclusive range', () => {
    for (let i = 0; i < 100; i += 1) {
      const roll = rngInt(1, 'dice', 0, i, 1, 6);
      expect(Number.isInteger(roll)).toBe(true);
      expect(roll).toBeGreaterThanOrEqual(1);
      expect(roll).toBeLessThanOrEqual(6);
    }
  });
});

describe('canonicalStringify', () => {
  it('sorts object keys recursively', () => {
    const a = { b: 1, a: { d: 2, c: 3 } };
    const b = { a: { c: 3, d: 2 }, b: 1 };
    expect(canonicalStringify(a)).toBe(canonicalStringify(b));
    expect(canonicalStringify(a)).toBe('{"a":{"c":3,"d":2},"b":1}');
  });

  it('preserves array order', () => {
    expect(canonicalStringify([3, 1, 2])).toBe('[3,1,2]');
  });
});

describe('hashState', () => {
  it('returns the same hash for equivalent objects', () => {
    expect(hashState({ b: 1, a: 2 })).toBe(hashState({ a: 2, b: 1 }));
  });

  it('returns different hashes for different states', () => {
    expect(hashState({ tick: 1, cash: 10 })).not.toBe(hashState({ tick: 2, cash: 10 }));
  });

  it('is a stable 8-char hex FNV-1a hash', () => {
    expect(fnv1a32('filon')).toMatch(/^[0-9a-f]{8}$/);
    expect(hashState({ ok: true })).toMatch(/^[0-9a-f]{8}$/);
  });
});
