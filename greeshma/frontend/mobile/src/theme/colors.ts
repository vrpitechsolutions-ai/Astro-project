export const COLORS = {
  // Surfaces & canvas — luminous warm cream-yellow + pure crisp cards
  bg: '#FFF9EC',
  bgElevated: '#FEF3C7',
  card: '#FFFFFF',
  cardMuted: '#FFFDF7',
  border: '#F5D8A8',
  borderStrong: '#F3CFA0',

  // Primary warm light-orange & golden-yellow brand
  obsidian: '#7C2D12',       // Warm deep bronze-brown for high-contrast titles
  obsidianSoft: '#FFE8C2',   // Light orange / apricot surface
  navy: '#7C2D12',
  primary: '#EA580C',        // Vibrant saffron-orange (AA+ with #FFFFFF)
  primaryDark: '#9A3412',
  primarySoft: '#FEF3C7',    // Soft golden yellow

  // Gold & light-orange highlights
  gold: '#F59E0B',
  goldBright: '#D97706',
  goldSoft: '#FFF3D1',
  goldBorder: '#F5C478',
  heroBg: '#FFE8C2',
  heroBorder: '#F5C478',
  yellowBtn: '#FEF08A',

  // Legacy token aliases mapped to high-contrast refined equivalents
  indigo: '#C2410C',
  indigoSoft: '#FFF3D1',
  accent: '#F59E0B',

  // Semantic states
  green: '#15803D',
  greenSoft: '#DCFCE7',
  greenBorder: '#86EFAC',
  red: '#B91C1C',
  redSoft: '#FEE2E2',
  redBorder: '#FCA5A5',
  whatsapp: '#16A34A',
  whatsappSoft: '#E7F8EE',

  // Typography — strict WCAG >=4.5:1 on light orange & yellow
  text: '#451A03',
  textSecondary: '#78350F',
  muted: '#92400E',
  white: '#FFFFFF',
  overlay: 'rgba(124, 45, 18, 0.45)',
};

export const SHADOWS = {
  card: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  elevated: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
  button: {
    shadowColor: '#92400E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 4,
  },
  tabBar: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 10,
  },
};

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};
