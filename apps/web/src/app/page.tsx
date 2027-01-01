import Link from 'next/link';
import { brand } from '@evarune/design-tokens';

export default function LandingPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-16">
      <div className="max-w-xl w-full text-center space-y-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-dusty-rose)] bg-[var(--color-blush-rose)] px-4 py-1.5 text-xs tracking-widest uppercase">
          <span>?</span>
          <span>Local-first  Private by design</span>
        </div>

        <div className="space-y-3">
          <h1 className="font-[family-name:var(--font-heading)] text-5xl sm:text-6xl font-semibold tracking-wide">
            {brand.name}
          </h1>
          <p className="font-[family-name:var(--font-heading)] text-2xl italic text-[#655A68]">
            {brand.tagline}
          </p>
          <p className="text-sm sm:text-base text-[#655A68] max-w-md mx-auto pt-2">
            {brand.message} A quiet, encrypted diary that lives on your device
            firstwith optional encrypted cloud sync whenever you choose.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <Link
            href="/setup"
            className="w-full sm:w-auto rounded-full bg-[var(--color-deep-plum)] text-[var(--color-ivory)] px-8 py-3 text-sm font-medium hover:opacity-90 transition"
          >
            Create Local Vault
          </Link>
          <Link
            href="/unlock"
            className="w-full sm:w-auto rounded-full border border-[var(--color-dusty-rose)] bg-white/70 px-8 py-3 text-sm font-medium hover:bg-[var(--color-blush-rose)] transition"
          >
            Unlock Vault
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 text-left">
          <div className="rounded-2xl border border-[#E6DDD5] bg-white/70 p-4 space-y-1">
            <p className="text-xs uppercase tracking-wider text-[#8B7F8E]">One Password</p>
            <p className="text-sm text-[#3D3540]">
              Exactly one master password unlocks your diary. No PIN or biometric bypass.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6DDD5] bg-white/70 p-4 space-y-1">
            <p className="text-xs uppercase tracking-wider text-[#8B7F8E]">Offline First</p>
            <p className="text-sm text-[#3D3540]">
              Write, search, track moods, and browse memories without internet.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6DDD5] bg-white/70 p-4 space-y-1">
            <p className="text-xs uppercase tracking-wider text-[#8B7F8E]">Optional Sync</p>
            <p className="text-sm text-[#3D3540]">
              Keep everything local or enable ciphertext-only cloud sync later.
            </p>
          </div>
        </div>

        <p className="text-xs text-[#8B7F8E] pt-2">
          Preview build (Milestone 1)  sample UI before encryption &amp; local storage are wired.
        </p>
      </div>
    </main>
  );
}
