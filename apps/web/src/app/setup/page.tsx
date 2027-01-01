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
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strength =
    password.length === 0
      ? null
      : password.length < 4
        ? 'Weak — use at least 4 characters'
        : password.length < 8
          ? 'Good — consider a longer passphrase'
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
      if (displayName.trim()) {
        localStorage.setItem('evarune-display-name', displayName.trim());
      }
      unlockSession(vault.id, dek);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create vault.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      className="relative min-h-screen flex items-center justify-center px-6 py-12 overflow-hidden"
      style={{ backgroundColor: '#F5ECE1' }}
    >
      {/* Full-bleed floral lace diary background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/unlock-bg.jpg')" }}
      />

      {/* Soft warm vignette so text stays crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(248, 241, 232, 0.25) 0%, rgba(235, 221, 206, 0.55) 100%)',
        }}
      />

      <div className="relative w-full max-w-md rounded-3xl border border-[#E6D4CC]/90 bg-[#FFFBF7]/85 backdrop-blur-md p-8 space-y-6 shadow-[0_24px_64px_-24px_rgba(92,64,73,0.28)]">
        <div className="text-center space-y-1">
          <Link href="/" className="font-[family-name:var(--font-heading)] text-3xl font-semibold text-[#4A353B]">
            {brand.name}
          </Link>
          <p className="text-sm text-[#655A68]">Create your encrypted local vault</p>
        </div>
        <div className="rounded-2xl border border-[#DFC9CC]/80 bg-[#FFFDFB]/70 p-3.5 text-[11px] text-[#4E3D43] space-y-1">
  <p className="font-semibold text-[#3D3136]">Before you begin:</p>
  <p>• Your diary is encrypted on this device with your password.</p>
  <p>• We never see your password or entries—and cannot reset it if lost.</p>
  <p>• Export a <code>.evarune</code> backup in Settings to move devices safely.</p>
</div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="display-name" className="text-sm font-medium text-[#3D3136]">
              Your name
            </label>
            <input
              id="display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={busy}
              placeholder="What should we call you? (optional)"
              className="w-full rounded-xl border border-[#DFC9CC] bg-[#FFFDFB]/90 px-4 py-2.5 text-sm text-[#3D3136] placeholder:text-[#9D8C91] outline-none focus:border-[#9E7580]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium text-[#3D3136]">
              Master password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
              placeholder="Choose a strong passphrase"
              className="w-full rounded-xl border border-[#DFC9CC] bg-[#FFFDFB]/90 px-4 py-2.5 text-sm text-[#3D3136] placeholder:text-[#9D8C91] outline-none focus:border-[#9E7580]"
            />
            {strength && <p className="text-xs text-[#655A68]">{strength}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="confirm" className="text-sm font-medium text-[#3D3136]">
              Confirm master password
            </label>
            <input
              id="confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={busy}
              placeholder="Re-enter your passphrase"
              className="w-full rounded-xl border border-[#DFC9CC] bg-[#FFFDFB]/90 px-4 py-2.5 text-sm text-[#3D3136] placeholder:text-[#9D8C91] outline-none focus:border-[#9E7580]"
            />
          </div>

          {error && <p className="text-xs text-[#9E3E4B]">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-[#3D3136] hover:bg-[#2F2529] text-[#FFFBF7] py-3 text-sm font-semibold shadow-md transition disabled:opacity-60"
          >
            {busy ? 'Deriving key (Argon2id)…' : 'Create Local Vault'}
          </button>
        </form>

        <p className="text-xs text-[#8B7F8E] leading-relaxed">
          Your master password is the only secret that unlocks your diary. It is
          never stored on this device.
        </p>

        <p className="text-center text-xs text-[#655A68]">
          Already have a vault?{' '}
          <Link href="/unlock" className="underline underline-offset-4 text-[#8D6670] hover:text-[#3D3136]">
            Unlock instead
          </Link>
        </p>
      </div>
    </main>
  );
}