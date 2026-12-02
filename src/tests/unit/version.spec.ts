import { describe, expect, it } from 'vitest';

import { ENGINE_VERSION, SCHEMA_VERSION } from '@/engine/core/version';

describe('engine version contract', () => {
  it('exposes a semantic engine version', () => {
    expect(ENGINE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('exposes a positive integer schema version', () => {
    expect(Number.isInteger(SCHEMA_VERSION)).toBe(true);
    expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(1);
  });
});
