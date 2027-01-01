/**
 * Shared primitives, versioning constants, and validation helpers.
 */

export const SCHEMA_VERSION = 1 as const;
export const CRYPTO_VERSION = 1 as const;

export type Uuid = string;
export type IsoTimestamp = string;

export interface KdfParameters {
  algorithm: 'argon2id';
  memoryKiB: number;
  iterations: number;
  parallelism: number;
}

export const DEFAULT_KDF_PARAMETERS: KdfParameters = {
  algorithm: 'argon2id',
  memoryKiB: 65536, // 64 MiB
  iterations: 3,
  parallelism: 1,
};

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isValidIsoTimestamp(value: string): boolean {
  const parsed = Date.parse(value);
  return !Number.isNaN(parsed);
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
