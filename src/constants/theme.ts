/**
 * Design token dari Figma, koleksi "FullyFilled Tokens". Penamaan mengikuti pola shadcn/ui.
 */

export const colors = {
  background: '#FFFFFF',
  foreground: '#0F2318',
  primary: '#15803D',
  primaryForeground: '#FFFFFF',
  primaryBright: '#22C55E',
  primaryDeep: '#0B5D2E',
  primarySoft: '#D5F3DF',
  secondaryForeground: '#14532D',
  mint: '#BBF7D0',
  lime: '#D9F99D',
  muted: '#F3F6F4',
  mutedForeground: '#52665A',
  accent: '#FF7A59',
  accentForeground: '#4A1505',
  accentSoft: '#FFEAE3',
  sunForeground: '#5C3D00',
  sunSoft: '#FFF4D1',
  skyForeground: '#07435A',
  skySoft: '#E2F5FD',
  destructive: '#C9333A',
  border: '#DDEBE1',
  input: '#CFE2D5',
  ring: '#22C55E',
  scrim: 'rgba(8, 31, 18, 0.34)',
} as const;

export type Tone = 'primary' | 'sun' | 'sky' | 'accent' | 'muted';

/** Pasangan latar dan teks untuk badge, ubin ikon, dan kartu menu. */
export const tones: Record<Tone, { bg: string; fg: string }> = {
  primary: { bg: colors.primarySoft, fg: colors.secondaryForeground },
  sun: { bg: colors.sunSoft, fg: colors.sunForeground },
  sky: { bg: colors.skySoft, fg: colors.skyForeground },
  accent: { bg: colors.accentSoft, fg: colors.accentForeground },
  muted: { bg: colors.muted, fg: colors.mutedForeground },
};

export const fonts = {
  brandBold: 'Baloo2_700Bold',
  brandExtraBold: 'Baloo2_800ExtraBold',
  semiBold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extraBold: 'Nunito_800ExtraBold',
} as const;

export const radius = { sm: 12, md: 16, lg: 22, xl: 28, full: 999 } as const;

export const shadows = {
  soft: '0 8px 24px rgba(11, 93, 46, 0.08)',
  glow: '0 10px 22px rgba(21, 128, 61, 0.30)',
  floating: '0 14px 34px rgba(11, 93, 46, 0.16)',
  /** Bayangan kecil untuk kenop switch. */
  knob: '0 1px 3px rgba(11, 40, 24, 0.22)',
} as const;

/** Gradasi latar. `soft` untuk semua halaman, `auth` hanya untuk kenalan, masuk, dan daftar. */
export const gradients = {
  soft: {
    colors: ['#DAF6E3', '#EFFBF3', '#FFFFFF'],
    locations: [0, 0.2, 0.42],
  },
  auth: {
    colors: ['#BFF0CF', '#EAFBF0', '#FFFFFF', '#D6F7E0'],
    locations: [0, 0.38, 0.68, 1],
  },
  primary: ['#168B41', '#0B5D2E'],
  hero: ['#22C55E', '#0B5D2E'],
  recipe: ['#E9FBEF', '#FFF4D1'],
} as const;

/** Tinggi area header (di bawah safe area) dan ruang kosong agar konten tidak tertutup dock. */
export const HEADER_HEIGHT = 62;
export const DOCK_SPACE = 112;

export type TextVariant =
  | 'display'
  | 'h1'
  | 'pageTitle'
  | 'h3'
  | 'body'
  | 'bodyStrong'
  | 'label'
  | 'caption'
  | 'metric';

export const textStyles: Record<
  TextVariant,
  { fontFamily: string; fontSize: number; lineHeight: number }
> = {
  display: { fontFamily: fonts.brandExtraBold, fontSize: 30, lineHeight: 36 },
  h1: { fontFamily: fonts.brandExtraBold, fontSize: 25, lineHeight: 30 },
  pageTitle: { fontFamily: fonts.brandBold, fontSize: 19, lineHeight: 25 },
  h3: { fontFamily: fonts.brandBold, fontSize: 18, lineHeight: 23 },
  body: { fontFamily: fonts.semiBold, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.extraBold, fontSize: 15, lineHeight: 20 },
  label: { fontFamily: fonts.extraBold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 17 },
  metric: { fontFamily: fonts.brandExtraBold, fontSize: 23, lineHeight: 28 },
};
