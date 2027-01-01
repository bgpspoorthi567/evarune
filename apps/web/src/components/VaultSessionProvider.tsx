'use client';

import { createContext, useCallback, useContext, useState } from 'react';

interface VaultSession {
  vaultId: string;
  dek: Uint8Array;
}

interface VaultSessionContextValue {
  session: VaultSession | null;
  unlockSession: (vaultId: string, dek: Uint8Array) => void;
  lockSession: () => void;
}

const VaultSessionContext = createContext<VaultSessionContextValue | null>(null);

export function VaultSessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<VaultSession | null>(null);

  const unlockSession = useCallback((vaultId: string, dek: Uint8Array) => {
    setSession((prev) => {
      if (prev) prev.dek.fill(0);
      return { vaultId, dek };
    });
  }, []);

  const lockSession = useCallback(() => {
    setSession((prev) => {
      if (prev) prev.dek.fill(0);
      return null;
    });
  }, []);

  return (
    <VaultSessionContext.Provider value={{ session, unlockSession, lockSession }}>
      {children}
    </VaultSessionContext.Provider>
  );
}

export function useVaultSession() {
  const ctx = useContext(VaultSessionContext);
  if (!ctx) {
    throw new Error('useVaultSession must be used inside VaultSessionProvider');
  }
  return ctx;
}
