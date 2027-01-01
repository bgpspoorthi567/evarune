'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { brand } from '@evarune/design-tokens';
import { unlockLocalVault } from '../../lib/vault-service';
import { useVaultSession } from '../../components/VaultSessionProvider';

export default function VaultUnlockPage() {
  const router = useRouter();
  const { unlockSession } = useVaultSession();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!password.trim()) {
      setError('Enter your master password to unlock.');
      return;
    }

    setError(null);
    setBusy(true);
    try {
      const { vault, dek } = await unlockLocalVault(password);
      unlockSession(vault.id, dek);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unlock vault.');
    } finally {
      setBusy(false);
    }
  }

  return (
    
    <main
      className="relative min-h-screen flex items-center justify-center px-6 py-12 overflow-hidden"
      style={{
        backgroundColor: '#F5ECE1',
      }}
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

      {/* Frosted card centered over the diary cover */}
      <div className="relative w-full max-w-md rounded-[2rem] border border-[#E6D4CC]/90 bg-[#FFFBF7]/82 backdrop-blur-md p-9 sm:p-10 shadow-[0_24px_64px_-24px_rgba(92,64,73,0.28)] space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex items-center justify-center gap-2 text-[#B88C95]">
            <span className="text-xs opacity-75">✦</span>
            <span className="text-3xl leading-none">☾</span>
            <span className="text-xs opacity-75">✦</span>
          </div>

          <h1 className="font-[family-name:var(--font-heading)] text-5xl font-semibold tracking-[0.12em] text-[#4A353B]">
            {brand.name}
          </h1>
          <p className="font-[family-name:var(--font-heading)] text-lg italic text-[#7A6168]">
            {brand.tagline}
          </p>
        </div>
        

        <form onSubmit={handleUnlock} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label htmlFor="unlock-password" className="sr-only">
              Master password
            </label>
            <div className="flex items-center rounded-2xl border border-[#DFC9CC] bg-[#FFFDFB]/90 px-4 py-3 focus-within:border-[#9E7580] transition">
              <span className="mr-3 text-sm text-[#9E7E86]" aria-hidden="true">
                🔒
              </span>
              <input
                id="unlock-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                placeholder="Enter master password"
                autoFocus
                className="w-full bg-transparent text-sm text-[#3D3136] placeholder:text-[#9D8C91] outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="ml-2 text-xs text-[#8D737B] hover:text-[#3D3136] transition shrink-0"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#9E3E4B] text-center">{error}</p>
          )}
          <p className="text-[11px] text-[#7A686E] text-center leading-relaxed">
  Forgot your master password? Because EVARUNE never stores or sends your key,
  there is no password reset or recovery email. Keep your password somewhere safe
  and export regular <code>.evarune</code> backups.
</p>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full py-3.5 text-sm font-medium text-[#FFFBF7] bg-[#9E7680] hover:bg-[#8D6670] shadow-[0_10px_24px_-12px_rgba(120,76,88,0.55)] transition disabled:opacity-60"
          >
            {busy ? 'Unlocking your diary...' : 'Unlock Diary'}
          </button>
        </form>

        <div className="space-y-2.5 text-center pt-1">
          <p className="text-[11px] text-[#8E777E]">
            Your memories are encrypted locally and kept private.
          </p>
          <p className="text-xs text-[#7A686E]">
            New here?{' '}
            <Link
              href="/setup"
              className="underline underline-offset-4 text-[#8D6670] hover:text-[#3D3136]"
            >
              Create a local vault
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
