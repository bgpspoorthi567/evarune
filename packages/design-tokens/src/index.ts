/**
 * EVARUNE Design System Tokens (Spec Version 2.0)
 * Shared single source of truth for Web (Next.js) and Mobile (React Native / Expo).
 */

export const brand = {
  name: 'EVARUNE',
  tagline: 'Your story, safely within.',
  message: 'A home for everything you never said.',
} as const;

export const colors = {
  blushRose: '#F5EAE8',
  ivory: '#F8F3EA',
  dustyRose: '#D9BFC6',
  champagne: '#C7B69B',
  deepPlum: '#3D3540',
  sage: '#E7E8E1',

  surface: '#F8F3EA',
  surfaceMuted: '#F5EAE8',
  surfaceCard: '#FFFFFF',
  surfaceAccent: '#E7E8E1',
  textPrimary: '#3D3540',
  textSecondary: '#655A68',
  textMuted: '#8B7F8E',
  border: '#D9BFC6',
  borderSubtle: '#E6DDD5',
  accent: '#C7B69B',
  danger: '#9E3E4B',
  success: '#4B6B56',
} as const;

export const typography = {
  fonts: {
    heading: 'Cormorant Garamond',
    ui: 'DM Sans',
    diary: 'Lora',
  },
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 22,
    '2xl': 28,
    '3xl': 36,
  },
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
} as const;

export const radii = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 9999,
} as const;

export type MoodId =
  | 'happy'
  | 'excited'
  | 'peaceful'
  | 'grateful'
  | 'sad'
  | 'angry'
  | 'anxious'
  | 'confused'
  | 'tired'
  | 'hopeful';

export const MOODS: ReadonlyArray<{ id: MoodId; label: string }> = [
  { id: 'happy', label: 'Happy' },
  { id: 'excited', label: 'Excited' },
  { id: 'peaceful', label: 'Peaceful' },
  { id: 'grateful', label: 'Grateful' },
  { id: 'sad', label: 'Sad' },
  { id: 'angry', label: 'Angry' },
  { id: 'anxious', label: 'Anxious' },
  { id: 'confused', label: 'Confused' },
  { id: 'tired', label: 'Tired' },
  { id: 'hopeful', label: 'Hopeful' },
] as const;

export const syncStates = [
  'saving',
  'saved_locally',
  'offline',
  'sync_pending',
  'synced',
  'conflict',
  'error',
] as const;

export type SyncState = (typeof syncStates)[number];
