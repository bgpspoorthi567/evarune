import type { MoodId } from '@evarune/design-tokens';
import {
  countWords,
  isNonEmptyString,
  type IsoTimestamp,
  type KdfParameters,
  type Uuid,
} from '@evarune/shared';

export interface VaultMetadata {
  id: Uuid;
  cryptoVersion: number;
  kdfSaltBase64: string;
  kdfParameters: KdfParameters;
  wrappedDekBase64: string;
  wrappedDekNonceBase64: string;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

/**
 * Decrypted diary entry payload (exists in memory only while vault is unlocked).
 */
export interface DiaryEntryContent {
  title: string;
  body: string;
  entryDate: string; // YYYY-MM-DD
  mood: MoodId | null;
  tags: string[];
  wordCount: number;
}

/**
 * Encrypted diary record as persisted in SQLite, IndexedDB, and optional Supabase sync.
 */
export interface EncryptedDiaryRecord {
  id: Uuid;
  vaultId: Uuid;
  encryptedPayloadBase64: string;
  nonceBase64: string;
  cryptoVersion: number;
  schemaVersion: number;
  revision: number;
  updatedAt: IsoTimestamp;
  tombstone: boolean;
}

export type OutboxStatus = 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict';

export interface SyncOutboxItem {
  id: Uuid;
  vaultId: Uuid;
  recordId: Uuid;
  idempotencyKey: string;
  operation: 'upsert' | 'delete';
  status: OutboxStatus;
  attempts: number;
  lastError: string | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export function buildEntryContent(input: {
  title: string;
  body: string;
  entryDate: string;
  mood: MoodId | null;
  tags?: string[];
}): DiaryEntryContent {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.entryDate)) {
    throw new Error('entryDate must use YYYY-MM-DD format');
  }
  const title = input.title.trim();
  const body = input.body;
  const tags = (input.tags ?? [])
    .map((t) => t.trim())
    .filter((t) => isNonEmptyString(t));

  return {
    title,
    body,
    entryDate: input.entryDate,
    mood: input.mood,
    tags: Array.from(new Set(tags)),
    wordCount: countWords(body),
  };
}
