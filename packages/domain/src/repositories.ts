import type { Uuid } from '@evarune/shared';
import type {
  EncryptedDiaryRecord,
  SyncOutboxItem,
  VaultMetadata,
} from './index.ts';

/**
 * Platform-specific storage adapters (SQLite on Android, IndexedDB on Web)
 * implement these interfaces without leaking database details into UI/use cases.
 */

export interface VaultRepository {
  getVault(vaultId?: Uuid): Promise<VaultMetadata | null>;
  saveVault(vault: VaultMetadata): Promise<void>;
  deleteVault(vaultId: Uuid): Promise<void>;
}

export interface DiaryRepository {
  listRecords(vaultId: Uuid, options?: { includeDeleted?: boolean }): Promise<EncryptedDiaryRecord[]>;
  getRecord(recordId: Uuid): Promise<EncryptedDiaryRecord | null>;
  upsertRecordWithOutbox(record: EncryptedDiaryRecord, outboxItem: SyncOutboxItem): Promise<void>;
  markDeletedWithOutbox(recordId: Uuid, updatedAt: string, outboxItem: SyncOutboxItem): Promise<void>;
}

export interface SyncOutboxRepository {
  listPending(vaultId: Uuid): Promise<SyncOutboxItem[]>;
  updateStatus(
    outboxId: Uuid,
    status: SyncOutboxItem['status'],
    lastError?: string | null
  ): Promise<void>;
}
