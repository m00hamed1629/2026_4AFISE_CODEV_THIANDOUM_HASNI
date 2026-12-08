/**
 * Canonical JSON serialization and stable hashing.
 *
 * Used for deterministic save round-trips and state-hash comparisons.
 * No JSON.stringify key-order ambiguity: object keys are sorted recursively.
 */

function normalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => normalize(item));
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = normalize(record[key]);
    }
    return sorted;
  }
  return value;
}

export function canonicalStringify(value: unknown): string {
  return JSON.stringify(normalize(value));
}

export function fnv1a32(input: string): string {
  let hash = 0x811c_9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x0100_0193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function hashState(value: unknown): string {
  return fnv1a32(canonicalStringify(value));
}
