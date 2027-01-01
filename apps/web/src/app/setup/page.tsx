'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { brand } from '@evarune/design-tokens';
import { createLocalVault } from '../../lib/vault-service';
import { useVaultSession } from '../../components/VaultSessionProvider';

export default function VaultSetupPage() {
  const router = useRouter();
  const { unlockSession } = useVaultSession();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strength =
    password.length === 0
      ? null
      : password.length < 4
        ? 'Weak - use at least 4 characters'
        : password.length < 8
          ? 'Good Â— consider a longer passphrase'
          : 'Strong';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 4) {
      setError('Master password must be at least 4 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setBusy(true);
    try {
      const { vault, dek } = await createLocalVault(password);
      unlockSession(vault.id, dek);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create vault.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#E6DDD5] bg-white/85 p-8 space-y-6 shadow-sm">
        <div className="text-center space-y-1">
          <Link href="/" className="font-[family-name:var(--font-heading)] text-3xl font-semibold">
            {brand.name}
          </Link>
          <p className="text-sm text-[#655A68]">Create your encrypted local vault</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              Master password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
              placeholder="Choose a strong passphrase"
              className="w-full rounded-xl border border-[var(--color-dusty-rose)] bg-[var(--color-ivory)] px-4 py-2.5 text-sm outline-none focus:border-[var(--color-deep-plum)]"
            />
            {strength && <p className="text-xs text-[#655A68]">{strength}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="confirm" className="text-sm font-medium">
              Confirm master password
            </label>
            <input
              id="confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={busy}
              placeholder="Re-enter your passphrase"
              className="w-full rounded-xl border border-[var(--color-dusty-rose)] bg-[var(--color-ivory)] px-4 py-2.5 text-sm outline-none focus:border-[var(--color-deep-plum)]"
            />
          </div>

          {error && <p className="text-xs text-[#9E3E4B]">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-[var(--color-deep-plum)] text-[var(--color-ivory)] py-3 text-sm font-medium hover:opacity-90 transition disabled:opacity-60"
          >
            {busy ? 'Deriving key (Argon2id)Â…' : 'Create Local Vault'}
          </button>
        </form>

        <p className="text-xs text-[#8B7F8E] leading-relaxed">
          Your master password is the only secret that unlocks your diary. It is
          never stored on this device.
        </p>

        <p className="text-center text-xs text-[#655A68]">
          Already have a vault?{' '}
          <Link href="/unlock" className="underline">
            Unlock instead
          </Link>
        </p>
      </div>
    </main>
  );
}
