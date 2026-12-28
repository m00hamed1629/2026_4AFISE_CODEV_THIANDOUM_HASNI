/**
 * Version of the simulation engine, surfaced in the UI so that a bug report
 * always carries the exact build it was produced with.
 */
export const ENGINE_VERSION = '0.3.0';

/**
 * Version of the persisted game state schema. Bumped on every breaking change
 * to the save format; the save loader refuses unknown versions.
 */
export const SCHEMA_VERSION = 4;

/**
 * Version of the deterministic grade generator. A change to the grade formula
 * must bump this value so saved campaigns can detect incompatibility.
 */
export const GEOLOGY_VERSION = 1;
