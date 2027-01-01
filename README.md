# EVARUNE

> *A home for everything you never said.*  
> A quiet, local-first encrypted diary built with Next.js, IndexedDB, and client-side cryptography.

**Live App:** [evarune.vercel.app](https://evarune.vercel.app)

---

## Features

- **Real Client-Side Encryption** — Diary entries are encrypted locally using **Argon2id** key derivation and **AES-GCM** encryption before being stored in IndexedDB. Your master password never leaves your device.
- **Auto-Lock Security** — Automatically locks your vault after **10 minutes** of inactivity across mouse, keyboard, scroll, and touch events.
- **Encrypted Backups (`.evarune`)** — Export and restore your entire diary via passphrase-protected `.evarune` files to safely back up or move across devices.
- **Tombstone-Based Deletion** — Deleted entries are tracked with tombstones so they stay gone cleanly during restores.
- **Pastel Mood Calendar Mosaic** — Visualize your month at a glance with 9 distinct moods (`Happy`, `Nostalgic`, `Sad`, `Anxious`, `Peaceful`, `Hopeful`, `Motivated`, `Tired`, `Excited`).
- **Instant Journal Search** — Filter recent notes live by title, body text, or mood.
- **Midnight & Ivory Themes** — Seamless Ivory default with a dark Midnight studio mode, persisted in `localStorage`.
- **Customizable Display Name** — Personalize your vault greeting directly during setup or anytime in Settings.
- **Installable PWA** — Includes a web app manifest and icons so you can install EVARUNE to your phone's home screen.

---

## Security & Privacy Model

- **Encryption:** All diary content is encrypted locally with AES-GCM before being written to IndexedDB.
- **Key Management:** Your master password derives an encryption key using Argon2id and lives only in memory while unlocked. It is never stored on disk or sent to a server.
- **Metadata:** Non-sensitive preferences (theme choice and display name) are stored unencrypted in `localStorage`. All entry text remains encrypted.
- **Zero Recovery Backdoors:** Because EVARUNE never stores or transmits your master password, there is no password reset or recovery email. Keep your password safe and export regular `.evarune` backups.
- **Architecture:** Local-first with no cloud sync required. Moving between devices uses passphrase-protected `.evarune` backup files.

---

## Tech Stack

- **Framework:** Next.js (App Router, Turbopack), React, TypeScript
- **Styling:** Tailwind CSS (`Cormorant Garamond`, `DM Sans`, `Lora`)
- **Storage:** IndexedDB (local encrypted vault & tombstones) + `localStorage` (theme/display name)
- **Cryptography:** Argon2id key derivation & AES-GCM encryption
- **Monorepo:** `pnpm` workspaces (`apps/web`, `packages/design-tokens`)
- **Hosting:** Vercel

---

## Project Structure

```text
evarune/
├── apps/
│   └── web/
│       ├── public/              # Backgrounds, PWA manifest, and icons
│       └── src/
│           ├── app/
│           │   ├── page.tsx     # Landing page
│           │   ├── setup/       # Vault creation & onboarding privacy notes
│           │   ├── unlock/      # Vault unlock & recovery guidance
│           │   ├── dashboard/   # Editor, search, mood calendar, settings
│           │   └── layout.tsx   # Fonts, metadata, viewport, session provider
│           ├── components/      # VaultSessionProvider
│           └── lib/             # Backup export/import, mood themes
└── packages/
    └── design-tokens/           # Shared MOODS & design token definitions 
  ```
    

---

## Local Development

```bash
# Install dependencies
pnpm install

# Run the dev server
pnpm --filter @evarune/web dev

# Build for production
pnpm --filter @evarune/web build
```

### License
```
Personal project by Battula Guruprasad Spoorthi .
