import { CRYPTO_VERSION, type KdfParameters } from '@evarune/shared';

export const NONCE_LENGTH_BYTES = 12; // 96-bit GCM nonce
export const KEY_LENGTH_BYTES = 32; // 256-bit key
export const SALT_LENGTH_BYTES = 16; // 128-bit KDF salt

export interface CiphertextEnvelope {
  ciphertextBase64: string;
  nonceBase64: string;
  cryptoVersion: number;
}

/**
 * Pluggable KDF interface so Argon2id implementations on Web (WASM)
 * and React Native (native module) share the exact same contract.
 */
export interface KdfProvider {
  deriveKey(
    password: string,
    salt: Uint8Array,
    parameters: KdfParameters
  ): Promise<Uint8Array>;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    const byte = bytes[i];
    if (byte !== undefined) {
      binary += String.fromCharCode(byte);
    }
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

export function generateDek(): Uint8Array {
  return randomBytes(KEY_LENGTH_BYTES);
}

export function generateSalt(): Uint8Array {
  return randomBytes(SALT_LENGTH_BYTES);
}

export function buildRecordAad(
  vaultId: string,
  recordId: string,
  cryptoVersion: number = CRYPTO_VERSION
): Uint8Array {
  return encoder.encode(`evarune:v${cryptoVersion}:vault:${vaultId}:record:${recordId}`);
}

export function buildVaultDekAad(
  vaultId: string,
  cryptoVersion: number = CRYPTO_VERSION
): Uint8Array {
  return encoder.encode(`evarune:v${cryptoVersion}:vault:${vaultId}:dek`);
}

async function importAesKey(rawKey: Uint8Array, usages: KeyUsage[]): Promise<CryptoKey> {
  if (rawKey.byteLength !== KEY_LENGTH_BYTES) {
    throw new Error(`Expected ${KEY_LENGTH_BYTES}-byte AES-256 key, got ${rawKey.byteLength}`);
  }
  return globalThis.crypto.subtle.importKey(
    'raw',
    rawKey as BufferSource,
    { name: 'AES-GCM', length: 256 },
    false,
    usages
  );
}

export async function encryptBytes(
  keyBytes: Uint8Array,
  plaintext: Uint8Array,
  aad: Uint8Array
): Promise<CiphertextEnvelope> {
  const key = await importAesKey(keyBytes, ['encrypt']);
  const nonce = randomBytes(NONCE_LENGTH_BYTES);
  const ciphertext = await globalThis.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: nonce as BufferSource,
      additionalData: aad as BufferSource,
    },
    key,
    plaintext as BufferSource
  );

  return {
    ciphertextBase64: bytesToBase64(new Uint8Array(ciphertext)),
    nonceBase64: bytesToBase64(nonce),
    cryptoVersion: CRYPTO_VERSION,
  };
}

export async function decryptBytes(
  keyBytes: Uint8Array,
  envelope: CiphertextEnvelope,
  aad: Uint8Array
): Promise<Uint8Array> {
  const key = await importAesKey(keyBytes, ['decrypt']);
  const nonce = base64ToBytes(envelope.nonceBase64);
  const ciphertext = base64ToBytes(envelope.ciphertextBase64);

  const plaintext = await globalThis.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: nonce as BufferSource,
      additionalData: aad as BufferSource,
    },
    key,
    ciphertext as BufferSource
  );

  return new Uint8Array(plaintext);
}

export async function encryptJson<T>(
  keyBytes: Uint8Array,
  payload: T,
  aad: Uint8Array
): Promise<CiphertextEnvelope> {
  const bytes = encoder.encode(JSON.stringify(payload));
  return encryptBytes(keyBytes, bytes, aad);
}

export async function decryptJson<T>(
  keyBytes: Uint8Array,
  envelope: CiphertextEnvelope,
  aad: Uint8Array
): Promise<T> {
  const bytes = await decryptBytes(keyBytes, envelope, aad);
  return JSON.parse(decoder.decode(bytes)) as T;
}

export async function wrapDek(
  kekBytes: Uint8Array,
  dekBytes: Uint8Array,
  vaultId: string
): Promise<CiphertextEnvelope> {
  return encryptBytes(kekBytes, dekBytes, buildVaultDekAad(vaultId));
}

export async function unwrapDek(
  kekBytes: Uint8Array,
  envelope: CiphertextEnvelope,
  vaultId: string
): Promise<Uint8Array> {
  return decryptBytes(kekBytes, envelope, buildVaultDekAad(vaultId));
}
