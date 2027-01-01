'use client';

import {
  base64ToBytes,
  buildRecordAad,
  bytesToBase64,
  decryptJson,
  encryptJson,
  generateDek,
  generateSalt,
  unwrapDek,
  wrapDek,
} from '@evarune/crypto-core';
import {
  buildEntryContent,
  type DiaryEntryContent,
  type EncryptedDiaryRecord,
  type SyncOutboxItem,
  type VaultMetadata,
} from '@evarune/domain';
import {
  IndexedDbDiaryRepository,
  IndexedDbVaultRepository,
} from '@evarune/storage-web';
import {
  CRYPTO_VERSION,
  DEFAULT_KDF_PARAMETERS,
  SCHEMA_VERSION,
} from '@evarune/shared';
import type { MoodId } from '@evarune/design-tokens';
import { webArgon2idKdf } from './argon2-kdf';

export interface DecryptedDiaryEntry {
  id: string;
  revision: number;
  updatedAt: string;
  content: DiaryEntryContent;
}

const vaultRepo = new IndexedDbVaultRepository();
const diaryRepo = new IndexedDbDiaryRepository();

export async function hasExistingVault(): Promise<boolean> {
  const vault = await vaultRepo.getVault();
  return vault !== null;
}

export async function createLocalVault(masterPassword: string): Promise<{
  vault: VaultMetadata;
  dek: Uint8Array;
}> {
  const now = new Date().toISOString();
  const vaultId = crypto.randomUUID();
  const salt = generateSalt();
  const dek = generateDek();

  const kek = await webArgon2idKdf.deriveKey(
    masterPassword,
    salt,
    DEFAULT_KDF_PARAMETERS
  );
  const wrapped = await wrapDek(kek, dek, vaultId);
  kek.fill(0);

  const vault: VaultMetadata = {
    id: vaultId,
    cryptoVersion: CRYPTO_VERSION,
    kdfSaltBase64: bytesToBase64(salt),
    kdfParameters: DEFAULT_KDF_PARAMETERS,
    wrappedDekBase64: wrapped.ciphertextBase64,
    wrappedDekNonceBase64: wrapped.nonceBase64,
    createdAt: now,
    updatedAt: now,
  };

  await vaultRepo.saveVault(vault);
  return { vault, dek };
}

export async function unlockLocalVault(masterPassword: string): Promise<{
  vault: VaultMetadata;
  dek: Uint8Array;
}> {
  const vault = await vaultRepo.getVault();
  if (!vault) {
    throw new Error('No local vault found. Create one first.');
  }

  const salt = base64ToBytes(vault.kdfSaltBase64);
  const kek = await webArgon2idKdf.deriveKey(
    masterPassword,
    salt,
    vault.kdfParameters
  );

  try {
    const dek = await unwrapDek(
      kek,
      {
        ciphertextBase64: vault.wrappedDekBase64,
        nonceBase64: vault.wrappedDekNonceBase64,
        cryptoVersion: vault.cryptoVersion,
      },
      vault.id
    );
    return { vault, dek };
  } catch {
    throw new Error('Incorrect master password.');
  } finally {
    kek.fill(0);
  }
}

export async function saveEncryptedEntry(
  vaultId: string,
  dek: Uint8Array,
  input: {
    id?: string;
    revision?: number;
    title: string;
    body: string;
    entryDate: string;
    mood: MoodId | null;
    tags?: string[];
  }
): Promise<DecryptedDiaryEntry> {
  const now = new Date().toISOString();
  const recordId = input.id ?? crypto.randomUUID();
  const revision = (input.revision ?? 0) + 1;
  const content = buildEntryContent({
    title: input.title,
    body: input.body,
    entryDate: input.entryDate,
    mood: input.mood,
    tags: input.tags,
  });

  const envelope = await encryptJson(
    dek,
    content,
    buildRecordAad(vaultId, recordId, CRYPTO_VERSION)
  );

  const record: EncryptedDiaryRecord = {
    id: recordId,
    vaultId,
    encryptedPayloadBase64: envelope.ciphertextBase64,
    nonceBase64: envelope.nonceBase64,
    cryptoVersion: envelope.cryptoVersion,
    schemaVersion: SCHEMA_VERSION,
    revision,
    updatedAt: now,
    tombstone: false,
  };

  const outboxItem: SyncOutboxItem = {
    id: crypto.randomUUID(),
    vaultId,
    recordId,
    idempotencyKey: `${recordId}:rev:${revision}`,
    operation: 'upsert',
    status: 'pending',
    attempts: 0,
    lastError: null,
    createdAt: now,
    updatedAt: now,
  };

  await diaryRepo.upsertRecordWithOutbox(record, outboxItem);
  return { id: recordId, revision, updatedAt: now, content };
}

export async function listDecryptedEntries(
  vaultId: string,
  dek: Uint8Array
): Promise<DecryptedDiaryEntry[]> {
  const records = await diaryRepo.listRecords(vaultId);
  const results: DecryptedDiaryEntry[] = [];

  for (const record of records) {
    if (record.tombstone) continue;

    const content = await decryptJson<DiaryEntryContent>(
      dek,
      {
        ciphertextBase64: record.encryptedPayloadBase64,
        nonceBase64: record.nonceBase64,
        cryptoVersion: record.cryptoVersion,
      },
      buildRecordAad(vaultId, record.id, record.cryptoVersion)
    );
    results.push({
      id: record.id,
      revision: record.revision,
      updatedAt: record.updatedAt,
      content,
    });
  }

  return results;
}

export async function deleteEncryptedEntry(
  vaultId: string,
  dek: Uint8Array,
  entry: { id: string; revision: number }
): Promise<void> {
  const now = new Date().toISOString();
  const nextRevision = entry.revision + 1;

  // Encrypt a minimal empty payload so the record stays strictly valid & private
  const emptyContent = buildEntryContent({
    title: '',
    body: '',
    entryDate: now.slice(0, 10),
    mood: null,
    tags: [],
  });

  const envelope = await encryptJson(
    dek,
    emptyContent,
    buildRecordAad(vaultId, entry.id, CRYPTO_VERSION)
  );

  const tombstoneRecord: EncryptedDiaryRecord = {
    id: entry.id,
    vaultId,
    encryptedPayloadBase64: envelope.ciphertextBase64,
    nonceBase64: envelope.nonceBase64,
    cryptoVersion: envelope.cryptoVersion,
    schemaVersion: SCHEMA_VERSION,
    revision: nextRevision,
    updatedAt: now,
    tombstone: true,
  };

  const outboxItem: SyncOutboxItem = {
    id: crypto.randomUUID(),
    vaultId,
    recordId: entry.id,
    idempotencyKey: `${entry.id}:rev:${nextRevision}`,
    operation: 'delete',
    status: 'pending',
    attempts: 0,
    lastError: null,
    createdAt: now,
    updatedAt: now,
  };

  await diaryRepo.upsertRecordWithOutbox(tombstoneRecord, outboxItem);
}
