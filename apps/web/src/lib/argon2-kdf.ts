'use client';

import { argon2id } from 'hash-wasm';
import { KEY_LENGTH_BYTES, type KdfProvider } from '@evarune/crypto-core';
import type { KdfParameters } from '@evarune/shared';

/**
 * Browser/WebAssembly Argon2id implementation of KdfProvider.
 */
export const webArgon2idKdf: KdfProvider = {
  async deriveKey(
    password: string,
    salt: Uint8Array,
    parameters: KdfParameters
  ): Promise<Uint8Array> {
    return argon2id({
      password,
      salt,
      parallelism: parameters.parallelism,
      iterations: parameters.iterations,
      memorySize: parameters.memoryKiB,
      hashLength: KEY_LENGTH_BYTES,
      outputType: 'binary',
    });
  },
};
