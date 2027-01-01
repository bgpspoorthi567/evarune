// apps/web/src/lib/backup.ts
export interface EvaruneBackupFile {
  format: 'evarune-backup';
  schemaVersion: 1;
  createdAt: string;
  kdf: {
    name: 'PBKDF2';
    iterations: number;
    hash: 'SHA-256';
  };
  salt: string;       // base64
  iv: string;         // base64
  entryCount: number;
  ciphertext: string; // base64
}

const DEFAULT_ITERATIONS = 210_000;

const toB64 = (buf: ArrayBuffer | Uint8Array): string => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
};

const fromB64 = (b64: string): Uint8Array<ArrayBuffer> => {
  const binary = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

async function deriveBackupKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  hash: 'SHA-256' = 'SHA-256'
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function exportEvaruneBackup(
  entries: unknown[],
  passphrase: string
): Promise<void> {
  const salt = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const key = await deriveBackupKey(passphrase, salt, DEFAULT_ITERATIONS, 'SHA-256');

  const plaintext = new TextEncoder().encode(JSON.stringify({ entries }));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);

  const payload: EvaruneBackupFile = {
    format: 'evarune-backup',
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    kdf: {
      name: 'PBKDF2',
      iterations: DEFAULT_ITERATIONS,
      hash: 'SHA-256',
    },
    salt: toB64(salt),
    iv: toB64(iv),
    entryCount: entries.length,
    ciphertext: toB64(ciphertext),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `evarune-backup-${new Date().toISOString().slice(0, 10)}.evarune`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importEvaruneBackup<T = unknown>(
  file: File,
  passphrase: string
): Promise<T[]> {
  const raw = JSON.parse(await file.text()) as EvaruneBackupFile;
  if (raw.format !== 'evarune-backup' || !raw.ciphertext || !raw.salt || !raw.iv) {
    throw new Error('Invalid .evarune backup file.');
  }

  const iterations = raw.kdf?.iterations ?? DEFAULT_ITERATIONS;
  const hash = raw.kdf?.hash ?? 'SHA-256';
  const key = await deriveBackupKey(passphrase, fromB64(raw.salt), iterations, hash);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromB64(raw.iv) },
    key,
    fromB64(raw.ciphertext)
  );
  const parsed = JSON.parse(new TextDecoder().decode(decrypted)) as { entries?: T[] };
  if (!Array.isArray(parsed.entries)) {
    throw new Error('Backup payload is missing entries.');
  }
  return parsed.entries;
}