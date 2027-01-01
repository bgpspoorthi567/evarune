import Link from 'next/link';
import { brand } from '@evarune/design-tokens';

export default function LandingPage() {
  return (
    <main
      className="relative min-h-screen flex flex-col items-center justify-center px-6 py-12 overflow-hidden"
      style={{ backgroundColor: '#F5ECE1' }}
    >
      {/* Full-bleed floral lace diary background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/unlock-bg.jpg')" }}
      />

      {/* Soft warm vignette so all text stays crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(248, 241, 232, 0.35) 0%, rgba(235, 221, 206, 0.62) 100%)',
        }}
      />

      {/* Landing content above the background */}
      <div className="relative z-10 w-full max-w-3xl flex flex-col items-center text-center space-y-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#DFC9CC] bg-[#FFFBF7]/85 backdrop-blur-md px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#7A6168]">
          <span>☾</span>
          <span>Local-First · Private by Design</span>
        </div>

        <div className="space-y-3">
          <h1 className="font-[family-name:var(--font-heading)] text-5xl sm:text-6xl font-semibold tracking-[0.12em] text-[#3D3136]">
            {brand.name}
          </h1>
          <p className="font-[family-name:var(--font-heading)] text-xl italic text-[#6E565E]">
            {brand.tagline}
          </p>
        </div>

        <p className="max-w-lg text-sm sm:text-base leading-relaxed text-[#4E3D43]">
          A home for everything you never said. A quiet, encrypted diary that
          lives on your device first—with optional encrypted cloud sync whenever
          you choose.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/setup"
            className="rounded-full bg-[#3D3136] text-[#FFFBF7] px-7 py-3 text-sm font-medium shadow-md hover:bg-[#2F2529] transition"
          >
            Create Local Vault
          </Link>
          <Link
            href="/unlock"
            className="rounded-full border border-[#C9B3BA] bg-[#FFFBF7]/85 backdrop-blur-md text-[#3D3136] px-7 py-3 text-sm font-medium hover:bg-[#FFFBF7] transition"
          >
            Unlock Vault
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full pt-6 text-left">
          <div className="rounded-2xl border border-[#E6D4CC]/90 bg-[#FFFBF7]/85 backdrop-blur-md p-5 space-y-1.5 shadow-sm">
            <p className="text-[11px] uppercase tracking-widest text-[#8D737B]">
              One Password
            </p>
            <p className="text-xs leading-relaxed text-[#4E3D43]">
              Exactly one master password unlocks your diary. No PIN or
              biometric bypass.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6D4CC]/90 bg-[#FFFBF7]/85 backdrop-blur-md p-5 space-y-1.5 shadow-sm">
            <p className="text-[11px] uppercase tracking-widest text-[#8D737B]">
              Offline First
            </p>
            <p className="text-xs leading-relaxed text-[#4E3D43]">
              Write, search, track moods, and browse memories without internet.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6D4CC]/90 bg-[#FFFBF7]/85 backdrop-blur-md p-5 space-y-1.5 shadow-sm">
            <p className="text-[11px] uppercase tracking-widest text-[#8D737B]">
              Optional Sync
            </p>
            <p className="text-xs leading-relaxed text-[#4E3D43]">
              Keep everything local or enable ciphertext-only cloud sync later.
            </p>
          </div>
        </div>

        <p className="text-[11px] text-[#7A686E] pt-2">
          Preview build (Milestone 1) · Local-first encrypted diary vault.
        </p>
      </div>
    </main>
  );
}