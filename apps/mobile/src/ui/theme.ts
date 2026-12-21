/**
 * Gymolingo design tokens. Dark, sporty and calm: graphite neutrals, one
 * accent (the blue of the app icon), no glows. Barlow for UI text, Barlow
 * Condensed for headlines and numbers.
 */
import type { TextStyle } from 'react-native';
export const colors = {
  bg: '#0E0F11',
  bgElevated: '#141518',
  surface: '#17181B',
  surface2: '#1F2024',
  surface3: '#2A2B30',
  border: '#26272C',
  borderStrong: '#3A3B42',
  text: '#F2F2F3',
  textSecondary: '#A3A3AB',
  textMuted: '#6E6E77',
  accent: '#2E6FF2',
  accentPressed: '#255FD6',
  accentSoft: 'rgba(46, 111, 242, 0.16)',
  accentSofter: 'rgba(46, 111, 242, 0.08)',
  onAccent: '#FFFFFF',
  protein: '#5B95FF',
  carbs: '#F2B544',
  fat: '#F07A5A',
  fiber: '#9C8CF5',
  kcal: '#F2F2F3',
  steps: '#4FC3E8',
  weight: '#B59CFF',
  success: '#43C97A',
  warning: '#F2B544',
  danger: '#F2555A',
  dangerSoft: 'rgba(242, 85, 90, 0.12)',
  info: '#4FC3E8',
  overlay: 'rgba(0, 0, 0, 0.6)',
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;
/** cards 14, buttons and inputs 10, sheets 20, small tags full pill */
export const radius = { sm: 6, md: 10, lg: 12, xl: 14, xxl: 20, pill: 999 } as const;

export const fonts = {
  regular: 'Barlow_400Regular',
  medium: 'Barlow_500Medium',
  semibold: 'Barlow_600SemiBold',
  bold: 'Barlow_700Bold',
  heavy: 'BarlowCondensed_700Bold',
  condensed: 'BarlowCondensed_600SemiBold',
} as const;

const typeDefs = {
  display: { fontFamily: fonts.heavy, fontSize: 36, lineHeight: 40, letterSpacing: -0.2 },
  h1: { fontFamily: fonts.heavy, fontSize: 30, lineHeight: 34, letterSpacing: -0.1 },
  h2: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 25 },
  h3: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19 },
  smallMedium: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  number: { fontFamily: fonts.heavy, fontSize: 26, lineHeight: 28, fontVariant: ['tabular-nums' as const] },
  numberLarge: { fontFamily: fonts.heavy, fontSize: 48, lineHeight: 50, letterSpacing: -0.5, fontVariant: ['tabular-nums' as const] },
} as const;

export type TypeVariant = keyof typeof typeDefs;
export const type = typeDefs as unknown as Record<TypeVariant, TextStyle>;
export const MAX_CONTENT_WIDTH = 560;
