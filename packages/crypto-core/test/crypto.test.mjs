import test from 'node:test';
import assert from 'node:assert/strict';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function importAes(rawKey, usages) {
  return crypto.subtle.importKey('raw', rawKey, { name: 'AES-GCM', length: 256 }, false, usages);
}

async function encrypt(rawKey, plaintext, aad) {
  const key = await importAes(rawKey, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, plaintext);
  return { iv, ct: new Uint8Array(ct) };
}

async function decrypt(rawKey, iv, ct, aad) {
  const key = await importAes(rawKey, ['decrypt']);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, ct);
  return new Uint8Array(pt);
}

test('AES-256-GCM DEK wrap/unwrap and entry round-trip succeeds', async () => {
  const kek = crypto.getRandomValues(new Uint8Array(32));
  const dek = crypto.getRandomValues(new Uint8Array(32));
  const vaultAad = encoder.encode('evarune:v1:vault:v-1:dek');
  const recordAad = encoder.encode('evarune:v1:vault:v-1:record:r-1');

  const wrapped = await encrypt(kek, dek, vaultAad);
  const unwrapped = await decrypt(kek, wrapped.iv, wrapped.ct, vaultAad);
  assert.deepEqual(unwrapped, dek);

  const entry = JSON.stringify({ title: 'First note', body: 'Hello EVARUNE' });
  const enc = await encrypt(unwrapped, encoder.encode(entry), recordAad);
  const dec = await decrypt(unwrapped, enc.iv, enc.ct, recordAad);
  assert.equal(decoder.decode(dec), entry);
});

test('decryption fails on wrong key, tampered ciphertext, or swapped AAD', async () => {
  const key = crypto.getRandomValues(new Uint8Array(32));
  const wrongKey = crypto.getRandomValues(new Uint8Array(32));
  const aad = encoder.encode('evarune:v1:vault:v-1:record:r-1');
  const swappedAad = encoder.encode('evarune:v1:vault:v-1:record:r-2');

  const { iv, ct } = await encrypt(key, encoder.encode('secret'), aad);

  await assert.rejects(() => decrypt(wrongKey, iv, ct, aad));

  const tampered = new Uint8Array(ct);
  tampered[0] ^= 0xff;
  await assert.rejects(() => decrypt(key, iv, tampered, aad));

  await assert.rejects(() => decrypt(key, iv, ct, swappedAad));
});
