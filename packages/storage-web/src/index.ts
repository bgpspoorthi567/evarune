import type {
  EncryptedDiaryRecord,
  SyncOutboxItem,
  VaultMetadata,
} from '@evarune/domain';
import type {
  DiaryRepository,
  SyncOutboxRepository,
  VaultRepository,
} from '@evarune/domain/repositories';
import type { Uuid } from '@evarune/shared';

const DB_NAME = 'evarune_local_v1';
const DB_VERSION = 1;

const STORE_VAULTS = 'vaults';
const STORE_RECORDS = 'records';
const STORE_OUTBOX = 'outbox';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_VAULTS)) {
        db.createObjectStore(STORE_VAULTS, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        const records = db.createObjectStore(STORE_RECORDS, { keyPath: 'id' });
        records.createIndex('by_vault', 'vaultId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        const outbox = db.createObjectStore(STORE_OUTBOX, { keyPath: 'id' });
        outbox.createIndex('by_vault', 'vaultId', { unique: false });
        outbox.createIndex('by_status', 'status', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export class IndexedDbVaultRepository implements VaultRepository {
  async getVault(vaultId?: Uuid): Promise<VaultMetadata | null> {
    const db = await openDatabase();
    const tx = db.transaction(STORE_VAULTS, 'readonly');
    const store = tx.objectStore(STORE_VAULTS);

    if (vaultId) {
      const result = (await requestToPromise(store.get(vaultId))) as VaultMetadata | undefined;
      return result ?? null;
    }

    const all = (await requestToPromise(store.getAll())) as VaultMetadata[];
    return all[0] ?? null;
  }

  async saveVault(vault: VaultMetadata): Promise<void> {
    const db = await openDatabase();
    const tx = db.transaction(STORE_VAULTS, 'readwrite');
    tx.objectStore(STORE_VAULTS).put(vault);
    await transactionDone(tx);
  }

  async deleteVault(vaultId: Uuid): Promise<void> {
    const db = await openDatabase();
    const tx = db.transaction(STORE_VAULTS, 'readwrite');
    tx.objectStore(STORE_VAULTS).delete(vaultId);
    await transactionDone(tx);
  }
}

export class IndexedDbDiaryRepository implements DiaryRepository {
  async listRecords(
    vaultId: Uuid,
    options?: { includeDeleted?: boolean }
  ): Promise<EncryptedDiaryRecord[]> {
    const db = await openDatabase();
    const tx = db.transaction(STORE_RECORDS, 'readonly');
    const index = tx.objectStore(STORE_RECORDS).index('by_vault');
    const records = (await requestToPromise(index.getAll(vaultId))) as EncryptedDiaryRecord[];

    const filtered = options?.includeDeleted
      ? records
      : records.filter((record) => !record.tombstone);

    return filtered.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getRecord(recordId: Uuid): Promise<EncryptedDiaryRecord | null> {
    const db = await openDatabase();
    const tx = db.transaction(STORE_RECORDS, 'readonly');
    const result = (await requestToPromise(
      tx.objectStore(STORE_RECORDS).get(recordId)
    )) as EncryptedDiaryRecord | undefined;
    return result ?? null;
  }

  async upsertRecordWithOutbox(
    record: EncryptedDiaryRecord,
    outboxItem: SyncOutboxItem
  ): Promise<void> {
    const db = await openDatabase();
    const tx = db.transaction([STORE_RECORDS, STORE_OUTBOX], 'readwrite');
    tx.objectStore(STORE_RECORDS).put(record);
    tx.objectStore(STORE_OUTBOX).put(outboxItem);
    await transactionDone(tx);
  }

  async markDeletedWithOutbox(
    recordId: Uuid,
    updatedAt: string,
    outboxItem: SyncOutboxItem
  ): Promise<void> {
    const db = await openDatabase();
    const tx = db.transaction([STORE_RECORDS, STORE_OUTBOX], 'readwrite');
    const store = tx.objectStore(STORE_RECORDS);
    const existing = (await requestToPromise(store.get(recordId))) as
      | EncryptedDiaryRecord
      | undefined;

    if (!existing) {
      throw new Error(`Record not found: ${recordId}`);
    }

    const updated: EncryptedDiaryRecord = {
      ...existing,
      tombstone: true,
      revision: existing.revision + 1,
      updatedAt,
    };

    store.put(updated);
    tx.objectStore(STORE_OUTBOX).put(outboxItem);
    await transactionDone(tx);
  }
}

export class IndexedDbSyncOutboxRepository implements SyncOutboxRepository {
  async listPending(vaultId: Uuid): Promise<SyncOutboxItem[]> {
    const db = await openDatabase();
    const tx = db.transaction(STORE_OUTBOX, 'readonly');
    const index = tx.objectStore(STORE_OUTBOX).index('by_vault');
    const items = (await requestToPromise(index.getAll(vaultId))) as SyncOutboxItem[];
    return items.filter((item) => item.status === 'pending' || item.status === 'failed');
  }

  async updateStatus(
    outboxId: Uuid,
    status: SyncOutboxItem['status'],
    lastError: string | null = null
  ): Promise<void> {
    const db = await openDatabase();
    const tx = db.transaction(STORE_OUTBOX, 'readwrite');
    const store = tx.objectStore(STORE_OUTBOX);
    const existing = (await requestToPromise(store.get(outboxId))) as
      | SyncOutboxItem
      | undefined;

    if (!existing) {
      throw new Error(`Outbox item not found: ${outboxId}`);
    }

    store.put({
      ...existing,
      status,
      lastError,
      attempts: status === 'syncing' ? existing.attempts + 1 : existing.attempts,
      updatedAt: new Date().toISOString(),
    });

    await transactionDone(tx);
  }
}
