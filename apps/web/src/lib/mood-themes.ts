import type { MoodId } from '@evarune/design-tokens';

export interface MoodTheme {
  label: string;
  tagline: string;
  background: string;
  accentHex: string;
}

export const MOOD_THEMES: Record<MoodId, MoodTheme> = {
  happy: {
    label: 'Happy',
    tagline: 'Sunlight and warm corners.',
    background: 'radial-gradient(circle at top left, #FFF4D6 0%, #FBF0E4 45%, #F5EAE8 100%)',
    accentHex: '#C99B52',
  },
  excited: {
    label: 'Excited',
    tagline: 'Sparks of something bright.',
    background: 'radial-gradient(circle at top right, #FCE2D8 0%, #F9EAE6 48%, #F4DFD0 100%)',
    accentHex: '#C97A6A',
  },
  peaceful: {
    label: 'Peaceful',
    tagline: 'Quiet breath, gentle stillness.',
    background: 'radial-gradient(circle at top left, #E7ECE4 0%, #F3F2EA 48%, #F8F3EA 100%)',
    accentHex: '#7A8C78',
  },
  grateful: {
    label: 'Grateful',
    tagline: 'Holding what already bloomed.',
    background: 'radial-gradient(circle at bottom right, #F5E6DC 0%, #F9F2EA 50%, #EFE9DF 100%)',
    accentHex: '#B58E72',
  },
  sad: {
    label: 'Sad',
    tagline: 'Soft rain, room to feel.',
    background: 'radial-gradient(circle at top left, #E4E8EE 0%, #EFEFF2 50%, #E8E4EA 100%)',
    accentHex: '#7A8799',
  },
  angry: {
    label: 'Angry',
    tagline: 'Let it out on paper safely.',
    background: 'radial-gradient(circle at top right, #F2DDD9 0%, #EFE4E2 50%, #E8DCDD 100%)',
    accentHex: '#A66363',
  },
  anxious: {
    label: 'Anxious',
    tagline: 'One slow line at a time.',
    background: 'radial-gradient(circle at top left, #EAE5F0 0%, #F1EEF4 52%, #E8ECEA 100%)',
    accentHex: '#847896',
  },
  confused: {
    label: 'Confused',
    tagline: 'Foggy thoughts still belong here.',
    background: 'radial-gradient(circle at bottom left, #EAE6E1 0%, #F2EFEA 52%, #E6EAEB 100%)',
    accentHex: '#8A847D',
  },
  tired: {
    label: 'Tired',
    tagline: 'Rest easy — a few words are enough.',
    background: 'radial-gradient(circle at bottom right, #E8DFDA 0%, #F0EAE6 52%, #E4DDE0 100%)',
    accentHex: '#8D7B78',
  },
  hopeful: {
    label: 'Hopeful',
    tagline: 'Soft light ahead.',
    background: 'radial-gradient(circle at top right, #F8E5E8 0%, #F9F3EC 48%, #EBF0E8 100%)',
    accentHex: '#B3848F',
  },
};

export function getMoodTheme(mood: MoodId | null | undefined): MoodTheme {
  return MOOD_THEMES[mood ?? 'peaceful'];
}
